// Generates the character shots listed in shots.json with HeyGen through the HyperFrames CLI.
// Usage: node scripts/generate-shots.mjs [refs|stills|videos|all] [--only s01a,s02b] [--jobs 4]
// Idempotent: an output that already exists is skipped.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";

const CLI = "C:/Users/hp/.claude/skills/hyperframes/scripts/plugin-cli.mjs";
const spec = JSON.parse(readFileSync("shots.json", "utf8"));
const args = process.argv.slice(2);
const step = args[0] || "all";
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const jobs = args.includes("--jobs") ? Number(args[args.indexOf("--jobs") + 1]) : 4;
mkdirSync("assets/shots", { recursive: true });

function run(argv, label) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [CLI, "media-use", "generate", ...argv], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => {
      const ok = code === 0 && !/"ok":\s*false/.test(out);
      console.log(`${ok ? "✓" : "✗"} ${label}${ok ? "" : "\n" + out.slice(-600)}`);
      resolve(ok);
    });
  });
}

async function pool(tasks) {
  let i = 0;
  const results = [];
  await Promise.all(
    Array.from({ length: jobs }, async () => {
      while (i < tasks.length) {
        const t = tasks[i++];
        results.push(await t());
      }
    }),
  );
  return results;
}

const face = "assets/char/turn-4.4.png";
const body = "assets/char/turn-0.3.png";
function refsFor(shot) {
  if (shot.refs) return [...shot.refs]; // explicit references (v5: teenager without the adult face)
  if (shot.age === "none") return [];
  if (shot.age === "hero") return [face, body];
  return [`assets/char/${shot.age}.png`, face];
}

async function doRefs() {
  await pool(
    spec.ageRefs
      .filter((r) => !existsSync(`assets/char/${r.id}.png`))
      .map((r) => () =>
        run(
          [
            "--type", "image",
            ...r.refs.flatMap((f) => ["--reference", f]),
            "--prompt", `${spec.style} ${r.prompt}`,
            "--aspect", "1:1",
            "--out", `assets/char/${r.id}.png`,
          ],
          r.id,
        ),
      ),
  );
}

const pick = spec.shots.filter((s) => !only || only.includes(s.id));

async function doStills() {
  await pool(
    pick
      .filter((s) => !existsSync(`assets/shots/${s.id}.png`))
      .map((s) => () => {
        const refs = refsFor(s);
        if (s.extra) refs.push(...s.extra);
        if (s.mood) refs.push(s.mood);
        const prompt = [spec.style, s.age === "none" || s.refs ? "" : spec.hero, s.img, s.mood ? "Use the last reference image only for mood, lighting and environment, not for faces." : ""]
          .filter(Boolean)
          .join(" ");
        return run(
          ["--type", "image", ...refs.flatMap((f) => ["--reference", f]), "--prompt", prompt, "--aspect", "16:9", "--out", `assets/shots/${s.id}.png`],
          `still ${s.id}`,
        );
      }),
  );
}

async function doVideos() {
  await pool(
    pick
      .filter((s) => existsSync(`assets/shots/${s.id}.png`) && !existsSync(`assets/shots/${s.id}.mp4`))
      .map((s) => () =>
        run(
          [
            "--type", "video",
            "--first-frame", `assets/shots/${s.id}.png`,
            "--prompt", `${s.move}. Cinematic, smooth and slow camera, natural believable motion, consistent faces, no cuts, no text, no speech.`,
            "--seconds", String(s.sec),
            "--aspect", "16:9",
            "--out", `assets/shots/${s.id}.mp4`,
          ],
          `video ${s.id}`,
        ),
      ),
  );
}

if (step === "refs" || step === "all") await doRefs();
if (step === "stills" || step === "all") await doStills();
if (step === "videos" || step === "all") await doVideos();

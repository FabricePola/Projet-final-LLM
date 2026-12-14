// Insère les passages rendus (renders/p1, p2, p3) dans la V3, image pour image. Son, chapitres et calage audio de la V3 conservés.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { PATCHES, TOTAL, FPS } from "./plan.mjs";
const V3 = "assets/v3/v3.mp4", OUT = "renders/creer-l-intangible-pola-ia-v3-corrigee-1080p.mp4";
const entrees = [], filtres = [], ordre = [];
let pos = 0, k = 0;
const gardees = PATCHES.length + 1;
filtres.push(`[0:v]setpts=N/${FPS}/TB,split=${gardees}${[...Array(gardees).keys()].map((i) => `[s${i}]`).join("")}`);
const garde = (a, b) => { filtres.push(`[s${k}]trim=start_frame=${a}:end_frame=${b},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[g${k}]`); ordre.push(`[g${k}]`); k++; };
PATCHES.forEach(([id, a, b], i) => {
  const images = readdirSync(`renders/${id}`).filter((f) => f.endsWith(".png")).sort();
  if (images.length !== b - a) throw new Error(`${id} : ${images.length} images, ${b - a} attendues`);
  const [, tete, chiffres] = images[0].match(/^(.*?)(\d+)\.png$/);
  entrees.push("-framerate", String(FPS), "-start_number", String(+chiffres), "-i", `renders/${id}/${tete}%0${chiffres.length}d.png`);
  garde(pos, a);
  filtres.push(`[${i + 1}:v]format=rgb24,scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+lanczos,format=yuv420p,setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[p${i}]`);
  ordre.push(`[p${i}]`); pos = b;
});
garde(pos, TOTAL);
filtres.push(`${ordre.join("")}concat=n=${ordre.length}:v=1:a=0,setpts=N/${FPS}/TB[v]`);
const ff = (...a) => { const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...a], { stdio: ["ignore", "inherit", "inherit"] }); if (r.status) process.exit(r.status); };
const IMG = "renders/image.mp4";
ff("-i", V3, ...entrees, "-filter_complex", filtres.join(";"), "-map", "[v]", "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-maxrate", "24M", "-bufsize", "30M", "-profile:v", "high", "-level", "4.0", "-g", "48", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-video_track_timescale", "12288", IMG);
ff("-itsoffset", "0.021322", "-i", IMG, "-i", V3, "-map", "0:v", "-map", "1:a", "-c", "copy", "-map_metadata", "1", "-map_chapters", "1", "-movflags", "+faststart", OUT);
console.log(OUT);

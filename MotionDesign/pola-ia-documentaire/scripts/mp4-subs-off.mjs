// ffmpeg's MP4 muxer always enables the first subtitle track, whatever its disposition, so players show it at start.
// This clears the "track enabled" bit in the tkhd of every tx3g (mov_text) track, in place, so the French subtitles
// stay selectable but are off until the viewer turns them on. Sizes do not change; nothing else in the file is touched.
// Usage: node scripts/mp4-subs-off.mjs <file.mp4>
import { openSync, readSync, writeSync, fstatSync, closeSync } from "node:fs";

const file = process.argv[2];
const fd = openSync(file, "r+");
const size = fstatSync(fd).size;
const read = (pos, len) => { const b = Buffer.alloc(len); readSync(fd, b, 0, len, pos); return b; };
function boxes(start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    const h = read(p, 16);
    let sz = h.readUInt32BE(0), hl = 8;
    const type = h.toString("latin1", 4, 8);
    if (sz === 1) { sz = Number(h.readBigUInt64BE(8)); hl = 16; } else if (sz === 0) sz = end - p;
    out.push({ type, pos: p, hl, end: p + sz });
    p += sz;
  }
  return out;
}
const child = (b, t) => boxes(b.pos + b.hl, b.end).find((x) => x.type === t);
const moov = boxes(0, size).find((b) => b.type === "moov");
if (!moov) throw new Error("no moov");
let changed = 0;
for (const trak of boxes(moov.pos + moov.hl, moov.end).filter((b) => b.type === "trak")) {
  const tkhd = child(trak, "tkhd");
  const stbl = child(child(child(trak, "mdia"), "minf"), "stbl");
  const stsd = child(stbl, "stsd");
  const entry = read(stsd.pos + stsd.hl + 8 + 4, 4).toString("latin1"); // full-box header (4) + entry count (4) + entry size (4)
  const flagsPos = tkhd.pos + tkhd.hl + 1;
  const v = read(tkhd.pos + tkhd.hl, 4);
  const flags = (v[1] << 16) | (v[2] << 8) | v[3];
  const id = read(tkhd.pos + tkhd.hl + (v[0] === 1 ? 20 : 12), 4).readUInt32BE(0);
  if (entry === "tx3g" && flags & 1) {
    const nf = flags & ~1;
    writeSync(fd, Buffer.from([(nf >> 16) & 255, (nf >> 8) & 255, nf & 255]), 0, 3, flagsPos);
    console.log(`track ${id} (${entry}): flags 0x${flags.toString(16)} -> 0x${nf.toString(16)}`);
    changed++;
  } else console.log(`track ${id} (${entry}): flags 0x${flags.toString(16)} unchanged`);
}
closeSync(fd);
console.log(changed ? `${changed} subtitle track(s) set to off by default` : "nothing to change");

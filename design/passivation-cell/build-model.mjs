/**
 * Converts the 3D design's `preview.mesh.txt` into the compact model the website loads.
 *
 *   node design/passivation-cell/build-model.mjs <path to preview.mesh.txt>
 *
 * Part order below must match the order of parts in the design. Units in the output: 0.6 per mm.
 */
import fs from "node:fs";
import zlib from "node:zlib";

const names = [
  "fence", "kerb", "slide_frame", "tray", "rails", "gate", "tank_frame", "tank", "tunnel", "upper", "turret", "lower",
  "pedestal", "base", "fore", "drum", "gripper", "carriage", "curtain", "load", "sump", "wrist", "lid", "flange",
  "reset", "reset_red", "reset_green", "reset_blue", "scanner", "interlock",
];

const text = fs.readFileSync(process.argv[2], "utf8");
const parts = JSON.parse(zlib.gunzipSync(Buffer.from(text.slice(text.indexOf(",") + 1), "base64")));
if (parts.length !== names.length) throw new Error(`Expected ${names.length} parts, found ${parts.length}`);

const round = (n) => Math.round(n * 1e4) / 1e4;
const out = parts.map((part, i) => ({
  name: names[i],
  color: part.copies[0].color,
  points: part.points, // xyz, each coordinate stored as the difference from the previous point
  corners: part.corners, // triangle indices, stored as differences
  at: part.copies.map((copy) => copy.matrix.map(round)), // column-major 4×4 matrices
}));
const file = new URL("../../public/projects/passivation-tank-cell/cell.json", import.meta.url);
fs.writeFileSync(file, JSON.stringify(out));
console.log(`${out.length} parts, ${fs.statSync(file).size} bytes`);

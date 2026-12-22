// Draws the app icon (a tomato on a plate) and writes game/farm.ico. Run: node tools/make-icon.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const circle = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ellipse = (cx, cy, rx, ry, a) => (x, y) => { const dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return (u / rx) ** 2 + (v / ry) ** 2 <= 1; };
const rounded = r => (x, y) => { const dx = Math.max(r - x, 0, x - (1 - r)), dy = Math.max(r - y, 0, y - (1 - r)); return dx * dx + dy * dy <= r * r; };
// back to front, in a 1x1 square
const LAYERS = [
  [rounded(0.22), [77, 143, 58]],
  [circle(0.5, 0.56, 0.40), [255, 247, 230]],
  [circle(0.5, 0.56, 0.32), [234, 220, 190]],
  [circle(0.5, 0.57, 0.255), [214, 56, 40]],
  [ellipse(0.40, 0.49, 0.075, 0.045, -0.6), [244, 140, 120]],
  ...[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return [ellipse(0.5 + Math.cos(a) * 0.09, 0.33 + Math.sin(a) * 0.09, 0.11, 0.035, a), [55, 120, 40]]; }),
  [circle(0.5, 0.33, 0.04), [55, 120, 40]]
];

function pixels(size) {
  const out = Buffer.alloc(size * size * 4), S = 4;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const x = (px + (sx + 0.5) / S) / size, y = (py + (sy + 0.5) / S) / size;
      let col = null; for (const [hit, c] of LAYERS) if (hit(x, y)) col = c;
      if (col) { r += col[0]; g += col[1]; b += col[2]; n++; }
    }
    const i = (py * size + px) * 4;
    if (n) { out[i] = r / n; out[i + 1] = g / n; out[i + 2] = b / n; out[i + 3] = 255 * n / (S * S); }
  }
  return out;
}
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const head = Buffer.alloc(4); head.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]), tail = Buffer.alloc(4); tail.writeUInt32BE(crc(body));
  return Buffer.concat([head, body, tail]);
}
function png(size) {
  const raw = pixels(size), rows = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) raw.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const sizes = [16, 32, 48, 64, 256], images = sizes.map(png);
const header = Buffer.alloc(6 + 16 * sizes.length); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const at = 6 + 16 * i; header[at] = header[at + 1] = s === 256 ? 0 : s; header.writeUInt16LE(1, at + 4); header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(images[i].length, at + 8); header.writeUInt32LE(offset, at + 12); offset += images[i].length;
});
fs.writeFileSync(path.join(__dirname, '..', 'game', 'farm.ico'), Buffer.concat([header, ...images]));
fs.writeFileSync(path.join(__dirname, '..', 'icon.png'), images[sizes.length - 1]);
console.log('wrote game/farm.ico and icon.png');

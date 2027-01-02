// Dependency-free PNG reader/writer and a simple atlas packer.
import { deflateSync, inflateSync } from 'node:zlib';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Img } from './core.ts';

const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Uint8Array) { const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length, 0); o.write(type, 4, 'latin1'); Buffer.from(data).copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + data.length)), 8 + data.length); return o; }

/** Writes an indexed PNG when the image has 256 colours or fewer, otherwise RGBA. */
export function encodePNG(im: Img): Buffer {
  const { w, h, d } = im, pal = new Map<number, number>(); const idx = new Uint8Array(w * h); let ok = true;
  for (let i = 0; i < w * h && ok; i++) { const a = d[i * 4 + 3], k = a === 0 ? 0 : ((d[i * 4] << 24) | (d[i * 4 + 1] << 16) | (d[i * 4 + 2] << 8) | a) >>> 0; let p = pal.get(k); if (p === undefined) { if (pal.size >= 256) { ok = false; break; } p = pal.size; pal.set(k, p); } idx[i] = p; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (ok) {
    ihdr[9] = 3; const plte = Buffer.alloc(pal.size * 3), trns = Buffer.alloc(pal.size); for (const [k, i] of pal) { plte[i * 3] = k >>> 24; plte[i * 3 + 1] = (k >>> 16) & 255; plte[i * 3 + 2] = (k >>> 8) & 255; trns[i] = k & 255; }
    const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) Buffer.from(idx.buffer, y * w, w).copy(raw, y * (w + 1) + 1);
    return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('PLTE', plte), chunk('tRNS', trns), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array())]);
  }
  // full colour: each row picks whichever of the five standard filters leaves the least to store
  ihdr[9] = 6; const st = w * 4, raw = Buffer.alloc((st + 1) * h), tries = [0, 1, 2, 3, 4].map(() => Buffer.alloc(st)), zero = new Uint8Array(st);
  for (let y = 0; y < h; y++) { const row = d.subarray(y * st, (y + 1) * st), up = y ? d.subarray((y - 1) * st, y * st) : zero; let best = 0, low = Infinity; for (let f = 0; f < 5; f++) { const t = tries[f]; let sum = 0; for (let x = 0; x < st; x++) { const a = x >= 4 ? row[x - 4] : 0, b = up[x], c = x >= 4 ? up[x - 4] : 0; let v = row[x]; if (f === 1) v -= a; else if (f === 2) v -= b; else if (f === 3) v -= (a + b) >> 1; else if (f === 4) { const e = a + b - c, pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - c); v -= pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } v &= 255; t[x] = v; sum += v < 128 ? v : 256 - v; } if (sum < low) { low = sum; best = f; } } raw[y * (st + 1)] = best; tries[best].copy(raw, y * (st + 1) + 1); }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array())]);
}
export function savePNG(path: string, im: Img) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, encodePNG(im)); }

export function decodePNG(buf: Buffer): Img {
  let p = 8, w = 0, h = 0, ct = 6; const id: Buffer[] = []; let plte: Buffer | null = null, trns: Buffer | null = null;
  while (p < buf.length) { const n = buf.readUInt32BE(p), t = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (t === 'PLTE') plte = d; else if (t === 'tRNS') trns = d; else if (t === 'IDAT') id.push(d); p += 12 + n; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1, raw = inflateSync(Buffer.concat(id)), st = w * bpp, un = Buffer.alloc(st * h), im = new Img(w, h);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let x = 0; x < st; x++) { const c = raw[y * (st + 1) + 1 + x], a = x >= bpp ? un[y * st + x - bpp] : 0, b = y ? un[(y - 1) * st + x] : 0, q = y && x >= bpp ? un[(y - 1) * st + x - bpp] : 0; let v = c; if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const e = a + b - q, pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - q); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : q; } un[y * st + x] = v & 255; } }
  for (let i = 0; i < w * h; i++) { if (ct === 3) { const k = un[i]; im.d[i * 4] = plte![k * 3]; im.d[i * 4 + 1] = plte![k * 3 + 1]; im.d[i * 4 + 2] = plte![k * 3 + 2]; im.d[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255; } else { for (let k = 0; k < bpp; k++) im.d[i * 4 + k] = un[i * bpp + k]; if (bpp === 3) im.d[i * 4 + 3] = 255; } }
  return im;
}
export const loadPNG = (path: string) => decodePNG(readFileSync(path));

export interface Cel { name: string; img: Img; px: number; py: number } // pivot inside img
export interface AtlasFrame { x: number; y: number; w: number; h: number; px: number; py: number }
/** Trims, de-duplicates and shelf-packs frames. Pivots are kept relative to the trimmed frame. `pad` leaves clear pixels round a frame that will be read past its own edge. */
export function pack(cels: Cel[], width: number, pad: (name: string) => number = () => 0): { img: Img; frames: Record<string, AtlasFrame> } {
  const seen = new Map<string, number>(), uniq: { img: Img; px: number; py: number; x: number; y: number }[] = [], ref: number[] = [];
  for (const c of cels) { const b = c.img.bounds(), m = pad(c.name); if (m) { b.x -= m; b.y -= m; b.w += m * 2; b.h += m * 2; } const im = c.img.crop(b.x, b.y, b.w, b.h), key = b.w + 'x' + b.h + ':' + Buffer.from(im.d.buffer).toString('latin1'); let i = seen.get(key + (c.px - b.x) + ',' + (c.py - b.y)); if (i === undefined) { i = uniq.length; uniq.push({ img: im, px: c.px - b.x, py: c.py - b.y, x: 0, y: 0 }); seen.set(key + (c.px - b.x) + ',' + (c.py - b.y), i); } ref.push(i); }
  const order = uniq.map((_, i) => i).sort((a, b) => uniq[b].img.h - uniq[a].img.h || uniq[b].img.w - uniq[a].img.w);
  let x = 1, y = 1, row = 0; for (const i of order) { const u = uniq[i]; if (x + u.img.w + 1 > width) { x = 1; y += row + 1; row = 0; } u.x = x; u.y = y; x += u.img.w + 1; row = Math.max(row, u.img.h); }
  const H = y + row + 1, img = new Img(width, H); for (const u of uniq) img.blit(u.img, u.x, u.y);
  const frames: Record<string, AtlasFrame> = {}; cels.forEach((c, i) => { const u = uniq[ref[i]]; frames[c.name] = { x: u.x, y: u.y, w: u.img.w, h: u.img.h, px: u.px, py: u.py }; });
  return { img, frames };
}
/** Contact sheet for eyeballing work. */
export function sheet(ims: Img[], cols: number, bg = 0x26343a, zoom = 3, pad = 2): Img {
  const w = Math.max(...ims.map(i => i.w)) + pad, h = Math.max(...ims.map(i => i.h)) + pad, o = new Img(w * cols, h * Math.ceil(ims.length / cols)).fill(bg);
  ims.forEach((im, i) => o.blit(im, (i % cols) * w + ((w - im.w) >> 1), ((i / cols) | 0) * h + h - im.h)); return o.scale(zoom);
}

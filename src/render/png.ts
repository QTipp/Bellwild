// Reads the supplied animation sheets exactly as they were saved: one byte per pixel and a table of up to 256 colours, or four bytes per pixel.
// Keeping them that way on the graphics chip takes a quarter of the memory of ordinary pictures, with every pixel unchanged.
export interface Sheet { w: number; h: number; /** one colour number per pixel, or four bytes when there is no colour table */ px: Uint8Array; /** 256 colours, four bytes each */ pal: Uint8Array | null }

/** Unpacks zlib data. Used only where the browser has no unpacker of its own (iOS 16.0 to 16.3). */
export function inflate(src: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size); let at = 2, bit = 0, n = 0, o = 0; // skip the two-byte zlib header
  const bits = (k: number) => { while (n < k) { bit |= src[at++] << n; n += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; n -= k; return v; };
  const table = (len: Uint8Array) => { const count = new Uint16Array(16), first = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) first[i] = first[i - 1] + count[i - 1]; for (let i = 0; i < len.length; i++) if (len[i]) sym[first[len[i]]++] = i; return { count, sym }; };
  const read = (t: ReturnType<typeof table>) => { let code = 0, start = 0, base = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < start) return t.sym[base + code - start]; base += c; start = (start + c) << 1; code <<= 1; } throw new Error('Bad image data'); };
  const L0 = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], L1 = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], D0 = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], D1 = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) { last = bits(1); const kind = bits(2);
    if (kind === 0) { bit = 0; n = 0; const len = src[at] | (src[at + 1] << 8); at += 4; out.set(src.subarray(at, at + len), o); at += len; o += len; continue; } let lit, dist;
    if (kind === 1) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280, 288); lit = table(a); dist = table(new Uint8Array(30).fill(5)); }
    else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORDER[i]] = bits(3); const ct = table(cl), all = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = read(ct); if (s < 16) all[i++] = s; else { const v = s === 16 ? all[i - 1] : 0, r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); all.fill(v, i, i + r); i += r; } } lit = table(all.subarray(0, hl)); dist = table(all.subarray(hl)); }
    for (;;) { const s = read(lit); if (s < 256) out[o++] = s; else if (s === 256) break; else { let len = L0[s - 257] + bits(L1[s - 257]); const d = read(dist), back = D0[d] + bits(D1[d]); while (len--) { out[o] = out[o - back]; o++; } } } }
  return out;
}

const unpack = async (z: Uint8Array, size: number): Promise<Uint8Array> => (typeof DecompressionStream === 'undefined' ? inflate(z, size) : new Uint8Array(await new Response(new Blob([z as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()));

export async function readSheet(file: ArrayBuffer | Uint8Array, open: typeof unpack = unpack): Promise<Sheet> {
  const b = file instanceof Uint8Array ? file : new Uint8Array(file), v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (v.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG');
  let w = 0, h = 0, B = 1; const pal = new Uint8Array(1024), parts: Uint8Array[] = []; pal.fill(0);
  for (let at = 8; at < b.length;) { const n = v.getUint32(at), kind = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]), d = b.subarray(at + 8, at + 8 + n); at += 12 + n; if (kind === 'IHDR') { w = v.getUint32(16); h = v.getUint32(20); if (d[8] !== 8 || (d[9] !== 3 && d[9] !== 6) || d[12] !== 0) throw new Error('Sheets must be 8-bit PNGs, with a colour table or with transparency'); B = d[9] === 6 ? 4 : 1; } else if (kind === 'PLTE') for (let i = 0; i < n / 3; i++) { pal[i * 4] = d[i * 3]; pal[i * 4 + 1] = d[i * 3 + 1]; pal[i * 4 + 2] = d[i * 3 + 2]; pal[i * 4 + 3] = 255; } else if (kind === 'tRNS') for (let i = 0; i < n; i++) pal[i * 4 + 3] = d[i]; else if (kind === 'IDAT') parts.push(d); else if (kind === 'IEND') break; }
  let z = parts[0]; if (parts.length > 1) { z = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { z.set(p, o); o += p.length; } }
  const W = w * B, raw = await open(z, (W + 1) * h), px = new Uint8Array(W * h); if (raw.length !== (W + 1) * h) throw new Error('Image data is the wrong size');
  /* a large one takes a phone longer than a frame to put together, so it is done a few rows at a time while the game goes on */ let since = performance.now(); for (let y = 0, i = 0, o = 0; y < h; y++) { if ((y & 31) === 31 && performance.now() - since > 5) { await new Promise<void>(r => setTimeout(r, 0)); since = performance.now(); } const f = raw[i++]; if (f === 0) { px.set(raw.subarray(i, i + W), o); i += W; o += W; continue; } for (let x = 0; x < W; x++, i++, o++) { const a = x >= B ? px[o - B] : 0, u = y ? px[o - W] : 0; let g = a; if (f === 2) g = u; else if (f === 3) g = (a + u) >> 1; else if (f === 4) { const c = x >= B && y ? px[o - W - B] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); g = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } px[o] = raw[i] + g; } }
  return { w, h, px, pal: B === 1 ? pal : null };
}

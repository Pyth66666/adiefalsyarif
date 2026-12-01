// inflateRawSync in place of node:zlib, for reading Word, Excel and PowerPoint files (zip + deflate).
// A small, plain implementation of RFC 1951 decompression. Office files are a few MB, so speed is not a concern.
import { Buffer } from './buffer.js';

const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CLORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

// A canonical Huffman table: counts per code length and symbols in code order.
function table(lengths) {
  const counts = new Uint16Array(16);
  for (const l of lengths) counts[l]++;
  counts[0] = 0;
  const offs = new Uint16Array(16);
  for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + counts[i - 1];
  const symbols = new Uint16Array(lengths.length);
  for (let s = 0; s < lengths.length; s++) if (lengths[s]) symbols[offs[lengths[s]]++] = s;
  return { counts, symbols };
}

export function inflateRawSync(input) {
  const src = input instanceof Uint8Array ? input : new Uint8Array(input);
  let out = new Uint8Array(Math.max(1024, src.length * 4));
  let o = 0;
  let pos = 0, bit = 0, cur = 0;
  const need = (n) => { if (o + n > out.length) { const b = new Uint8Array(Math.max(out.length * 2, o + n)); b.set(out); out = b; } };
  const bits = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (bit === 0) { if (pos >= src.length) throw new Error('compressed data ends early'); cur = src[pos++]; }
      v |= ((cur >> bit) & 1) << i;
      bit = (bit + 1) & 7;
    }
    return v;
  };
  const decode = (t) => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const count = t.counts[len];
      if (code - count < first) return t.symbols[index + (code - first)];
      index += count; first += count; first <<= 1; code <<= 1;
    }
    throw new Error('bad compressed data');
  };
  let fixedL = null, fixedD = null;
  let last = 0;
  while (!last) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      bit = 0; // skip to the byte boundary
      if (pos + 4 > src.length) throw new Error('compressed data ends early');
      const len = src[pos] | (src[pos + 1] << 8);
      pos += 4;
      need(len); out.set(src.subarray(pos, pos + len), o); o += len; pos += len;
      continue;
    }
    let lt, dt;
    if (type === 1) {
      if (!fixedL) {
        const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
        fixedL = table(l); fixedD = table(new Uint8Array(30).fill(5));
      }
      lt = fixedL; dt = fixedD;
    } else if (type === 2) {
      const hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
      const cl = new Uint8Array(19);
      for (let i = 0; i < hclen; i++) cl[CLORDER[i]] = bits(3);
      const ct = table(cl);
      const lens = new Uint8Array(hlit + hdist);
      for (let i = 0; i < hlit + hdist;) {
        const sym = decode(ct);
        if (sym < 16) lens[i++] = sym;
        else {
          let rep, val = 0;
          if (sym === 16) { if (!i) throw new Error('bad compressed data'); val = lens[i - 1]; rep = 3 + bits(2); }
          else if (sym === 17) rep = 3 + bits(3);
          else rep = 11 + bits(7);
          while (rep--) lens[i++] = val;
        }
      }
      lt = table(lens.subarray(0, hlit)); dt = table(lens.subarray(hlit));
    } else throw new Error('bad compressed block type');
    for (;;) {
      const sym = decode(lt);
      if (sym < 256) { need(1); out[o++] = sym; continue; }
      if (sym === 256) break;
      const li = sym - 257;
      const len = LBASE[li] + bits(LEXT[li]);
      const di = decode(dt);
      const dist = DBASE[di] + bits(DEXT[di]);
      if (dist > o) throw new Error('bad compressed data');
      need(len);
      for (let k = 0; k < len; k++, o++) out[o] = out[o - dist];
    }
  }
  return Buffer.from(out.subarray(0, o));
}

export default { inflateRawSync };

// The part of Node's Buffer that the scanner, report writer and file readers use, on top of Uint8Array.
const enc = new TextEncoder();
const decoders = {};
const decoder = (name) => decoders[name] || (decoders[name] = new TextDecoder(name, { fatal: false }));

export class Buffer extends Uint8Array {
  static from(x, encoding) {
    if (typeof x === 'string') {
      if (encoding === 'latin1' || encoding === 'binary') { const b = new Buffer(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i) & 255; return b; }
      if (encoding === 'base64') { const s = atob(x); const b = new Buffer(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
      const u = enc.encode(x); return new Buffer(u.buffer, u.byteOffset, u.length);
    }
    if (x instanceof ArrayBuffer) return new Buffer(x.slice(0));
    const b = new Buffer(x.length); b.set(x); return b;
  }
  static alloc(n) { return new Buffer(n); }
  static isBuffer(x) { return x instanceof Buffer; }
  static concat(list) { const n = list.reduce((a, b) => a + b.length, 0); const out = new Buffer(n); let o = 0; for (const b of list) { out.set(b, o); o += b.length; } return out; }

  toString(encoding = 'utf8', start = 0, end = this.length) {
    const part = start === 0 && end === this.length ? this : this.subarray(start, end);
    if (encoding === 'latin1' || encoding === 'binary') { let s = ''; for (let i = 0; i < part.length; i += 8192) s += String.fromCharCode.apply(null, part.subarray(i, i + 8192)); return s; }
    if (encoding === 'utf16le' || encoding === 'ucs2') return decoder('utf-16le').decode(part);
    if (encoding === 'base64') return btoa(part.toString('latin1'));
    return decoder('utf-8').decode(part);
  }
  #view() { return new DataView(this.buffer, this.byteOffset, this.byteLength); }
  readUInt16LE(o) { return this.#view().getUint16(o, true); }
  readUInt32LE(o) { return this.#view().getUint32(o, true); }
  readBigUInt64LE(o) { return this.#view().getBigUint64(o, true); }
  lastIndexOf(seq, from) {
    if (typeof seq === 'number') return super.lastIndexOf(seq, from ?? this.length - 1);
    const n = seq.length;
    outer: for (let i = Math.min(from ?? this.length - n, this.length - n); i >= 0; i--) {
      for (let k = 0; k < n; k++) if (this[i + k] !== seq[k]) continue outer;
      return i;
    }
    return -1;
  }
}

if (!globalThis.Buffer) globalThis.Buffer = Buffer;

// An in-memory file system in place of node:fs. The report writer writes into it, and Compare reads a
// saved report from it after the page copies the report in from browser storage.
import { Buffer } from './buffer.js';

export const files = new Map(); // path -> { data: string, mtime: number }
const fds = new Map();
let nextFd = 3;
const norm = (p) => String(p).replace(/\\/g, '/').replace(/\/+/g, '/').replace(/\/$/, '');

export function existsSync(p) { return files.has(norm(p)); }
export function statSync(p) {
  const f = files.get(norm(p));
  if (!f) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
  return { mtimeMs: f.mtime, size: f.data.length, isFile: () => true, isDirectory: () => false };
}
export function readFileSync(p, encoding) {
  const f = files.get(norm(p));
  if (!f) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
  return encoding ? f.data : Buffer.from(f.data);
}
export function writeFileSync(p, data) { files.set(norm(p), { data: typeof data === 'string' ? data : Buffer.from(data).toString(), mtime: Date.now() }); }
export function mkdirSync() {}
export function openSync(p) { const fd = nextFd++; fds.set(fd, { path: norm(p), parts: [] }); return fd; }
export function writeSync(fd, s) { fds.get(fd).parts.push(String(s)); }
export function closeSync(fd) { const h = fds.get(fd); if (h) { files.set(h.path, { data: h.parts.join(''), mtime: Date.now() }); fds.delete(fd); } }
export function readdirSync(dir) { const d = norm(dir) + '/'; return [...new Set([...files.keys()].filter((k) => k.startsWith(d)).map((k) => k.slice(d.length).split('/')[0]))]; }
export function rmSync(dir) { const d = norm(dir); for (const k of [...files.keys()]) if (k === d || k.startsWith(d + '/')) files.delete(k); }
export function createReadStream() { throw new Error('Streaming files is not available in the browser'); }

/** Every file under a folder, as { name: text }. */
export function take(dir) {
  const d = norm(dir) + '/';
  const out = {};
  for (const [k, v] of files) if (k.startsWith(d)) out[k.slice(d.length)] = v.data;
  return out;
}
/** Puts saved files back under a folder. */
export function put(dir, map, mtime = Date.now()) { for (const [name, data] of Object.entries(map)) files.set(norm(dir + '/' + name), { data, mtime }); }

export default { existsSync, statSync, readFileSync, writeFileSync, mkdirSync, openSync, writeSync, closeSync, readdirSync, rmSync, createReadStream };

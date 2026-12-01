// Forward-slash paths in place of node:path; the browser has no drives or folders, only names.
export const sep = '/';
const clean = (parts) => {
  const out = [];
  for (const p of parts.join('/').replace(/\\/g, '/').split('/')) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop(); else out.push(p);
  }
  return out.join('/');
};
export const join = (...p) => clean(p);
export const resolve = (...p) => clean(p);
export const dirname = (p) => { const s = String(p).replace(/\\/g, '/'); const i = s.lastIndexOf('/'); return i > 0 ? s.slice(0, i) : '.'; };
export const basename = (p, ext) => { let b = String(p).replace(/\\/g, '/').split('/').filter(Boolean).pop() || ''; if (ext && b.endsWith(ext)) b = b.slice(0, -ext.length); return b; };
export const extname = (p) => { const b = basename(p); const i = b.lastIndexOf('.'); return i > 0 ? b.slice(i) : ''; };
export const relative = (from, to) => { const f = clean([from]); const t = clean([to]); return t.startsWith(f + '/') ? t.slice(f.length + 1) : t; };
export default { sep, join, resolve, dirname, basename, extname, relative };

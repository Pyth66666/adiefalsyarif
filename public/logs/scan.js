// The scan itself, run by scan-worker.js in the browser (and by test/browser.test.js in Node): the same scanner, rules and report writer as the
// desktop app (lib/ is copied from src/ by build-browser.cjs). Files are read from the visitor's disk by
// the browser; nothing is uploaded.
import './lib/shims/buffer.js';
import * as ruleset from './lib/rules.js';
import { createScanner, summariseIps } from './lib/scanner.js';
import { writeReports } from './lib/report.js';
import { take, rmSync } from './lib/shims/fs.js';

const MAX_MATCH_LEN = 8192;

function sniff(head) {
  const n = head.length;
  const text = (a, b) => String.fromCharCode(...head.subarray(a, b));
  if (n >= 8 && text(0, 7) === 'ElfFile') return { kind: 'evtx' };
  if (n >= 2 && head[0] === 0x1f && head[1] === 0x8b) return { kind: 'gzip', encoding: 'utf-8' };
  if (n >= 4 && head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04) return { kind: 'zip' };
  if (n >= 2 && head[0] === 0xff && head[1] === 0xfe) return { kind: 'text', encoding: 'utf-16le' };
  let nul = 0, oddNul = 0;
  for (let i = 0; i < n; i++) if (head[i] === 0) { nul++; if (i % 2 === 1) oddNul++; }
  if (n > 64 && oddNul > n * 0.4 && nul - oddNul < n * 0.05) return { kind: 'text', encoding: 'utf-16le' };
  if (n > 64 && nul > n * 0.3) return { kind: 'binary' };
  return { kind: 'text', encoding: 'utf-8' };
}

// Feeds a byte stream to the scanner line by line, like scanner.js's consume().
async function consume(scanner, stream, ctx, encoding) {
  const reader = stream.pipeThrough(new TextDecoderStream(encoding)).getReader();
  let left = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const s = left + value;
    let start = 0, idx;
    while ((idx = s.indexOf('\n', start)) !== -1) { scanner.processLine(s.slice(start, idx), ctx); start = idx + 1; }
    left = s.slice(start);
    if (left.length > 4 * MAX_MATCH_LEN * 16) { scanner.processLine(left, ctx); left = ''; }
  }
  if (left.length) scanner.processLine(left, ctx);
}

// Counts raw bytes as they are read, for the progress bar.
const counter = (onBytes) => new TransformStream({ transform(chunk, c) { onBytes(chunk.byteLength); c.enqueue(chunk); } });

async function scanZip(scanner, file, rel, ctxFor, onBytes) {
  const u8 = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
  const tailLen = Math.min(file.size, 65536 + 22 + 76);
  const tail = await u8(file.size - tailLen, file.size);
  const dv = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip end record not found (file may be incomplete)');
  let count = dv(tail).getUint16(eocd + 10, true);
  let cdSize = dv(tail).getUint32(eocd + 12, true);
  let cdOff = dv(tail).getUint32(eocd + 16, true);
  if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
    let loc = -1;
    for (let i = eocd - 20; i >= 0; i--) if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 6 && tail[i + 3] === 7) { loc = i; break; }
    if (loc < 0) throw new Error('zip64 locator not found');
    const rec = dv(await u8(Number(dv(tail).getBigUint64(loc + 8, true)), Number(dv(tail).getBigUint64(loc + 8, true)) + 56));
    count = Number(rec.getBigUint64(32, true)); cdSize = Number(rec.getBigUint64(40, true)); cdOff = Number(rec.getBigUint64(48, true));
  }
  const cdb = await u8(cdOff, cdOff + cdSize);
  const cd = dv(cdb);
  const names = new TextDecoder();
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cdb.length; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const flags = cd.getUint16(p + 8, true), method = cd.getUint16(p + 10, true);
    let csize = cd.getUint32(p + 20, true), usize = cd.getUint32(p + 24, true);
    const nlen = cd.getUint16(p + 28, true), elen = cd.getUint16(p + 30, true), clen = cd.getUint16(p + 32, true);
    let off = cd.getUint32(p + 42, true);
    const name = names.decode(cdb.subarray(p + 46, p + 46 + nlen));
    for (let q = p + 46 + nlen, end = q + elen; q + 4 <= end;) {
      const id = cd.getUint16(q, true), sz = cd.getUint16(q + 2, true);
      if (id === 1) {
        let r = q + 4;
        if (usize === 0xffffffff) { usize = Number(cd.getBigUint64(r, true)); r += 8; }
        if (csize === 0xffffffff) { csize = Number(cd.getBigUint64(r, true)); r += 8; }
        if (off === 0xffffffff) off = Number(cd.getBigUint64(r, true));
      }
      q += 4 + sz;
    }
    p += 46 + nlen + elen + clen;
    if (name.endsWith('/') || usize === 0 || csize === 0) continue;
    const entryRel = rel + '!' + name;
    if (flags & 1) { scanner.stats.skipped.push({ file: entryRel, reason: 'password-protected zip entry' }); continue; }
    if (method !== 0 && method !== 8) { scanner.stats.skipped.push({ file: entryRel, reason: 'unsupported zip compression' }); continue; }
    const lh = dv(await u8(off, off + 30));
    const start = off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    let stream = file.slice(start, start + csize).stream().pipeThrough(counter(onBytes));
    if (method === 8) stream = stream.pipeThrough(new DecompressionStream('deflate-raw'));
    try { await consume(scanner, stream, ctxFor(entryRel), 'utf-8'); }
    catch (e) { scanner.stats.errors.push({ file: entryRel, error: e.message }); }
    scanner.stats.zipEntries = (scanner.stats.zipEntries || 0) + 1;
  }
}

/** Scans files ([{ file: Blob, rel }]) and returns the report files ({ name: text }) and meta. post(msg) gets progress. */
export async function runScan({ id, inputs, files, startedAt }, postMessage) {
  let lastPost = 0;
  const started = new Date(startedAt);
  const totalBytes = files.reduce((a, f) => a + f.file.size, 0);
  const scanner = createScanner(ruleset, {});
  const s = scanner.stats;
  let readBytes = 0;
  const post = (force) => {
    if (!force && Date.now() - lastPost < 400) return;
    lastPost = Date.now();
    const secs = Math.max(0.001, (Date.now() - startedAt) / 1000);
    postMessage({ type: 'progress', files: s.files, totalFiles: files.length, bytes: readBytes, totalBytes, lines: s.lines, hits: s.hits, rate: Math.round(readBytes / 1e6 / secs) });
  };
  const onBytes = (n) => { readBytes += n; post(false); };
  {
    postMessage({ type: 'stage', stage: 'scanning' });
    for (const { file, rel } of files) {
      const mtime = new Date(file.lastModified || Date.now());
      const ctxFor = (r) => ({ rel: r, lineNo: 0, format: undefined, fields: null, web: false, xml: false, year: mtime.getFullYear() });
      try {
        const info = sniff(new Uint8Array(await file.slice(0, 4096).arrayBuffer()));
        if (info.kind === 'binary') { s.skipped.push({ file: rel, reason: 'binary file' }); readBytes += file.size; }
        else if (info.kind === 'evtx') { s.skipped.push({ file: rel, reason: '.evtx needs the desktop app (Windows wevtutil)' }); readBytes += file.size; }
        else if (info.kind === 'zip') await scanZip(scanner, file, rel, ctxFor, onBytes);
        else {
          let stream = file.stream().pipeThrough(counter(onBytes));
          if (info.kind === 'gzip') stream = stream.pipeThrough(new DecompressionStream('gzip'));
          await consume(scanner, stream, ctxFor(rel), info.encoding);
        }
      } catch (e) {
        s.errors.push({ file: rel, error: e.message });
      }
      s.files++;
      s.bytes += file.size;
      post(false);
    }
    post(true);
    postMessage({ type: 'stage', stage: 'writing' });
    const result = scanner.finish();
    const dir = 'reports/' + id;
    writeReports(dir, {
      generatedAt: started.toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      durationSeconds: Math.round((Date.now() - startedAt) / 1000),
      inputs,
      stats: result.stats,
      findings: result.findings,
      ips: summariseIps(result.findings),
      timeline: result.timeline,
      ruleCounts: result.ruleCounts,
      iocHosts: result.iocHosts.slice(0, 200),
      iocHashes: result.iocHashes.slice(0, 200),
      intel: null,
      ai: null,
      notes: ['Scanned in the browser: rules only. The logs were read on this computer and not uploaded. No threat-intel lookups and no AI review.'],
    });
    const out = take(dir);
    rmSync(dir);
    return { files: out, meta: JSON.parse(out['meta.json']) };
  }
}

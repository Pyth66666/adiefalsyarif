// Streams log files line by line, applies the rules, and groups hits into findings.

import fs from './shims/fs.js';
import path from './shims/path.js';
import zlib from './shims/zlib.js';
import { spawn } from './shims/stubs.js';
import { StringDecoder } from './shims/stubs.js';
import { buildMatcher } from './matcher.js';
import {
  decode, unescapeXml, findTimestamp, findIp, parseFieldsHeader, parseW3c, parseCombined, looksCombined,
} from './parse.js';

const MAX_MATCH_LEN = 8192; // characters of a line that are tested
const MAX_SAMPLE_LEN = 1000; // characters of a line that are stored
const MAX_GROUPS = 300000;
const SAMPLES_PER_GROUP = 3;
const LOGIN_URL = /log[io]n|sign-?in|authenticate|\bauth\b|token|password|account\//i;
const URL_HOST = /\b(?:https?|ftp|tftp|ldaps?|rmi|dns|gopher):\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3})/gi;
const HASH = /\b(?:[a-f0-9]{64}|[a-f0-9]{40}|[a-f0-9]{32})\b/gi;
const SEVERITY_INDEX = { critical: 0, high: 1, medium: 2, low: 3 };

// Substrings of a 1 MB read chunk keep the whole chunk alive; copy what we store.
const own = (s) => Buffer.from(s, 'utf8').toString('utf8');

export function listFiles(inputs, exclude = []) {
  const files = [];
  const skip = exclude.map((p) => path.resolve(p).toLowerCase());
  const walk = (p) => {
    const full = path.resolve(p);
    if (skip.some((s) => full.toLowerCase() === s)) return;
    let st;
    try {
      st = fs.statSync(full);
    } catch {
      return;
    }
    if (st.isDirectory()) {
      const base = path.basename(full);
      if (base === 'node_modules' || base === '.git') return;
      for (const name of fs.readdirSync(full).sort()) walk(path.join(full, name));
    } else if (st.isFile() && st.size > 0) {
      files.push({ path: full, size: st.size, mtime: st.mtime });
    }
  };
  inputs.forEach(walk);
  return files;
}

function sniff(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(4096);
  const n = fs.readSync(fd, buf, 0, buf.length, 0);
  fs.closeSync(fd);
  const head = buf.subarray(0, n);
  if (n >= 8 && head.subarray(0, 7).toString('latin1') === 'ElfFile') return { kind: 'evtx' };
  if (n >= 2 && head[0] === 0x1f && head[1] === 0x8b) return { kind: 'gzip', encoding: 'utf8' };
  if (n >= 4 && head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04) return { kind: 'zip' };
  if (n >= 2 && head[0] === 0xff && head[1] === 0xfe) return { kind: 'text', encoding: 'utf16le' };
  let nul = 0;
  let oddNul = 0;
  for (let i = 0; i < n; i++) {
    if (head[i] === 0) {
      nul++;
      if (i % 2 === 1) oddNul++;
    }
  }
  if (n > 64 && oddNul > n * 0.4 && nul - oddNul < n * 0.05) return { kind: 'text', encoding: 'utf16le' };
  if (n > 64 && nul > n * 0.3) return { kind: 'binary' };
  return { kind: 'text', encoding: 'utf8' };
}

export function createScanner(ruleset, options = {}) {
  const { rules, builtinAggregates } = ruleset;
  const matcher = buildMatcher(rules);
  const found = [];

  const groups = new Map();
  const aggregates = new Map();
  const timeline = new Map(); // day -> [critical, high, medium, low]
  const ruleCounts = new Map();
  const iocHosts = new Map();
  const iocHashes = new Map();
  const stats = { files: 0, lines: 0, bytes: 0, hits: 0, droppedGroups: 0, skipped: [], errors: [] };

  let hitFd = null;
  let hitBuf = [];
  let hitBufLen = 0;
  if (options.hitsFile) hitFd = fs.openSync(options.hitsFile, 'w');
  const flushHits = () => {
    if (hitFd !== null && hitBuf.length) fs.writeSync(hitFd, hitBuf.join(''));
    hitBuf = [];
    hitBufLen = 0;
  };

  function bump(map, key, n = 1) {
    map.set(key, (map.get(key) || 0) + n);
  }

  function countAggregate(id, ip, ts, ctx, line) {
    const key = id + '|' + (ip || 'unknown');
    let a = aggregates.get(key);
    if (!a) {
      a = { id, ip: own(ip || ''), count: 0, first: ts, last: ts, files: new Map(), samples: [] };
      aggregates.set(key, a);
    }
    a.count++;
    if (ts) {
      if (!a.first || ts < a.first) a.first = ts;
      if (!a.last || ts > a.last) a.last = ts;
    }
    if (a.files.size < 20 || a.files.has(ctx.rel)) bump(a.files, ctx.rel);
    if (a.samples.length < SAMPLES_PER_GROUP) {
      a.samples.push({ file: ctx.rel, line: ctx.lineNo, text: own(line.slice(0, MAX_SAMPLE_LEN)) });
    }
  }

  function recordHit(rule, ctx, line, ts, ip, status, matchText) {
    if (rule.aggregate) {
      countAggregate(rule.id, ip, ts, ctx, line);
      return;
    }
    stats.hits++;
    bump(ruleCounts, rule.id);
    if (ts.length >= 10) {
      const day = ts.slice(0, 10);
      let t = timeline.get(day);
      if (!t) timeline.set(day, (t = [0, 0, 0, 0]));
      t[SEVERITY_INDEX[rule.severity]]++;
    }

    const text = line.length > MAX_SAMPLE_LEN ? line.slice(0, MAX_SAMPLE_LEN) : line;
    const key = rule.id + '|' + (ip || text.replace(/\d+/g, '0').slice(0, 160));
    let g = groups.get(key);
    if (!g) {
      if (groups.size >= MAX_GROUPS) {
        stats.droppedGroups++;
        g = null;
      } else {
        g = { ruleId: rule.id, ip: own(ip || ''), count: 0, ok: 0, statuses: {}, first: ts, last: ts, files: new Map(), samples: [] };
        groups.set(key, g);
      }
    }
    if (g) {
      g.count++;
      if (ts) {
        if (!g.first || ts < g.first) g.first = ts;
        if (!g.last || ts > g.last) g.last = ts;
      }
      const success = status.length === 3 && status.charCodeAt(0) === 50; // 2xx only: a 302 is usually just a redirect to login
      if (status) g.statuses[status] = (g.statuses[status] || 0) + 1;
      if (success) g.ok++;
      if (g.files.size < 20 || g.files.has(ctx.rel)) bump(g.files, ctx.rel);
      const wantSample = g.samples.length < SAMPLES_PER_GROUP ? g.samples.length : success && !g.samples.some((s) => s.status && s.status[0] === '2') ? SAMPLES_PER_GROUP - 1 : -1;
      if (wantSample >= 0) g.samples[wantSample] = { file: ctx.rel, line: ctx.lineNo, ts, status: own(status), text: own(text) };
    }

    if (rule.ioc) {
      URL_HOST.lastIndex = 0;
      let m;
      while ((m = URL_HOST.exec(matchText)) !== null) bump(iocHosts, m[1].toLowerCase());
    }
    if (!ctx.web) {
      HASH.lastIndex = 0;
      let m;
      while ((m = HASH.exec(line)) !== null) bump(iocHashes, m[0].toLowerCase());
    }

    if (hitFd !== null) {
      const rec = JSON.stringify({ file: ctx.rel, line: ctx.lineNo, ts, rule: rule.id, severity: rule.severity, ip, status, text }) + '\n';
      hitBuf.push(rec);
      hitBufLen += rec.length;
      if (hitBufLen > 1 << 20) flushHits();
    }
  }

  function processLine(line, ctx) {
    ctx.lineNo++;
    let len = line.length;
    if (len === 0) return;
    if (line.charCodeAt(len - 1) === 13) {
      line = line.slice(0, len - 1);
      len--;
      if (len === 0) return;
    }
    stats.lines++;

    if (line.charCodeAt(0) === 35 /* # */) {
      if (line.startsWith('#Fields:')) {
        ctx.fields = parseFieldsHeader(line);
        ctx.format = 'w3c';
        return;
      }
      if (line.startsWith('#Software:') || line.startsWith('#Version:') || line.startsWith('#Date:')) return;
    }
    if (ctx.xml) line = unescapeXml(line);
    if (ctx.format === undefined) ctx.format = looksCombined(line) ? 'combined' : 'generic';

    let web = null;
    if (ctx.format === 'w3c') web = parseW3c(line, ctx.fields);
    else if (ctx.format === 'combined') web = parseCombined(line);
    ctx.web = web !== null;

    if (web !== null) {
      const st = web.status;
      if (st.length === 3 && st.charCodeAt(0) === 52 /* 4xx */) {
        if (st === '404') countAggregate('not-found-flood', web.ip, web.ts, ctx, line);
        else if ((st === '401' || st === '403' || st === '400') && LOGIN_URL.test(web.uri)) {
          countAggregate('web-login-failures', web.ip, web.ts, ctx, line);
        }
      } else if (st === '530' && web.method === 'PASS') {
        countAggregate('ftp-login-failures', web.ip, web.ts, ctx, line);
      }
    }

    const raw = len > MAX_MATCH_LEN ? line.slice(0, MAX_MATCH_LEN) : line;
    const hasPct = raw.indexOf('%') >= 0;
    let text = hasPct || raw.indexOf('+') >= 0 ? decode(raw) : raw;
    if (hasPct && text !== raw) text = text + '\x01' + raw; // keep raw so %00-style rules still see it
    if (text.indexOf('  ') >= 0 || text.indexOf('\t') >= 0) text = text.replace(/[ \t]{2,}|\t/g, ' ');

    matcher.candidates(text, found);
    if (found.length === 0) return;

    let reqText = null;
    let ts = null;
    let ip = '';
    for (let k = 0; k < found.length; k++) {
      const rule = rules[found[k]];
      let target = text;
      if (rule.scope === 'request' && web !== null) {
        if (reqText === null) {
          const req = web.query ? web.uri + '?' + web.query : web.uri;
          reqText = decode(req) + '\x01' + req;
        }
        target = reqText;
      }
      if (rule.webOnly && web === null) continue;
      if (!rule.re.test(target)) continue;
      if (rule.skipIf && rule.skipIf.test(target)) continue;
      if (ts === null) {
        if (web !== null) {
          ts = web.ts;
          ip = web.ip;
        } else {
          ts = findTimestamp(line, ctx.year);
          ip = findIp(line);
        }
      }
      recordHit(rule, ctx, line, ts, ip, web !== null ? web.status : '', text);
    }
  }

  async function consume(stream, ctx, encoding) {
    const dec = new StringDecoder(encoding);
    let left = '';
    for await (const chunk of stream) {
      const s = left + dec.write(chunk);
      let start = 0;
      let idx;
      while ((idx = s.indexOf('\n', start)) !== -1) {
        processLine(s.slice(start, idx), ctx);
        start = idx + 1;
      }
      left = s.slice(start);
      if (left.length > 4 * MAX_MATCH_LEN * 16) {
        processLine(left, ctx);
        left = '';
      }
    }
    left += dec.end();
    if (left.length) processLine(left, ctx);
  }

  const newCtx = (rel, file) => ({ rel, lineNo: 0, format: undefined, fields: null, web: false, xml: false, year: file.mtime.getFullYear() });

  // Reads every file inside a .zip straight from the archive (nothing is extracted to disk).
  async function scanZip(file, rel) {
    const fd = fs.openSync(file.path, 'r');
    try {
      const tailLen = Math.min(file.size, 65536 + 22 + 76);
      const tail = Buffer.alloc(tailLen);
      fs.readSync(fd, tail, 0, tailLen, file.size - tailLen);
      const eocd = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
      if (eocd < 0) throw new Error('zip end record not found (file may be incomplete)');
      let count = tail.readUInt16LE(eocd + 10);
      let cdSize = tail.readUInt32LE(eocd + 12);
      let cdOff = tail.readUInt32LE(eocd + 16);
      if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
        const loc = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x07]));
        if (loc < 0) throw new Error('zip64 locator not found');
        const rec = Buffer.alloc(56);
        fs.readSync(fd, rec, 0, 56, Number(tail.readBigUInt64LE(loc + 8)));
        count = Number(rec.readBigUInt64LE(32));
        cdSize = Number(rec.readBigUInt64LE(40));
        cdOff = Number(rec.readBigUInt64LE(48));
      }
      const cd = Buffer.alloc(cdSize);
      fs.readSync(fd, cd, 0, cdSize, cdOff);
      let p = 0;
      for (let n = 0; n < count && p + 46 <= cd.length; n++) {
        if (cd.readUInt32LE(p) !== 0x02014b50) break;
        const flags = cd.readUInt16LE(p + 8);
        const method = cd.readUInt16LE(p + 10);
        let csize = cd.readUInt32LE(p + 20);
        let usize = cd.readUInt32LE(p + 24);
        const nlen = cd.readUInt16LE(p + 28);
        const elen = cd.readUInt16LE(p + 30);
        const clen = cd.readUInt16LE(p + 32);
        let off = cd.readUInt32LE(p + 42);
        const name = cd.toString('utf8', p + 46, p + 46 + nlen);
        for (let q = p + 46 + nlen, end = q + elen; q + 4 <= end; ) {
          const id = cd.readUInt16LE(q);
          const sz = cd.readUInt16LE(q + 2);
          if (id === 1) {
            let r = q + 4;
            if (usize === 0xffffffff) { usize = Number(cd.readBigUInt64LE(r)); r += 8; }
            if (csize === 0xffffffff) { csize = Number(cd.readBigUInt64LE(r)); r += 8; }
            if (off === 0xffffffff) off = Number(cd.readBigUInt64LE(r));
          }
          q += 4 + sz;
        }
        p += 46 + nlen + elen + clen;
        if (name.endsWith('/') || usize === 0 || csize === 0) continue;
        const entryRel = rel + '!' + name;
        if (flags & 1) { stats.skipped.push({ file: entryRel, reason: 'password-protected zip entry' }); continue; }
        if (method !== 0 && method !== 8) { stats.skipped.push({ file: entryRel, reason: 'unsupported zip compression' }); continue; }
        const lh = Buffer.alloc(30);
        fs.readSync(fd, lh, 0, 30, off);
        const start = off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
        let stream = fs.createReadStream(file.path, { start, end: start + csize - 1, highWaterMark: 1 << 20 });
        if (method === 8) stream = stream.pipe(zlib.createInflateRaw());
        try {
          await consume(stream, newCtx(entryRel, file), 'utf8');
        } catch (e) {
          stats.errors.push({ file: entryRel, error: e.message });
        }
        stats.zipEntries = (stats.zipEntries || 0) + 1;
        stats.bytes += csize;
        zipBytes += csize;
        if (options.onProgress) options.onProgress();
      }
    } finally {
      fs.closeSync(fd);
    }
  }
  let zipBytes = 0;

  async function scanFile(file, rel) {
    const ctx = newCtx(rel || file.path, file);
    zipBytes = 0;
    let info;
    try {
      info = sniff(file.path);
    } catch (e) {
      stats.errors.push({ file: ctx.rel, error: e.message });
      return;
    }
    try {
      if (info.kind === 'binary') {
        stats.skipped.push({ file: ctx.rel, reason: 'binary file' });
      } else if (info.kind === 'zip') {
        await scanZip(file, ctx.rel);
      } else if (info.kind === 'evtx') {
        if (process.platform !== 'win32') {
          stats.skipped.push({ file: ctx.rel, reason: '.evtx needs Windows (wevtutil) to convert' });
        } else {
          ctx.xml = true;
          ctx.format = 'generic';
          const child = spawn('wevtutil', ['qe', file.path, '/lf:true', '/f:xml'], { stdio: ['ignore', 'pipe', 'pipe'] });
          let err = '';
          child.stderr.on('data', (d) => (err += d));
          const exit = new Promise((resolve) => child.on('close', resolve));
          await consume(child.stdout, ctx, 'utf8');
          const exitCode = await exit;
          if (exitCode !== 0) stats.errors.push({ file: ctx.rel, error: `wevtutil exit ${exitCode}: ${err.trim().slice(0, 200)}` });
        }
      } else {
        let stream = fs.createReadStream(file.path, { highWaterMark: 1 << 20 });
        if (info.kind === 'gzip') stream = stream.pipe(zlib.createGunzip());
        await consume(stream, ctx, info.encoding);
      }
    } catch (e) {
      stats.errors.push({ file: ctx.rel, error: e.message });
    }
    stats.files++;
    stats.bytes += file.size - zipBytes; // zip entries were already counted one by one
  }

  function finish() {
    flushHits();
    if (hitFd !== null) fs.closeSync(hitFd);
    hitFd = null;

    const byId = new Map(rules.map((r) => [r.id, r]));
    const findings = [];
    const topFiles = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([file, count]) => ({ file, count }));

    for (const g of groups.values()) {
      const r = byId.get(g.ruleId);
      findings.push({
        ruleId: r.id, category: r.category, severity: r.severity, description: r.description,
        ip: g.ip, count: g.count, ok: g.ok, statuses: g.statuses, first: g.first, last: g.last,
        files: topFiles(g.files), samples: g.samples,
      });
    }
    for (const a of aggregates.values()) {
      const def = byId.get(a.id) || builtinAggregates[a.id];
      if (!def || a.count < def.threshold) continue;
      stats.hits += a.count;
      bump(ruleCounts, a.id, a.count);
      findings.push({
        ruleId: a.id, category: def.category, severity: def.severity, description: def.description,
        ip: a.ip, count: a.count, ok: 0, statuses: {}, first: a.first, last: a.last,
        files: topFiles(a.files), samples: a.samples, aggregate: true,
      });
    }

    findings.sort(
      (x, y) =>
        SEVERITY_INDEX[x.severity] - SEVERITY_INDEX[y.severity] ||
        (y.ok > 0) - (x.ok > 0) ||
        y.count - x.count,
    );
    findings.forEach((f, i) => (f.id = i + 1));

    const describe = (id) => byId.get(id) || { id, ...builtinAggregates[id] };
    return {
      stats,
      findings,
      timeline: [...timeline.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([day, c]) => ({ day, counts: c })),
      ruleCounts: [...ruleCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ id, count, category: describe(id).category, severity: describe(id).severity, description: describe(id).description })),
      iocHosts: [...iocHosts.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count })),
      iocHashes: [...iocHashes.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count })),
    };
  }

  return { scanFile, finish, stats, processLine };
}

// Per-IP roll-up of the findings: who triggered what.
export function summariseIps(findings) {
  const ips = new Map();
  for (const f of findings) {
    if (!f.ip) continue;
    let s = ips.get(f.ip);
    if (!s) ips.set(f.ip, (s = { ip: f.ip, hits: 0, ok: 0, rules: new Set(), worst: 3, first: f.first, last: f.last }));
    s.hits += f.count;
    s.ok += f.ok;
    s.rules.add(f.ruleId);
    s.worst = Math.min(s.worst, SEVERITY_INDEX[f.severity]);
    if (f.first && (!s.first || f.first < s.first)) s.first = f.first;
    if (f.last && (!s.last || f.last > s.last)) s.last = f.last;
  }
  const names = ['critical', 'high', 'medium', 'low'];
  return [...ips.values()]
    .map((s) => ({ ...s, rules: [...s.rules], worst: names[s.worst] }))
    .sort((a, b) => names.indexOf(a.worst) - names.indexOf(b.worst) || b.rules.length - a.rules.length || b.hits - a.hits);
}

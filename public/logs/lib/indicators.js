// Pulls comparable indicators out of free text (a written report) and out of a scan's findings.
import fs from './shims/fs.js';
import path from './shims/path.js';
import readline from './shims/stubs.js';
import { KIND, RULE_KIND, RULE_ATTACK, ATTACK } from './attack.js';

export const TYPES = ['ip', 'domain', 'path', 'email', 'hash', 'cve', 'mitre', 'attack', 'date'];

const TLDS = new Set(('com net org edu gov mil int info biz name pro io co ai app dev xyz top site online live fun club shop store tech cloud ' +
  'link click space website host press news blog digital network systems services solutions agency email ' +
  'me tv cc ws ru cn de uk fr nl it es pl br in jp kr au ca us my sg id th vn ph hk tw ir tr ua kz by ro cz sk hu at ch be se no dk fi ' +
  'pt gr il sa ae eg za ng ke ar mx cl pe ve su to la ly gg im je is lt lv ee bg rs hr si ba md mk al ge am az uz pk bd lk np mm kh ' +
  'nz ie lu mt cy li mc sm va ad gl fo tk ml ga cf gq pw ms nu cx ki so sh ps rs py zip mov').split(' '));
// Real TLDs that are also common file extensions: only count them with 3+ labels (a.b.md), never "readme.md".
const AMBIGUOUS = new Set(['md', 'py', 'sh', 'pl', 'rs', 'ps', 'zip', 'mov', 'so', 'ai', 'cc', 'to', 'me', 'im', 'ws', 'la', 'ms', 'ml', 'su', 'mk', 'am', 'is', 'in', 'it', 'at', 'by', 'no']);
const REFERENCE = /(^|\.)(mitre\.org|nist\.gov|virustotal\.com|abuseipdb\.com|owasp\.org|cisa\.gov|first\.org|w3\.org|openxmlformats\.org|schemas\.microsoft\.com|purl\.org|example\.(com|org|net))$/;

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const p2 = (n) => String(n).padStart(2, '0');
function mkDate(y, m, d) {
  y = Number(y); m = Number(m); d = Number(d);
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${p2(m)}-${p2(d)}`;
}

export function refang(text) {
  return text.replace(/\[\.\]|\(\.\)|\{\.\}|\[dot\]/gi, '.').replace(/\bhxxp(s?):\/\//gi, 'http$1://').replace(/\[:\]/g, ':').replace(/\[@\]/g, '@');
}

export function decodeUrl(s) {
  let d = s.replace(/\+/g, ' ');
  for (let i = 0; i < 2 && /%[0-9a-f]{2}/i.test(d); i++) d = d.replace(/%([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)));
  return d;
}

export function normPath(p) {
  let s = decodeUrl(p.split(/[?#]/)[0]).toLowerCase().replace(/\/{2,}/g, '/');
  if (s.length > 1) s = s.replace(/\/+$/, '');
  return s.slice(0, 300);
}

export function validIp(ip) {
  const parts = ip.split('.').map(Number);
  return parts.length === 4 && parts.every((n) => n >= 0 && n <= 255) && !ip.split('.').some((x) => x.length > 1 && x[0] === '0');
}
export function isPrivateIp(ip) {
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224;
}

export function validDomain(host) {
  const h = host.toLowerCase().replace(/\.$/, '');
  const labels = h.split('.');
  if (labels.length < 2 || h.length > 253) return null;
  const tld = labels[labels.length - 1];
  if (!TLDS.has(tld)) return null;
  if (AMBIGUOUS.has(tld) && labels.length < 3) return null;
  if (labels.some((l) => !l || l.length > 63 || !/^[a-z0-9-]+$/.test(l) || l.startsWith('-') || l.endsWith('-'))) return null;
  if (/^\d+$/.test(labels[labels.length - 2])) return null; // 1.2.3.com style noise
  if (REFERENCE.test(h)) return null;
  return h;
}

// A collector that keeps a count and up to two short context snippets per indicator.
export function collector() {
  const sets = Object.fromEntries(TYPES.map((t) => [t, new Map()]));
  return {
    sets,
    add(type, value, ctx, extra) {
      if (!value) return;
      let e = sets[type].get(value);
      if (!e) sets[type].set(value, (e = { n: 0, snippets: [] }));
      e.n++;
      if (ctx && e.snippets.length < 2 && !e.snippets.includes(ctx)) e.snippets.push(ctx);
      if (extra) Object.assign(e, extra);
    },
  };
}

const RX = {
  url: /\b(?:https?|ftp|ldaps?|rmi):\/\/([a-z0-9][a-z0-9.-]*|\[[0-9a-f:]+\])(?::\d+)?(\/[^\s"'<>()\]]*)?/gi,
  email: /\b[a-z0-9._%+-]{1,64}@([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/gi,
  ip: /(?<![\d.])((?:\d{1,3}\.){3}\d{1,3})(?!\.?\d)/g,
  domain: /\b((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})\b(?![(\w-])/gi,
  path: /(?:^|[\s"'(=`,;])(\/[a-z0-9._~%!$&+,;=:@\/-]*[a-z][a-z0-9._~%!$&+,;=:@\/-]*)/gi,
  hash: /\b(?:[a-f0-9]{64}|[a-f0-9]{40}|[a-f0-9]{32})\b/gi,
  cve: /\bCVE-\d{4}-\d{4,7}\b/gi,
  mitre: /\b(TA\d{4}|T\d{4}(?:\.\d{3})?)\b/g,
  dateIso: /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g,
  dateDmy: /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g,
  dateDMonY: /\b(\d{1,2})(?:st|nd|rd|th)?[\s/-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s/,-]+(\d{4})\b/gi,
  dateMonDY: /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi,
};

function snippet(text, i, len) {
  const a = Math.max(0, i - 80);
  const b = Math.min(text.length, i + len + 80);
  return (a > 0 ? '…' : '') + text.slice(a, b).replace(/\s+/g, ' ').trim() + (b < text.length ? '…' : '');
}

// Free text (an investigator's report) -> indicators with context.
export function fromText(raw) {
  const text = refang(raw);
  const c = collector();
  const taken = []; // character ranges already used by URLs/emails, so their parts are not counted twice
  const used = (i) => taken.some(([a, b]) => i >= a && i < b);

  for (const m of text.matchAll(RX.url)) {
    taken.push([m.index, m.index + m[0].length]);
    const host = m[1].toLowerCase();
    const ctx = snippet(text, m.index, m[0].length);
    if (REFERENCE.test(host)) continue; // links to MITRE, VirusTotal and the like are citations, not evidence
    if (validIp(host)) c.add('ip', host, ctx);
    else { const d = validDomain(host); if (d) c.add('domain', d, ctx); }
    const pth = (m[2] || '').replace(/[.,;:!?]+$/, '');
    if (pth.length > 1) c.add('path', normPath(pth), ctx);
  }
  for (const m of text.matchAll(RX.email)) {
    if (used(m.index)) continue;
    taken.push([m.index, m.index + m[0].length]);
    c.add('email', m[0].toLowerCase(), snippet(text, m.index, m[0].length));
  }
  for (const m of text.matchAll(RX.ip)) {
    if (used(m.index) || !validIp(m[1])) continue;
    c.add('ip', m[1], snippet(text, m.index, m[0].length));
  }
  for (const m of text.matchAll(RX.domain)) {
    if (used(m.index) || /^\d+(\.\d+)+$/.test(m[1])) continue;
    const d = validDomain(m[1]);
    if (d) c.add('domain', d, snippet(text, m.index, m[0].length));
  }
  for (const m of text.matchAll(RX.path)) {
    const i = m.index + m[0].indexOf('/');
    if (used(i)) continue;
    const pth = m[1].replace(/[.,;:)]+$/, '');
    if (pth.length < 3 || /^\/\d+(\/\d+)*$/.test(pth) || /^\/(?:or|and|s)$/i.test(pth)) continue;
    c.add('path', normPath(pth), snippet(text, i, pth.length));
  }
  for (const m of text.matchAll(RX.hash)) if (/[a-f]/i.test(m[0]) && /\d/.test(m[0])) c.add('hash', m[0].toLowerCase(), snippet(text, m.index, m[0].length));
  for (const m of text.matchAll(RX.cve)) c.add('cve', m[0].toUpperCase(), snippet(text, m.index, m[0].length));
  for (const m of text.matchAll(RX.mitre)) c.add('mitre', m[1], snippet(text, m.index, m[0].length));
  for (const [name, re] of Object.entries(KIND)) {
    const g = new RegExp(re.source, 'gi');
    for (const m of text.matchAll(g)) c.add('attack', name, snippet(text, m.index, m[0].length));
  }
  const dates = [];
  for (const m of text.matchAll(RX.dateIso)) dates.push([m.index, m[0].length, mkDate(m[1], m[2], m[3])]);
  for (const m of text.matchAll(RX.dateDmy)) {
    const a = Number(m[1]), b = Number(m[2]);
    // Day first (as written in Malaysia), unless that is impossible.
    dates.push([m.index, m[0].length, a <= 12 && b > 12 ? mkDate(m[3], a, b) : mkDate(m[3], b, a)]);
  }
  for (const m of text.matchAll(RX.dateDMonY)) dates.push([m.index, m[0].length, mkDate(m[3], MON[m[2].toLowerCase().slice(0, 3)], m[1])]);
  for (const m of text.matchAll(RX.dateMonDY)) dates.push([m.index, m[0].length, mkDate(m[3], MON[m[1].toLowerCase().slice(0, 3)], m[2])]);
  for (const [i, len, d] of dates) if (d) c.add('date', d, snippet(text, i, len));
  return finish(c);
}

function finish(c) {
  const out = {};
  for (const t of TYPES) out[t] = [...c.sets[t].entries()].map(([v, e]) => ({ v, ...e }));
  return out;
}

function uriOf(text) {
  let m = /"(?:[A-Z]+) (\S+) HTTP/.exec(text);
  if (m) return m[1];
  m = / (?:GET|POST|PUT|HEAD|DELETE|OPTIONS|PATCH|PROPFIND) (\/\S*) (\S+)/.exec(text);
  if (m) return m[1] + (m[2] !== '-' ? '?' + m[2] : '');
  m = /request: "(?:[A-Z]+) ([^"]+)"/.exec(text); // PHP-FPM slow log
  if (m) return m[1];
  m = /The route (\S+) could not be found/.exec(text); // Laravel 404 log
  if (m) return '/' + m[1].replace(/^\//, '');
  return '';
}

const SEV = ['critical', 'high', 'medium', 'low'];

// Adds what one log line (a sample or a hit) tells us: request path, hosts in payloads, hashes, CVEs.
function addFromLine(c, text, tag) {
  const uri = uriOf(text);
  if (uri) {
    const p = normPath(uri);
    if (p.length > 1) c.add('path', p, null, undefined);
    const d = decodeUrl(uri);
    for (const m of d.matchAll(RX.url)) {
      const host = m[1].toLowerCase();
      if (validIp(host)) c.add('ip', host, null, { role: 'in payload' });
      else { const dom = validDomain(host); if (dom) c.add('domain', dom, null, { role: 'in payload', rule: tag }); }
    }
  }
  for (const m of text.matchAll(RX.cve)) c.add('cve', m[0].toUpperCase());
  for (const m of text.matchAll(RX.email)) if (!/@\d/.test(m[0])) c.add('email', m[0].toLowerCase());
}

// A scan report -> the same indicator shape, with the scan's own numbers attached.
export async function fromReport(dir) {
  const cacheFile = path.join(dir, 'indicators.json');
  const findingsFile = path.join(dir, 'findings.jsonl');
  const hitsFile = path.join(dir, 'all-hits.jsonl');
  const newest = Math.max(...[findingsFile, hitsFile].filter((f) => fs.existsSync(f)).map((f) => fs.statSync(f).mtimeMs));
  if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).mtimeMs > newest) {
    try { return JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { /* rebuild */ }
  }

  const c = collector();
  const ips = new Map();
  const kinds = new Map();
  const mitre = new Map();
  const lines = fs.readFileSync(findingsFile, 'utf8').split('\n');
  for (const line of lines) {
    if (!line) continue;
    const f = JSON.parse(line);
    if (f.ip && validIp(f.ip)) {
      let s = ips.get(f.ip);
      if (!s) ips.set(f.ip, (s = { hits: 0, ok: 0, rules: new Set(), worst: 3, first: '', last: '' }));
      s.hits += f.count; s.ok += f.ok; s.rules.add(f.ruleId); s.worst = Math.min(s.worst, SEV.indexOf(f.severity));
      if (f.first && (!s.first || f.first < s.first)) s.first = f.first;
      if (f.last && f.last > s.last) s.last = f.last;
    }
    const k = RULE_KIND[f.ruleId];
    if (k) { const s = kinds.get(k) || { hits: 0, ips: new Set(), rules: new Set() }; s.hits += f.count; if (f.ip) s.ips.add(f.ip); s.rules.add(f.ruleId); kinds.set(k, s); }
    const t = RULE_ATTACK[f.ruleId];
    if (t) { const s = mitre.get(t) || { hits: 0, rules: new Set() }; s.hits += f.count; s.rules.add(f.ruleId); mitre.set(t, s); }
    for (const smp of f.samples || []) addFromLine(c, smp.text, f.ruleId);
  }
  if (fs.existsSync(hitsFile)) {
    const rl = readline.createInterface({ input: fs.createReadStream(hitsFile), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      try { const h = JSON.parse(line); addFromLine(c, h.text, h.rule); } catch { /* skip a damaged line */ }
    }
  }

  for (const [ip, s] of ips) c.add('ip', ip, null, { role: 'attacker', hits: s.hits, ok: s.ok, rules: [...s.rules], worst: SEV[s.worst], first: s.first, last: s.last });
  for (const [k, s] of kinds) c.add('attack', k, null, { hits: s.hits, ips: s.ips.size, rules: [...s.rules] });
  for (const [t, s] of mitre) c.add('mitre', t, null, { hits: s.hits, rules: [...s.rules], name: ATTACK[t][0] });
  let summary = {};
  try { summary = JSON.parse(fs.readFileSync(path.join(dir, 'summary.json'), 'utf8')); } catch { /* old report */ }
  for (const d of summary.timeline || []) c.add('date', d.day, null, { counts: d.counts });
  for (const h of summary.iocHashes || []) c.add('hash', h.value, null, { hits: h.count });

  const out = finish(c);
  // Paths: keep the most frequent, a scan can have tens of thousands.
  out.path = out.path.sort((a, b) => b.n - a.n).slice(0, 20000);
  try { fs.writeFileSync(cacheFile, JSON.stringify(out)); } catch { /* disk full: work without the cache */ }
  return out;
}

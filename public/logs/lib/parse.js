// Line-level helpers: URL decoding, timestamp / IP extraction, web log field parsing.

const PCT = /%([0-9a-fA-F]{2})/g;
const PCT_TEST = /%[0-9a-fA-F]{2}/;
const fromHex = (m, h) => String.fromCharCode(parseInt(h, 16));

// Decodes '+' and %XX (twice, to catch double encoding). Never throws on bad input.
export function decode(s) {
  let d = s.indexOf('+') >= 0 ? s.replace(/\+/g, ' ') : s;
  if (d.indexOf('%') >= 0) {
    d = d.replace(PCT, fromHex);
    if (PCT_TEST.test(d)) d = d.replace(PCT, fromHex);
  }
  return d;
}

const XML_ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
export function unescapeXml(s) {
  if (s.indexOf('&') < 0) return s;
  return s
    .replace(/&(?:amp|lt|gt|quot|apos);/g, (m) => XML_ENT[m])
    .replace(/&#x([0-9a-fA-F]{1,4});/g, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d{1,5});/g, (m, n) => String.fromCharCode(Number(n)));
}

const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const TS_ISO = /(\d{4})[-/](\d{2})[-/](\d{2})[T ](\d{2}:\d{2}:\d{2})/;
const TS_CLF = /\[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}:\d{2}:\d{2})/;
const TS_PHP = /\[(\d{2})-(\w{3})-(\d{4}) (\d{2}:\d{2}:\d{2})/; // PHP-FPM: [30-Mar-2026 17:52:50]
const TS_SYSLOG =/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})/;

// Returns 'YYYY-MM-DD HH:MM:SS' as written in the log (no timezone conversion), or ''.
export function findTimestamp(line, fallbackYear) {
  let m = TS_ISO.exec(line);
  if (m) return `${m[1]}-${m[2]}-${m[3]} ${m[4]}`;
  m = TS_CLF.exec(line);
  if (m) return `${m[3]}-${MONTHS[m[2]] || '01'}-${m[1]} ${m[4]}`;
  m = TS_PHP.exec(line);
  if (m && MONTHS[m[2]]) return `${m[3]}-${MONTHS[m[2]]}-${m[1]} ${m[4]}`;
  m = TS_SYSLOG.exec(line);
  if (m) return `${fallbackYear}-${MONTHS[m[1]]}-${m[2].padStart(2, '0')} ${m[3]}`;
  return '';
}

const IP_LABELLED = /(?:\bfrom|rhost=|client:?|src(?:ip)?=|ipaddress['"]?>|source network address:)\s*((?:\d{1,3}\.){3}\d{1,3})\b/i;
const IP_ANY = /\b((?:\d{1,3}\.){3}\d{1,3})\b/;

export function findIp(line) {
  const m = IP_LABELLED.exec(line) || IP_ANY.exec(line);
  return m ? m[1] : '';
}

export function isPublicIp(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return false;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 169 && b === 254) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  return true;
}

// IIS / W3C extended format: "#Fields: date time c-ip ..." tells us the column order.
export function parseFieldsHeader(line) {
  const names = line.slice('#Fields:'.length).trim().split(/\s+/);
  const idx = (n) => names.indexOf(n);
  return {
    count: names.length,
    date: idx('date'),
    time: idx('time'),
    ip: idx('c-ip'),
    method: idx('cs-method'),
    uri: idx('cs-uri-stem'),
    query: idx('cs-uri-query'),
    status: idx('sc-status'),
  };
}

export function parseW3c(line, f) {
  const p = line.split(' ');
  if (p.length < f.count - 1) return null;
  return {
    ts: f.date >= 0 && f.time >= 0 ? `${p[f.date]} ${p[f.time]}` : f.time >= 0 ? p[f.time] : '',
    ip: f.ip >= 0 ? p[f.ip] : '',
    method: f.method >= 0 ? p[f.method] : '',
    uri: f.uri >= 0 ? p[f.uri] : '',
    query: f.query >= 0 && p[f.query] !== '-' ? p[f.query] : '',
    status: f.status >= 0 ? p[f.status] : '',
  };
}

// Apache / nginx "combined" access log.
const COMBINED = /^(\S+) \S+ \S+ \[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}:\d{2}:\d{2})[^\]]*\] "([^"]*)" (\d{3})/;
export const looksCombined = (line) => COMBINED.test(line);

export function parseCombined(line) {
  const m = COMBINED.exec(line);
  if (!m) return null;
  const req = m[6];
  const sp1 = req.indexOf(' ');
  const sp2 = req.lastIndexOf(' ');
  const hasParts = sp1 > 0 && sp2 > sp1;
  return {
    ts: `${m[4]}-${MONTHS[m[3]] || '01'}-${m[2]} ${m[5]}`,
    ip: m[1],
    method: hasParts ? req.slice(0, sp1) : '',
    uri: hasParts ? req.slice(sp1 + 1, sp2) : req,
    query: '',
    status: m[7],
  };
}

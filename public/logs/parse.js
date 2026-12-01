// Field parsers for web log lines, shared by the browser pages (<script src="/parse.js">)
// and by the server/tests (src/weblines.js). Dependency-free, no side effects.
// One entry point, parseWebLine(text), returns the fields the link map can show as entities.
(function (root) {
  'use strict';

  const METHODS = new Set(['GET', 'POST', 'PUT', 'HEAD', 'DELETE', 'OPTIONS', 'PATCH', 'TRACE', 'CONNECT', 'PROPFIND', 'PROPPATCH', 'MKCOL', 'COPY', 'MOVE', 'LOCK', 'UNLOCK', 'SEARCH', 'REPORT']);

  // Same decoding the scanner uses: '+' and %XX twice, never throws.
  function decode(s) {
    let d = String(s || '');
    if (d.indexOf('+') >= 0) d = d.replace(/\+/g, ' ');
    try { d = decodeURIComponent(d); } catch { d = d.replace(/%([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))); }
    return d;
  }
  const unquote = (s) => (s == null ? '' : String(s).replace(/^"|"$/g, ''));
  // '-' is the log's "no value" marker in both IIS and nginx.
  const clean = (s) => { const v = unquote(String(s || '').trim()); return v === '' || v === '-' ? '' : v; };

  function splitRequest(req) {
    const m = /^([A-Z]+)\s+([^\s]+)\s*(?:HTTP\/[\d.]+)?$/.exec(req.trim());
    if (m && METHODS.has(m[1])) return { method: m[1], target: m[2] };
    const sp = req.trim().indexOf(' ');
    if (sp > 0) return { method: req.slice(0, sp).trim(), target: req.slice(sp + 1).trim() };
    return { method: '', target: req.trim() };
  }

  function splitTarget(target) {
    const i = target.indexOf('?');
    const uri = i >= 0 ? target.slice(0, i) : target;
    return { uri, query: i >= 0 ? target.slice(i + 1) : '' };
  }

  // IIS / W3C extended. Two shapes: with a "#Fields:" header (column order known) and without one
  // (the app passes raw sample lines), where we anchor on the HTTP method token and read the columns
  // that always follow it in the default W3C order:
  //   ... <s-ip> METHOD <uri-stem> <uri-query> <s-port> <cs-username> <c-ip> <ua> <referer> <status> ...
  function parseW3c(line, header) {
    const p = line.split(' ');
    if (header) {
      if (p.length < header.length - 1) return null;
      const at = (name) => { const i = header.indexOf(name); return i >= 0 ? p[i] : undefined; };
      const method = clean(at('cs-method'));
      if (!METHODS.has(method)) return null;
      return fieldsOf('iis', {
        ts: clean(at('date')) && clean(at('time')) ? at('date') + ' ' + at('time') : '',
        serverIp: clean(at('s-ip')), method, uri: clean(at('cs-uri-stem')), query: clean(at('cs-uri-query')),
        port: clean(at('s-port')), username: clean(at('cs-username')), ip: clean(at('c-ip')),
        userAgent: decode(clean(at('cs(User-Agent)'))), referer: clean(at('cs(Referer)')),
        status: clean(at('sc-status')), host: clean(at('cs-host')),
      });
    }
    // No header: the method is the first recognised HTTP verb, and it sits after date/time/s-ip/s-sitename.
    if (p.length < 8) return null;
    const mi = p.findIndex((t) => METHODS.has(t));
    if (mi < 1) return null;
    const after = p.slice(mi + 1);
    return fieldsOf('iis', {
      ts: p[0] + ' ' + p[1],
      serverIp: mi >= 3 ? clean(p[mi - 1]) : '',
      method: p[mi],
      uri: clean(after[0]),
      query: clean(after[1]),
      port: clean(after[2]),
      username: clean(after[3]),
      ip: clean(after[4]),
      userAgent: decode(clean(after[5])),
      referer: clean(after[6]),
      status: clean(after[7]),
      host: '',
    });
  }
  function fieldsOf(family, f) {
    // Drop empty strings so callers can test with `if (f.port)`; keep the shape stable.
    const out = { family };
    for (const k in f) out[k] = f[k] == null ? '' : f[k];
    return out;
  }

  // nginx / Apache combined: '192.0.2.10 - - [08/Nov/2026:19:48:16 +0800] "GET /index.php HTTP/1.1" 404 1245 "-" "ua"'
  const COMBINED = /^(\S+) \S+ (\S+) \[([^\]]+)\] "([^"]*)" (\d{3}) (\S+)(?: "([^"]*)" "([^"]*)")?/;
  function parseCombined(line) {
    const m = COMBINED.exec(line);
    if (!m) return null;
    const { method, target } = splitRequest(m[4]);
    const { uri, query } = splitTarget(target);
    return fieldsOf('nginx', {
      ts: '',
      serverIp: '',
      method,
      uri: decode(uri),
      query,
      port: '',
      username: clean(m[2]),
      ip: m[1],
      userAgent: decode(unquote(m[8] || '')),
      referer: clean(m[7] || ''),
      status: m[5],
      host: '',
    });
  }

  // nginx error log: '... client: 1.2.3.4, server: _, request: "POST /x HTTP/1.1", host: "app.example.com"'
  function parseError(line) {
    if (!/client:|request:|host:|server name/.test(line)) return null;
    const grab = (re) => { const m = re.exec(line); return m ? m[1] : ''; };
    const req = grab(/request:\s*"([^"]*)"/);
    const { method, target } = splitRequest(req || '');
    const { uri, query } = splitTarget(target);
    return fieldsOf('error', {
      ts: '',
      serverIp: '',
      method,
      uri: decode(uri),
      query,
      port: '',
      username: '',
      ip: clean(grab(/client:\s*([\d.:a-fA-F]+)/)),
      userAgent: decode(unquote(grab(/(?:user agent|agent):\s*"([^"]*)"/i))),
      referer: clean(grab(/referrer:\s*"([^"]*)"/i)),
      status: '',
      host: clean(grab(/host:\s*"([^"]*)"/)) || clean(grab(/server name\s*"([^"]*)"/)),
    });
  }

  // One entry point: the most specific format first, so a combined line is not misread as IIS.
  function parseWebLine(text, headerFields) {
    const line = String(text || '').trim();
    if (!line) return null;
    const combined = parseCombined(line);
    if (combined) return combined;
    const err = parseError(line);
    if (err && (err.uri || err.ip || err.host)) return err;
    // IIS / W3C: needs a real date-time prefix (with or without a supplied header).
    if (headerFields || /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\b/.test(line)) {
      const w3c = parseW3c(line, headerFields);
      if (w3c && w3c.uri && METHODS.has(w3c.method)) return w3c;
    }
    return w3c2(line, headerFields);
  }
  // Last resort: an IIS line whose date prefix we did not recognise; still useful for method/URI.
  function w3c2(line, headerFields) {
    const w3c = parseW3c(line, headerFields);
    return w3c && METHODS.has(w3c.method) ? w3c : null;
  }

  // The last path segment, when it looks like a file the server served.
  function fileNameOf(uri) {
    const path = String(uri || '').split(/[?#]/)[0].replace(/\/+$/, '');
    const seg = path.slice(path.lastIndexOf('/') + 1);
    return /\.[a-z0-9]{2,6}$/i.test(seg) ? seg : '';
  }

  // Parameter names carried in a query string (empty values are still names worth showing).
  function paramNamesOf(query) {
    if (!query) return [];
    return query.split('&').map((kv) => {
      const i = kv.indexOf('=');
      const name = (i < 0 ? kv : kv.slice(0, i)).trim();
      try { return decode(name); } catch { return name; }
    }).filter((n) => /^[a-z0-9_[\]-]{1,40}$/i.test(n));
  }

  root.LC_PARSE = { parseWebLine, parseW3c, parseCombined, parseError, decode, fileNameOf, paramNamesOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
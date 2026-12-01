// Browser edition: stands in for serve.js. Loaded before each page's own scripts, it answers the pages'
// /api/* and /reports/* requests from this browser (IndexedDB + a background scan worker), so the same
// pages work with no server. Logs are read from the visitor's disk by the browser and never uploaded.
(() => {
  const realFetch = window.fetch.bind(window);
  const store = () => import('/store.js');
  const NEEDS_DESKTOP = ' needs the desktop app (Logs Checker running on your own computer)';
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const fail = (msg) => json({ error: msg }, 400);
  const TYPES = { html: 'text/html; charset=utf-8', json: 'application/json', jsonl: 'application/x-ndjson', csv: 'text/csv; charset=utf-8', txt: 'text/plain' };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* reports still open through fetch below */ });

  /* ── picked files: folder label -> [{ file, rel }] ── */
  const picked = new Map();
  window.LC_BROWSER = { picked };

  /* ── the scan job, shaped like serve.js's job ── */
  let job = null;
  let worker = null;
  const pad = (n) => String(n).padStart(2, '0');
  function startScan(body) {
    if (job && job.status === 'running') throw new Error('A scan is already running');
    const labels = (body.paths || []).filter((p) => picked.has(p));
    if (!labels.length) throw new Error('Choose a folder or files first (browsers forget chosen files when the page reloads)');
    const files = labels.flatMap((l) => picked.get(l));
    const d = new Date();
    const label = labels[0].replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'scan';
    const id = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${label}`;
    const totalBytes = files.reduce((a, f) => a + f.file.size, 0);
    job = { id, status: 'running', inputs: labels, offline: true, startedAt: Date.now(), endedAt: null, stage: 'scanning', files: 0, totalFiles: files.length, bytes: 0, totalBytes, lines: 0, hits: 0, rate: 0, message: 'Reading the files in this browser. Nothing is uploaded.', error: '' };
    const current = job;
    worker = new Worker('/scan-worker.js', { type: 'module' });
    worker.onmessage = ({ data: m }) => {
      if (current.status !== 'running') return;
      if (m.type === 'progress') Object.assign(current, { files: m.files, bytes: m.bytes, lines: m.lines, hits: m.hits, rate: m.rate });
      else if (m.type === 'stage') current.stage = m.stage;
      else if (m.type === 'done') { Object.assign(current, { status: 'done', endedAt: Date.now(), findings: m.meta.findings, sev: m.meta.sev, files: current.totalFiles, bytes: current.totalBytes }); worker.terminate(); }
      else if (m.type === 'failed') { Object.assign(current, { status: 'failed', endedAt: Date.now(), error: m.error }); worker.terminate(); }
    };
    worker.onerror = (e) => { if (current.status === 'running') Object.assign(current, { status: 'failed', endedAt: Date.now(), error: e.message || 'the scan worker stopped' }); };
    worker.postMessage({ id, inputs: labels, files, startedAt: job.startedAt });
    return job;
  }

  /* ── Compare: same indicator code as the desktop app, run here ── */
  async function compareSide(b) {
    const [ind, fsx] = await Promise.all([import('/lib/indicators.js'), import('/lib/shims/fs.js')]);
    if (b.report) {
      const files = await (await store()).getFiles(b.report);
      if (!files['findings.jsonl']) throw new Error('Report not found');
      const dir = 'reports/' + b.report;
      fsx.rmSync(dir);
      const { 'indicators.json': cached, ...rest } = files;
      fsx.put(dir, rest, 1);
      if (cached) fsx.put(dir, { 'indicators.json': cached }, 2);
      const indicators = await ind.fromReport(dir);
      if (!cached && fsx.existsSync(dir + '/indicators.json')) (await store()).putFile(b.report, 'indicators.json', fsx.readFileSync(dir + '/indicators.json', 'utf8')).catch(() => {});
      return { kind: 'Scan report', name: b.report, indicators };
    }
    if (typeof b.data !== 'string' || !b.name) throw new Error('Choose a file or a scan');
    const [{ extractText }, { Buffer }] = await Promise.all([import('/lib/extract.js'), import('/lib/shims/buffer.js')]);
    const { kind, text } = await extractText(String(b.name), Buffer.from(b.data, 'base64'));
    if (!text.trim()) throw new Error('No text could be read from that file. If it is a scanned PDF (pictures of pages), it needs OCR first');
    return { kind, name: b.name, chars: text.length, indicators: ind.fromText(text) };
  }

  const NO_KEYS = { ai_key: { set: false, hint: '' }, virustotal: { set: false, hint: '' }, abuseipdb: { set: false, hint: '' }, ai: { base: '', model: '', format: '', local: false, ready: false, keySet: false, keyHint: '', legacy: false } };
  const FP_TOOLS = {
    sherlock: { name: 'Sherlock', for: 'usernames', exe: 'sherlock', what: 'Checks about 400 websites for an account with each username.' },
    maigret: { name: 'Maigret', for: 'usernames', exe: 'maigret', what: 'Checks the 500 most popular of 3,000 sites, with fewer false hits than Sherlock.' },
    userscanner: { name: 'user-scanner', for: 'usernames', exe: 'user-scanner', what: 'Fast username check across social, developer and gaming sites.' },
    holehe: { name: 'holehe', for: 'emails', exe: 'holehe', what: 'Finds which sites an email address is registered on, without alerting the owner.' },
    web: { name: 'Web search', for: 'all', exe: '', what: 'Free web search for your name, emails, usernames and phone, to find pages that mention you.' },
  };
  const LAWS = { pdpa: 'Malaysia PDPA 2010', gdpr: 'EU / UK GDPR', ccpa: 'California CCPA / CPRA', general: 'General request' };

  const routes = {
    'GET /api/state': async () => ({ keys: NO_KEYS, job, reports: await (await store()).listReports() }),
    'POST /api/scan': (b) => startScan(b),
    'POST /api/cancel': () => { if (job && job.status === 'running') { worker.terminate(); Object.assign(job, { status: 'cancelled', endedAt: Date.now() }); } return {}; },
    'POST /api/delete': async (b) => { if (job && job.status === 'running' && job.id === b.id) throw new Error('That scan is still running'); await (await store()).deleteReport(b.id); return {}; },
    'POST /api/browse': () => { throw new Error('Use Choose folder or Choose files'); },
    'POST /api/keys': () => { throw new Error('API keys' + NEEDS_DESKTOP + '. The browser edition scans with rules only'); },
    'POST /api/ai/test': () => { throw new Error('AI review' + NEEDS_DESKTOP); },
    'POST /api/compare/side': compareSide,
    'GET /api/grep/state': () => null,
    'POST /api/grep': () => { throw new Error('Searching the logs again' + NEEDS_DESKTOP + ': the browser does not keep your log files after the scan'); },
    'POST /api/grep/cancel': () => ({}),
    'GET /api/footprint/state': () => ({ job: null, list: [], tools: FP_TOOLS, installed: Object.fromEntries(Object.keys(FP_TOOLS).map((k) => [k, false])), laws: LAWS,
      missingHint: 'Needs the desktop app: browsers cannot run these Python tools. Run Logs Checker on your computer (node serve.js) to use Footprint.' }),
    'POST /api/footprint/start': () => { throw new Error('Footprint runs Sherlock, Maigret, user-scanner and holehe, which are Python programs, so it' + NEEDS_DESKTOP); },
    'POST /api/footprint/draft': async (b) => (await import('/lib/removal.js')).draftRequest(b),
    'POST /api/footprint/contact': () => { throw new Error('Looking up a site\'s privacy contact' + NEEDS_DESKTOP + '. Check the site\'s privacy page for an email'); },
  };

  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin) return realFetch(input, init);
    if (url.pathname.startsWith('/reports/')) {
      const [, id, ...rest] = decodeURIComponent(url.pathname).split('/').slice(1);
      const text = await (await store()).getFile(id, rest.join('/'));
      if (text == null) return new Response('Not found', { status: 404 });
      return new Response(text, { headers: { 'content-type': TYPES[rest.join('/').split('.').pop()] || 'text/plain' } });
    }
    if (!url.pathname.startsWith('/api/')) return realFetch(input, init);
    const fn = routes[(init.method || 'GET').toUpperCase() + ' ' + url.pathname];
    if (!fn) return fail('That' + NEEDS_DESKTOP);
    let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch { /* not JSON */ }
    try { return json(await fn(body)); } catch (e) { return fail(e.message); }
  };

  /* ── page changes: pick files instead of typing paths; say what the browser edition can't do ── */
  function analyzerPage() {
    if (typeof state === 'undefined' || !document.getElementById('addForm')) return;
    state.paths = []; // chosen files do not survive a reload
    document.getElementById('addForm').hidden = true;
    document.getElementById('browser').hidden = true;
    const row = document.createElement('div');
    row.className = 'row';
    const mk = (label, dir) => {
      const input = Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true });
      if (dir) input.webkitdirectory = true;
      const btn = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
      btn.onclick = () => input.click();
      input.onchange = () => {
        const list = [...input.files].filter((f) => f.size > 0);
        if (!list.length) return;
        let name;
        if (dir) name = (list[0].webkitRelativePath || list[0].name).split('/')[0];
        else name = list.length === 1 ? list[0].name : list.length + ' files (' + list[0].name + ', …)';
        picked.set(name, list.map((f) => ({ file: f, rel: f.webkitRelativePath || f.name })));
        addPath(name);
        input.value = '';
      };
      row.append(btn, input);
    };
    mk('Choose folder', true);
    mk('Choose files', false);
    const note = Object.assign(document.createElement('span'), { className: 'muted small', textContent: 'Your browser reads the logs on this computer. Nothing is uploaded.' });
    row.append(note);
    document.getElementById('addForm').after(row);
    const orig = window.renderPaths;
    window.renderPaths = function () {
      orig();
      const empty = document.querySelector('#paths li.empty');
      if (empty) empty.textContent = 'Nothing chosen yet. Choose a folder of logs, or some log files (.log, .txt, .gz, .zip).';
      for (const li of document.querySelectorAll('#paths li')) {
        const name = li.querySelector('.mono')?.textContent;
        if (name && picked.has(name) && !li.querySelector('.cnt')) {
          const n = picked.get(name);
          const mb = n.reduce((a, f) => a + f.file.size, 0) / 1e6;
          li.querySelector('.mono').after(Object.assign(document.createElement('span'), { className: 'cnt muted small', textContent: n.length + ' files, ' + (mb < 1 ? mb.toFixed(2) : mb.toFixed(0)) + ' MB ' }));
        }
      }
    };
    renderPaths();
    const online = document.querySelector('input[name=mode][value=online]');
    if (online) online.closest('label').hidden = true;
    const keys =document.getElementById('keys');
    if (keys) {
      const sec = keys.closest('section');
      sec.querySelectorAll('#keys, #keys ~ *').forEach((e) => { e.hidden = true; });
      sec.append(Object.assign(document.createElement('p'), { className: 'muted', textContent: 'This browser edition scans with the rules only. AI review and IP, domain and hash reputation checks need the desktop app, which keeps the API keys on your own computer.' }));
    }
  }
  function footprintPage() {
    const main = document.querySelector('main');
    if (!main || !location.pathname.startsWith('/footprint')) return;
    const p = Object.assign(document.createElement('p'), { className: 'error', role: 'note' });
    p.style.margin = '0 0 16px';
    p.textContent = 'Footprint searches run free Python tools (Sherlock, Maigret, user-scanner, holehe) on your own computer, so they need the desktop app. This browser edition can still draft removal requests: use Removal help on a result in the desktop app, or the law texts in the README.';
    main.prepend(p);
  }
  const ready = () => { try { analyzerPage(); footprintPage(); } catch (e) { console.error(e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();

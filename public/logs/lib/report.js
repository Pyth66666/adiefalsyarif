// Writes the report files: report.html (self-contained), findings.csv, findings.jsonl, summary.json.

import fs from './shims/fs.js';
import path from './shims/path.js';

const MAX_HTML_FINDINGS = 5000;

function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection from log content
  return '"' + s.replace(/"/g, '""') + '"';
}

// Small summary used by the web app's list of scans.
export function buildMeta(data, findings) {
  const sev = { critical: 0, high: 0, medium: 0, low: 0 };
  let answered = 0;
  for (const f of findings) {
    sev[f.severity]++;
    if (f.ok > 0 && (f.severity === 'critical' || f.severity === 'high')) answered++;
  }
  return {
    generatedAt: data.generatedAt, durationSeconds: data.durationSeconds, inputs: data.inputs,
    files: data.stats.files, lines: data.stats.lines, bytes: data.stats.bytes, hits: data.stats.hits,
    findings: findings.length, sev, answered, ai: !!data.ai, intel: !!data.intel,
  };
}

export function writeReports(outDir, data) {
  fs.mkdirSync(outDir, { recursive: true });

  const jsonl = fs.openSync(path.join(outDir, 'findings.jsonl'), 'w');
  for (const f of data.findings) fs.writeSync(jsonl, JSON.stringify(f) + '\n');
  fs.closeSync(jsonl);

  const head = ['id', 'severity', 'category', 'rule', 'description', 'source_ip', 'count', 'ok_responses', 'statuses', 'first_seen', 'last_seen', 'ai_verdict', 'ai_confidence', 'ai_successful', 'ai_explanation', 'abuse_score', 'vt_malicious', 'top_file', 'sample_line_no', 'sample'];
  const csv = fs.openSync(path.join(outDir, 'findings.csv'), 'w');
  fs.writeSync(csv, '﻿' + head.join(',') + '\r\n');
  for (const f of data.findings) {
    const intel = (f.ip && data.intel?.ips?.[f.ip]) || {};
    const s = f.samples[0] || {};
    const row = [
      f.id, f.severity, f.category, f.ruleId, f.description, f.ip, f.count, f.ok,
      Object.entries(f.statuses).map(([k, v]) => `${k}:${v}`).join(' '), f.first, f.last,
      f.ai?.verdict, f.ai?.confidence, f.ai ? f.ai.successful : '', f.ai?.explanation,
      intel.abuse?.score, intel.vt?.malicious, f.files[0]?.file, s.line, s.text,
    ];
    fs.writeSync(csv, row.map(csvCell).join(',') + '\r\n');
  }
  fs.closeSync(csv);

  fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify(buildMeta(data, data.findings), null, 2));

  const summary = { ...data, findings: undefined, findingCount: data.findings.length };
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));

  const htmlData = { ...data, findings: data.findings.slice(0, MAX_HTML_FINDINGS), findingCount: data.findings.length };
  // '<' is escaped so log content can never close the script tag; line separators would break JSON-in-HTML.
  const lt = String.fromCharCode(92) + 'u003c';
  const json = JSON.stringify(htmlData)
    .replace(/</g, () => lt)
    .split(String.fromCharCode(0x2028)).join('')
    .split(String.fromCharCode(0x2029)).join('');
  fs.writeFileSync(path.join(outDir, 'report.html'), TEMPLATE.replace('__DATA__', () => json));
}

const TEMPLATE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Log forensics report</title>
<style>
:root{--bg:#f6f7f9;--panel:#fff;--text:#1b1f24;--muted:#5d6672;--line:#dfe3e8;--accent:#1f5fbf;
--critical:#b3261e;--high:#c2570c;--medium:#8a6d00;--low:#4a6076;--ok:#1a7f4b;--code:#f0f2f5}
@media (prefers-color-scheme:dark){:root{--bg:#14171b;--panel:#1c2026;--text:#e6e9ed;--muted:#9aa4b1;--line:#2c323a;--accent:#6ea8ff;
--critical:#ff7b72;--high:#ffa657;--medium:#e3c04b;--low:#8fb0cf;--ok:#56d38a;--code:#12151a}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1280px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:22px;margin:0 0 4px}
h2{font-size:16px;margin:32px 0 10px}
.muted{color:var(--muted)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:12px}
.card b{display:block;font-size:22px;font-variant-numeric:tabular-nums}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:14px;overflow-x:auto}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12px;color:var(--muted);font-weight:600;white-space:nowrap}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
.sev{font-weight:700;text-transform:uppercase;font-size:11px;letter-spacing:.04em;white-space:nowrap}
.sev.critical{color:var(--critical)}.sev.high{color:var(--high)}.sev.medium{color:var(--medium)}.sev.low{color:var(--low)}
.tag{display:inline-block;border:1px solid var(--line);border-radius:10px;padding:0 7px;font-size:11px;margin:1px 2px 1px 0;white-space:nowrap}
.tag.bad{color:var(--critical);border-color:var(--critical)}.tag.warn{color:var(--high);border-color:var(--high)}.tag.good{color:var(--ok);border-color:var(--ok)}
code,pre{font:12px/1.45 ui-monospace,Consolas,monospace}
pre{background:var(--code);border-radius:6px;padding:8px;margin:6px 0;white-space:pre-wrap;word-break:break-all}
.controls{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center}
select,input,button{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:6px 8px}
input[type=search]{flex:1;min-width:180px}
button{cursor:pointer}button:disabled{opacity:.4;cursor:default}
tr.row{cursor:pointer}tr.row:hover{background:var(--code)}
tr.detail td{background:var(--bg)}
.bars{display:flex;align-items:flex-end;gap:1px;height:140px;min-width:100%}
.bar{flex:1;min-width:2px;display:flex;flex-direction:column-reverse}
.bar i{display:block}
.legend span{margin-right:14px;white-space:nowrap}.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
.note{border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin:8px 0;background:var(--panel)}
html{scrollbar-color:var(--line) transparent}
::selection{background:var(--accent);color:var(--panel)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
a{color:var(--accent);text-underline-offset:2px}
#back{display:inline-block;margin-bottom:10px}
.downloads{margin-top:6px}
.downloads a{margin-right:14px}
.summary{white-space:pre-wrap}
</style>
</head>
<body>
<main>
<a id="back" href="/" hidden>All scans</a> <a id="mapLink" hidden style="margin-left:14px">Link map</a>
<h1>Log forensics report</h1>
<div class="muted" id="meta"></div>
<div class="downloads" id="downloads" hidden><a href="findings.csv" download>findings.csv</a><a href="findings.jsonl" download>findings.jsonl</a><a href="all-hits.jsonl" download>all-hits.jsonl (every matching line)</a></div>
<div class="cards" id="cards"></div>
<div id="notes"></div>
<div id="aiBlock"></div>
<h2>Hits per day</h2>
<div class="panel"><div class="bars" id="bars"></div><div class="muted legend" id="legend" style="margin-top:8px"></div></div>
<h2>Source IPs</h2>
<div class="panel"><table id="ips"></table></div>
<h2>Rules that fired</h2>
<div class="panel"><table id="rules"></table></div>
<div id="iocBlock"></div>
<h2>Findings</h2>
<div class="panel">
<div class="controls">
<select id="fSev"><option value="">All severities</option><option>critical</option><option>high</option><option>medium</option><option>low</option></select>
<select id="fCat"><option value="">All categories</option></select>
<select id="fOk"><option value="">Any response</option><option value="ok">Server answered 2xx</option></select>
<select id="fAi" hidden><option value="">Any AI verdict</option><option>malicious</option><option>suspicious</option><option>benign</option></select>
<input type="search" id="fText" placeholder="Search IP, rule, file or sample text">
</div>
<table id="findings"></table>
<div class="controls" style="margin-top:10px"><button id="prev">Previous</button><span id="page" class="muted"></span><button id="next">Next</button></div>
</div>
</main>
<script id="data" type="application/json">__DATA__</script>
<script>
const D = JSON.parse(document.getElementById('data').textContent);
const SEV = ['critical','high','medium','low'];
const fmt = (n) => Number(n).toLocaleString('en-US');
function el(tag, attrs, ...kids){
  const e = document.createElement(tag);
  for (const k in (attrs||{})) { if (k === 'class') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== '') e.append(kid);
  return e;
}
const sevEl = (s) => el('span', {class:'sev '+s, text:s});
function row(tag, cells, numCols){ const tr = el('tr'); cells.forEach((c,i)=>{ const td = el(tag, numCols && numCols.includes(i) ? {class:'num'} : null); td.append(c === null || c === undefined ? '' : c); tr.append(td); }); return tr; }

// header
if (location.protocol.startsWith('http')) {
  document.getElementById('back').hidden = false; document.getElementById('downloads').hidden = false;
  const seg = location.pathname.split('/'); const map = document.getElementById('mapLink');
  if (seg[1] === 'reports' && seg[2]) { map.href = '/graph.html?scan=' + seg[2]; map.hidden = false; }
}
const s = D.stats;
document.getElementById('meta').textContent = 'Scanned ' + D.inputs.join(', ') + ' on ' + D.generatedAt + ' in ' + D.durationSeconds + ' s. Timestamps are shown exactly as written in each log (IIS logs are normally UTC; nginx and syslog use server local time).';
const sevCount = Object.fromEntries(SEV.map((x)=>[x,0])); let okFindings = 0;
for (const f of D.findings){ sevCount[f.severity]++; if (f.ok > 0 && (f.severity === 'critical' || f.severity === 'high')) okFindings++; }
const cards = [[fmt(s.files),'files scanned'],[fmt(s.lines),'lines scanned'],[(s.bytes/1e9).toFixed(2)+' GB','data scanned'],[fmt(s.hits),'matching lines'],[fmt(D.findingCount),'findings (grouped)'],[fmt(sevCount.critical),'critical findings'],[fmt(sevCount.high),'high findings'],[fmt(okFindings),'critical/high answered 2xx']];
for (const [v,l] of cards) document.getElementById('cards').append(el('div',{class:'card'}, el('b',{text:v}), el('span',{class:'muted',text:l})));

const notes = document.getElementById('notes');
const noteList = [...(D.notes||[])];
if (D.findingCount > D.findings.length) noteList.push('Showing the top ' + fmt(D.findings.length) + ' of ' + fmt(D.findingCount) + ' findings here. findings.csv and findings.jsonl hold all of them.');
if (s.droppedGroups) noteList.push(fmt(s.droppedGroups) + ' matching lines were counted but not grouped because the grouping limit was reached.');
if (s.skipped.length) noteList.push(s.skipped.length + ' file(s) skipped: ' + s.skipped.slice(0,5).map((x)=>x.file+' ('+x.reason+')').join('; ') + (s.skipped.length>5?' …':''));
if (s.errors.length) noteList.push(s.errors.length + ' file(s) had read errors: ' + s.errors.slice(0,5).map((x)=>x.file+' ('+x.error+')').join('; '));
for (const n of noteList) notes.append(el('div',{class:'note',text:n}));

if (D.ai && D.ai.summary){
  document.getElementById('aiBlock').append(el('h2',{text:'AI summary'}), el('div',{class:'panel summary',text:D.ai.summary}), el('div',{class:'muted',text:'Written by ' + D.ai.model + ' from ' + D.ai.reviewed + ' reviewed findings. Treat it as a lead, not proof.'}));
  document.getElementById('fAi').hidden = false;
}

// timeline
(function(){
  const bars = document.getElementById('bars'); const t = D.timeline;
  if (!t.length){ bars.replaceWith(el('div',{class:'muted',text:'No timestamps were found in matching lines.'})); return; }
  const max = Math.max(...t.map((d)=>d.counts.reduce((a,b)=>a+b,0)));
  for (const d of t){
    const total = d.counts.reduce((a,b)=>a+b,0);
    const b = el('div',{class:'bar',title:d.day+': '+fmt(total)+' hits ('+SEV.map((x,i)=>x+' '+fmt(d.counts[i])).join(', ')+')'});
    b.style.height = Math.max(2, Math.round(total/max*140)) + 'px';
    SEV.forEach((x,i)=>{ if (d.counts[i]){ const seg = el('i'); seg.style.flex = d.counts[i]; seg.style.background = 'var(--'+x+')'; b.append(seg); } });
    bars.append(b);
  }
  const lg = document.getElementById('legend');
  lg.append(el('span',{text:t[0].day+' to '+t[t.length-1].day+' · peak '+fmt(max)+' hits/day · hover a bar for the day'}));
  for (const x of SEV){ const i = el('i'); i.style.background='var(--'+x+')'; lg.append(el('span',null,i,x)); }
})();

// IPs
function intelTags(ip){
  const out = []; const it = (D.intel && D.intel.ips && D.intel.ips[ip]) || null; if (!it) return out;
  if (it.abuse && it.abuse.score !== null && it.abuse.score !== undefined) out.push(el('span',{class:'tag '+(it.abuse.score>=50?'bad':it.abuse.score>=10?'warn':'good'),text:'AbuseIPDB '+it.abuse.score+'%'+(it.abuse.country?' '+it.abuse.country:'')}));
  if (it.abuse && it.abuse.tor) out.push(el('span',{class:'tag warn',text:'Tor exit'}));
  if (it.vt && it.vt.found) out.push(el('span',{class:'tag '+(it.vt.malicious>=3?'bad':it.vt.malicious>0?'warn':'good'),text:'VirusTotal '+it.vt.malicious+' malicious'}));
  return out;
}
(function(){
  const tb = document.getElementById('ips');
  if (!D.ips.length){ tb.replaceWith(el('div',{class:'muted',text:'No source IPs in the findings.'})); return; }
  tb.append(row('th',['IP','Worst','Hits','Answered 2xx','Rules triggered','First seen','Last seen','Reputation'],[2,3]));
  for (const p of D.ips.slice(0,50)){
    const rep = el('span'); intelTags(p.ip).forEach((x)=>rep.append(x));
    const a = el('a',{href:'#',text:p.ip}); a.onclick=(e)=>{e.preventDefault(); document.getElementById('fText').value=p.ip; state.page=0; render(); document.getElementById('findings').scrollIntoView();};
    tb.append(row('td',[a, sevEl(p.worst), fmt(p.hits), fmt(p.ok), p.rules.join(', '), p.first, p.last, rep],[2,3]));
  }
  if (D.ips.length > 50) tb.after(el('div',{class:'muted',text:'Top 50 of '+fmt(D.ips.length)+' IPs. Click an IP to filter the findings.'}));
})();

// rules
(function(){
  const tb = document.getElementById('rules');
  if (!D.ruleCounts.length){ tb.replaceWith(el('div',{class:'muted',text:'No rule matched.'})); return; }
  tb.append(row('th',['Rule','Severity','Category','Matching lines','What it detects'],[3]));
  for (const r of D.ruleCounts) tb.append(row('td',[el('code',{text:r.id}), sevEl(r.severity), r.category, fmt(r.count), r.description],[3]));
})();

// IOCs
(function(){
  const box = document.getElementById('iocBlock'); const hosts = D.iocHosts||[]; const hashes = D.iocHashes||[];
  if (!hosts.length && !hashes.length) return;
  box.append(el('h2',{text:'Hosts and hashes found inside attack payloads'}));
  const t = el('table'); t.append(row('th',['Indicator','Seen','VirusTotal'],[1]));
  const add = (list, bucket) => { for (const h of list.slice(0,40)){ const vt = D.intel && D.intel[bucket] && D.intel[bucket][h.value] && D.intel[bucket][h.value].vt; t.append(row('td',[el('code',{text:h.value}), fmt(h.count), vt ? (vt.found ? vt.malicious+' malicious, '+vt.suspicious+' suspicious' : 'not known') : ''],[1])); } };
  add(hosts,'hosts'); add(hashes,'hashes');
  box.append(el('div',{class:'panel'},t));
})();

// findings
const state = { page: 0, size: 50, open: new Set() };
const cats = [...new Set(D.findings.map((f)=>f.category))].sort();
for (const c of cats) document.getElementById('fCat').append(el('option',{text:c}));
function filtered(){
  const sev = document.getElementById('fSev').value, cat = document.getElementById('fCat').value, ok = document.getElementById('fOk').value, ai = document.getElementById('fAi').value;
  const q = document.getElementById('fText').value.trim().toLowerCase();
  return D.findings.filter((f)=>{
    if (sev && f.severity !== sev) return false;
    if (cat && f.category !== cat) return false;
    if (ok && !(f.ok > 0)) return false;
    if (ai && !(f.ai && f.ai.verdict === ai)) return false;
    if (q){ const hay = (f.ip+' '+f.ruleId+' '+f.description+' '+f.files.map((x)=>x.file).join(' ')+' '+f.samples.map((x)=>x.text).join(' ')).toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
}
function render(){
  const list = filtered(); const pages = Math.max(1, Math.ceil(list.length/state.size)); state.page = Math.min(state.page, pages-1);
  const tb = document.getElementById('findings'); tb.textContent = '';
  tb.append(row('th',['#','Severity','Rule','Source IP','Lines','2xx','First seen','Last seen','Assessment'],[0,4,5]));
  for (const f of list.slice(state.page*state.size,(state.page+1)*state.size)){
    const assess = el('span');
    if (f.ai) assess.append(el('span',{class:'tag '+(f.ai.verdict==='malicious'?'bad':f.ai.verdict==='suspicious'?'warn':'good'),text:'AI: '+f.ai.verdict+(f.ai.successful?' · likely succeeded':'')}));
    if (f.ip) intelTags(f.ip).forEach((x)=>assess.append(x));
    const tr = row('td',[String(f.id), sevEl(f.severity), el('span',null, el('code',{text:f.ruleId}), el('div',{class:'muted',text:f.description})), f.ip||'—', fmt(f.count), f.ok?fmt(f.ok):'—', f.first||'—', f.last||'—', assess],[0,4,5]);
    tr.className = 'row'; tr.onclick = () => { state.open.has(f.id) ? state.open.delete(f.id) : state.open.add(f.id); render(); };
    tb.append(tr);
    if (state.open.has(f.id)){
      const td = el('td',{colspan:'9'});
      if (f.ai) td.append(el('div',{class:'note',text:'AI ('+f.ai.confidence+' confidence, stage: '+f.ai.stage+'): '+f.ai.explanation}));
      const st = Object.entries(f.statuses); if (st.length) td.append(el('div',{class:'muted',text:'HTTP statuses: '+st.map(([k,v])=>k+' ×'+fmt(v)).join(', ')}));
      td.append(el('div',{class:'muted',text:'Files: '+f.files.map((x)=>x.file+' ('+fmt(x.count)+')').join(', ')}));
      for (const smp of f.samples) td.append(el('div',{class:'muted',text:smp.file+' line '+fmt(smp.line)}), el('pre',{text:smp.text}));
      tb.append(el('tr',{class:'detail'},td));
    }
  }
  if (!list.length) tb.append(el('tr',null,el('td',{colspan:'9',class:'muted',text:'No findings match these filters.'})));
  document.getElementById('page').textContent = 'Page '+(state.page+1)+' of '+pages+' · '+fmt(list.length)+' findings · click a row for sample lines';
  document.getElementById('prev').disabled = state.page === 0; document.getElementById('next').disabled = state.page >= pages-1;
}
for (const id of ['fSev','fCat','fOk','fAi','fText']) document.getElementById(id).addEventListener('input',()=>{state.page=0;render();});
document.getElementById('prev').onclick=()=>{state.page--;render();};
document.getElementById('next').onclick=()=>{state.page++;render();};
if (location.hash.startsWith('#q=')) { try { document.getElementById('fText').value = decodeURIComponent(location.hash.slice(3)); } catch {} }
render();
</script>
</body>
</html>
`;

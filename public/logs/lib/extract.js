// Turns an uploaded report file into plain text, whatever its format.
import { readZip } from './zipread.js';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function entities(s) {
  return s
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (m, n) => ENT[n])
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)));
}

function htmlText(s) {
  return entities(
    s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d|td|th|table)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/[ \t]+/g, ' ');
}

function decodeText(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  return buf.toString('utf8');
}

function docx(zip) {
  const parts = zip.names.filter((n) => /^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/.test(n));
  return parts
    .map((n) => {
      const xml = zip.read(n).toString('utf8');
      return entities(
        xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>|<\/w:p>/g, '\n').replace(/<w:t[^>]*>([^<]*)<\/w:t>/g, '$1\u0000').replace(/<[^>]+>/g, '').replace(/\u0000/g, ''),
      );
    })
    .join('\n');
}

function pptx(zip) {
  return zip.names
    .filter((n) => /^ppt\/(slides|notesSlides)\/\w+\.xml$/.test(n))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((n) => entities(zip.read(n).toString('utf8').replace(/<\/a:p>/g, '\n').replace(/<a:t>([^<]*)<\/a:t>/g, '$1 ').replace(/<[^>]+>/g, '')))
    .join('\n');
}

// Excel keeps dates as day numbers; the cell style says whether a number is a date.
function excelDate(serial) {
  const ms = Math.round((serial - 25569) * 86400000);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return String(serial);
  const p = (n) => String(n).padStart(2, '0');
  const date = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
  const frac = serial % 1;
  return frac ? `${date} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}` : date;
}

function xlsx(zip) {
  const shared = [];
  const ss = zip.read('xl/sharedStrings.xml');
  if (ss) {
    for (const si of ss.toString('utf8').match(/<si>[\s\S]*?<\/si>/g) || []) {
      shared.push(entities((si.match(/<t[^>]*>([^<]*)<\/t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '')).join('')));
    }
  }
  const dateStyles = new Set();
  const st = zip.read('xl/styles.xml');
  if (st) {
    const xml = st.toString('utf8');
    const custom = new Map();
    for (const m of xml.matchAll(/<numFmt numFmtId="(\d+)" formatCode="([^"]*)"/g)) custom.set(Number(m[1]), m[2]);
    const isDateFmt = (id) => (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (custom.has(id) && /[dmy]/i.test(custom.get(id).replace(/"[^"]*"|\[[^\]]*\]/g, '')));
    const xfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml);
    if (xfs) [...xfs[1].matchAll(/<xf\b[^>]*?numFmtId="(\d+)"/g)].forEach((m, i) => { if (isDateFmt(Number(m[1]))) dateStyles.add(i); });
  }
  const out = [];
  const sheets = zip.names.filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  for (const n of sheets) {
    const xml = zip.read(n).toString('utf8');
    for (const row of xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
      const cells = [];
      for (const c of row.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const t = /\bt="(\w+)"/.exec(c)?.[1];
        const s = Number(/\bs="(\d+)"/.exec(c)?.[1] ?? -1);
        const v = /<v>([^<]*)<\/v>/.exec(c)?.[1];
        const is = /<is>([\s\S]*?)<\/is>/.exec(c)?.[1];
        if (t === 's' && v != null) cells.push(shared[Number(v)] ?? '');
        else if (t === 'inlineStr' && is) cells.push(entities(is.replace(/<[^>]+>/g, '')));
        else if (v != null) cells.push(dateStyles.has(s) && /^\d+(\.\d+)?$/.test(v) ? excelDate(Number(v)) : entities(v));
      }
      if (cells.length) out.push(cells.join('\t'));
    }
  }
  return out.join('\n');
}

async function pdf(buf) {
  let pdfjs;
  try {
    pdfjs = await import('../vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  } catch {
    throw new Error('PDF support is not installed. Run "npm install" in the Logs Checker folder');
  }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    let s = '';
    for (const it of tc.items) s += (it.str || '') + (it.hasEOL ? '\n' : ' ');
    pages.push(s);
  }
  await doc.destroy();
  return pages.join('\n');
}

export async function extractText(name, buf) {
  const ext = (/\.([a-z0-9]+)$/i.exec(name || '')?.[1] || '').toLowerCase();
  const magic = buf.subarray(0, 5).toString('latin1');
  if (ext === 'pdf' || magic === '%PDF-') return { kind: 'PDF', text: await pdf(buf) };
  if (magic.startsWith('PK')) {
    const zip = readZip(buf);
    if (zip.names.includes('word/document.xml')) return { kind: 'Word', text: docx(zip) };
    if (zip.names.includes('xl/workbook.xml')) return { kind: 'Excel', text: xlsx(zip) };
    if (zip.names.some((n) => n.startsWith('ppt/slides/'))) return { kind: 'PowerPoint', text: pptx(zip) };
    throw new Error('This zip file is not a Word, Excel or PowerPoint document');
  }
  if (ext === 'doc' || ext === 'xls' || ext === 'ppt') throw new Error(`Old .${ext} files are not supported. Save it as .${ext}x (or PDF) and try again`);
  const text = decodeText(buf);
  if (ext === 'html' || ext === 'htm' || /^\s*<(!doctype html|html)/i.test(text)) return { kind: 'HTML', text: htmlText(text) };
  return { kind: ext ? ext.toUpperCase() : 'Text', text };
}

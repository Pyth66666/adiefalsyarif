// Business card → contact — pure helpers (no DOM, no network).
//
//   parseCard(text)  turns raw OCR text into { name, title, company, phones,
//                    emails, website } using simple, explainable rules.
//                    Every field is a best guess; the UI lets the user fix it.
//   buildVCard(c)    writes a vCard 3.0 string that Contacts apps import.

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const WEB_RE = /(?:https?:\/\/)?(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.(?:com|my|org|net|io|edu|gov|co|me|app|dev|ai|biz|info|asia)(?:\/[^\s]*)?/gi;
const PHONE_RE = /(?:\+|00)?\d[\d\s().-]{6,}\d/g;

const TITLE_WORDS = /\b(manager|director|engineer|ceo|cto|cfo|coo|founder|co-founder|executive|officer|lead|head|assistant|consultant|analyst|developer|designer|specialist|coordinator|president|chief|partner|associate|intern|student|administrator|architect|representative|sales|marketing|advisor|principal|vice|senior|junior)\b/i;
const COMPANY_WORDS = /\b(sdn\.?\s*bhd|bhd|ltd|llc|inc|pte|corp|corporation|company|enterprise|technologies|technology|solutions|group|holdings|systems|labs|studio|international|services|industries|media|consulting|network|agency)\b/i;
const PHONE_LABEL = /\b(fax|f)\s*[:.]/i;
const MOBILE_LABEL = /\b(mobile|cell|hp|h\/p|m|tel|t|phone|ph|call)\s*[:.]?/i;

/**
 * Pull the most likely fields out of OCR text.
 * @param {string} raw
 * @returns {{ name: string, title: string, company: string, phones: string[], emails: string[], website: string }}
 */
export function parseCard(raw) {
  const text = String(raw || '').replace(/\r/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const emails = unique([...text.matchAll(EMAIL_RE)].map((m) => m[0].toLowerCase()));

  // Website: a domain match that is not part of an email address.
  let website = '';
  for (const m of text.matchAll(WEB_RE)) {
    const hit = m[0];
    const idx = m.index ?? 0;
    const before = text.slice(Math.max(0, idx - 1), idx);
    if (before === '@' || emails.some((e) => e.includes(hit.toLowerCase()))) continue;
    website = hit.replace(/[.,;]+$/, '');
    break;
  }

  // Phones: skip fax lines, prefer lines that carry a mobile/tel label.
  const phones = [];
  for (const line of lines) {
    if (PHONE_LABEL.test(line) && !MOBILE_LABEL.test(line)) continue;
    for (const m of line.matchAll(PHONE_RE)) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length < 8 || digits.length > 15) continue;
      // A bare year or a date looks like digits too; a phone has separators or a plus.
      const p = normalisePhone(m[0]);
      if (!phones.includes(p)) phones.push(p);
    }
  }

  // Name: the first short line that is not a contact detail, job title or company.
  const isDetail = (l) =>
    has(EMAIL_RE, l) || has(WEB_RE, l) || has(PHONE_RE, l) || has(TITLE_WORDS, l) || has(COMPANY_WORDS, l);
  const nameLine = lines.find(
    (l) => !isDetail(l) && /^[\p{L}][\p{L} .'-]{2,40}$/u.test(l) && l.split(/\s+/).length <= 5,
  );

  const titleLine = lines.find((l) => has(TITLE_WORDS, l) && !has(EMAIL_RE, l) && !has(WEB_RE, l)) || '';
  const companyLine = lines.find((l) => has(COMPANY_WORDS, l) && !has(EMAIL_RE, l) && !has(WEB_RE, l)) || '';

  return {
    name: nameLine || '',
    title: titleLine,
    company: companyLine,
    phones,
    emails,
    website,
  };
}

/** Keep a leading + and the digits; drop spaces, brackets and dashes. */
export function normalisePhone(s) {
  const trimmed = String(s).trim();
  const plus = trimmed.startsWith('+') ? '+' : '';
  return plus + trimmed.replace(/\D/g, '');
}

/** Escape a vCard text value (RFC 6350 §3.4). */
export function escapeVCard(v) {
  return String(v ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Build a vCard 3.0 string from the (edited) card fields.
 * @param {{ name?: string, title?: string, company?: string, phones?: string[], emails?: string[], website?: string, note?: string }} c
 * @returns {string}
 */
export function buildVCard(c) {
  const full = (c.name || '').trim();
  const parts = full.split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : full;

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
    `FN:${escapeVCard(full)}`,
  ];
  if (c.company) lines.push(`ORG:${escapeVCard(c.company)}`);
  if (c.title) lines.push(`TITLE:${escapeVCard(c.title)}`);
  for (const p of c.phones || []) if (p) lines.push(`TEL;TYPE=CELL:${escapeVCard(p)}`);
  for (const e of c.emails || []) if (e) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(e)}`);
  if (c.website) lines.push(`URL:${escapeVCard(withScheme(c.website))}`);
  lines.push(`NOTE:${escapeVCard(c.note || 'Added from a business card (Utility Hub)')}`);
  lines.push('END:VCARD');
  return lines.join('\r\n') + '\r\n';
}

function withScheme(url) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Non-global test, so repeated calls never share regex state. */
function has(re, s) {
  return new RegExp(re.source, re.flags.replace('g', '')).test(s);
}

function unique(list) {
  return [...new Set(list)];
}

// Removal requests: find who to write to on a website, and draft the request under the right law.
// Nothing is sent from here. The page opens the draft in the user's own email app.

const EMAIL = /[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;
const PREFER = /^(privacy|dpo|dataprotection|data\.?protection|gdpr|pdpa|legal|compliance|abuse|support|help|contact|info)@/i;
const IGNORE = /(example\.|sentry|wixpress|@2x|\.png$|\.jpg$|\.gif$|\.svg$|\.webp$|noreply|no-reply|donotreply)/i;

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LogsChecker-Footprint/1.0';

async function get(url, ms = 8000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,text/plain,*/*' }, redirect: 'follow', signal: ctl.signal });
    if (!r.ok) return '';
    const type = r.headers.get('content-type') || '';
    if (!/text|html|json/.test(type)) return '';
    return (await r.text()).slice(0, 600000);
  } catch {
    return '';
  } finally {
    clearTimeout(t);
  }
}

function emailsIn(text, domain) {
  const found = new Set();
  for (const m of text.matchAll(EMAIL)) {
    const e = m[0].toLowerCase().replace(/\.$/, '');
    if (!IGNORE.test(e)) found.add(e);
  }
  const base = domain.split('.').slice(-2).join('.');
  return [...found].sort((a, b) => {
    const score = (e) => (PREFER.test(e) ? 0 : 2) + (e.endsWith(base) ? 0 : 1);
    return score(a) - score(b);
  });
}

/** Looks for a privacy or data-protection contact on a site: security.txt, then the privacy policy, then the home page. */
export async function findContact(siteUrl) {
  let origin;
  try { origin = new URL(siteUrl).origin; } catch { throw new Error('Not a valid web address'); }
  const domain = new URL(origin).hostname.replace(/^www\./, '');
  const tried = [];
  const sec = await get(origin + '/.well-known/security.txt');
  tried.push('security.txt');
  const home = await get(origin + '/');
  tried.push('home page');
  const links = [...home.matchAll(/href=["']([^"'#]+)["']/gi)].map((m) => m[1])
    .filter((h) => /privacy|data-?protection|pdpa|gdpr|legal|terms|contact/i.test(h)).slice(0, 4);
  let pages = '';
  for (const h of links) {
    try { pages += await get(new URL(h, origin).href); tried.push(new URL(h, origin).pathname); } catch { /* skip a bad link */ }
  }
  const emails = emailsIn(sec + '\n' + pages + '\n' + home, domain);
  const privacyPage = links.find((h) => /privacy|data-?protection|pdpa|gdpr/i.test(h));
  return {
    domain,
    emails: emails.slice(0, 6),
    privacyPage: privacyPage ? new URL(privacyPage, origin).href : null,
    tried,
  };
}

const LAWS = {
  pdpa: {
    name: 'Malaysia PDPA 2010',
    basis: 'Under the Personal Data Protection Act 2010 (Malaysia), I withdraw my consent to the processing of my personal data (section 38) and ask you to stop processing it and to delete it, or to correct it where it is inaccurate (section 34).',
  },
  gdpr: {
    name: 'EU / UK GDPR',
    basis: 'Under Article 17 of the General Data Protection Regulation (right to erasure), I ask you to erase the personal data about me described below without undue delay, and to confirm when this is done. Where you have made it public, please also take reasonable steps to inform others processing it (Article 17(2)).',
  },
  ccpa: {
    name: 'California CCPA / CPRA',
    basis: 'Under the California Consumer Privacy Act, Cal. Civ. Code section 1798.105, I request that you delete the personal information you have collected about me, and direct any service providers to do the same.',
  },
  general: {
    name: 'General request',
    basis: 'I did not agree to this information being published and I ask you to remove it.',
  },
};
export const LAW_NAMES = Object.fromEntries(Object.entries(LAWS).map(([k, v]) => [k, v.name]));

/** Drafts the request. The user edits and sends it from their own email. */
export function draftRequest({ law = 'general', name = '', email = '', url = '', what = '', site = '' }) {
  const L = LAWS[law] || LAWS.general;
  const who = name || '[your full name]';
  const subject = `Personal data removal request${site ? ' for ' + site : ''}`;
  const body = [
    'Hello,',
    '',
    `My name is ${who}${email ? ' (' + email + ')' : ''}. Your website shows personal information about me:`,
    '',
    url ? `  Page: ${url}` : '  Page: [address of the page]',
    what ? `  Information: ${what}` : '  Information: [what it shows, e.g. my name, phone number, address]',
    '',
    L.basis,
    '',
    'Please remove this information, and any copies or cached versions you control, and confirm by replying to this email. If you need to verify my identity, tell me what you require; I will not send more personal data than is needed for that.',
    '',
    'Thank you,',
    who,
  ].join('\n');
  return { subject, body, law: L.name };
}

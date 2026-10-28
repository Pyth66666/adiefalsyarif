// Plain writing editor — pure rules (no DOM, no network, no AI).
//
// cleanText(text, options) applies a fixed, readable list of edits that
// remove the stock phrasing common in machine-written drafts:
//   * swaps   — wordy or inflated phrases for plain ones ("utilize" -> "use")
//   * openers — filler at the start of a sentence ("It is important to note that")
//   * chat    — chatbot leftovers ("Certainly!", "I hope this helps.")
//   * dashes  — em dashes turned into commas
// It also reports, without changing them, words worth reconsidering and
// sentences that run long. Every change is listed so the writer can review it.
// It does not rewrite meaning; the writer still edits for voice and facts.

/** Plain replacements. Order matters: longer phrases before their parts. */
export const SWAPS = [
  ['due to the fact that', 'because'],
  ['in light of the fact that', 'because'],
  ['in spite of the fact that', 'although'],
  ['for the purpose of', 'to'],
  ['in order to', 'to'],
  ['with regard to', 'about'],
  ['with respect to', 'about'],
  ['in terms of', 'for'],
  ['at this point in time', 'now'],
  ['in the event that', 'if'],
  ['a large number of', 'many'],
  ['a plethora of', 'many'],
  ['a myriad of', 'many'],
  ['a multitude of', 'many'],
  ['a wide range of', 'many'],
  ['plays a crucial role in', 'matters for'],
  ['plays a pivotal role in', 'matters for'],
  ['plays a vital role in', 'matters for'],
  ['plays a key role in', 'matters for'],
  ['navigate the complexities of', 'deal with'],
  ['navigating the complexities of', 'dealing with'],
  ['in the realm of', 'in'],
  ['a testament to', 'proof of'],
  ['delves into', 'looks at'],
  ['delving into', 'looking at'],
  ['delve into', 'look at'],
  ['delve', 'look'],
  ['embarking on', 'starting'],
  ['embarked on', 'started'],
  ['embark on', 'start'],
  ['utilization', 'use'],
  ['utilizing', 'using'],
  ['utilized', 'used'],
  ['utilizes', 'uses'],
  ['utilize', 'use'],
  ['utilising', 'using'],
  ['utilised', 'used'],
  ['utilises', 'uses'],
  ['utilise', 'use'],
  ['leveraging', 'using'],
  ['leveraged', 'used'],
  ['leverages', 'uses'],
  ['leverage', 'use'],
  ['harnessing', 'using'],
  ['harness', 'use'],
  ['facilitates', 'helps'],
  ['facilitated', 'helped'],
  ['facilitate', 'help'],
  ['commenced', 'started'],
  ['commences', 'starts'],
  ['commence', 'start'],
  ['showcasing', 'showing'],
  ['showcases', 'shows'],
  ['showcase', 'show'],
  ['underscores', 'shows'],
  ['underscore', 'show'],
  ['fostering', 'building'],
  ['fosters', 'builds'],
  ['foster', 'build'],
  ['bolstering', 'strengthening'],
  ['bolster', 'strengthen'],
  ['seamlessly', 'smoothly'],
  ['seamless', 'smooth'],
  ['cutting-edge', 'modern'],
  ['state-of-the-art', 'modern'],
  ['ever-evolving', 'changing'],
  ['ever-changing', 'changing'],
  ['pivotal', 'key'],
  ['myriad', 'many'],
  ['realm', 'area'],
  ['serves as', 'is'],
  ['stands as', 'is'],
];

/** Filler that opens a sentence. Removed, and the next word is capitalised. */
export const OPENERS = [
  'It is important to note that',
  "It's important to note that",
  'It is worth noting that',
  "It's worth noting that",
  'It should be noted that',
  'It goes without saying that',
  "In today's fast-paced world,",
  "In today's digital age,",
  "In today's world,",
  'In the modern era,',
  'At the end of the day,',
  'In conclusion,',
  'In summary,',
  'To sum up,',
  'To summarize,',
  'Overall,',
  'Ultimately,',
  'Notably,',
  'Importantly,',
  'Interestingly,',
  'Furthermore,',
  'Moreover,',
  'Additionally,',
];

/** Whole chatbot sentences that do not belong in a report. */
export const CHAT_LEFTOVERS = [
  /^(certainly|sure|absolutely|of course|great question)[!.,]/i,
  /^as an ai( language model)?\b/i,
  /^i hope this helps\b/i,
  /^let me know if you\b/i,
  /^feel free to\b/i,
  /^here is (a|an|the) (revised|rewritten|improved|updated)\b/i,
  /^here's (a|an|the) (revised|rewritten|improved|updated)\b/i,
];

/** Words left alone but pointed out: often decorative in machine text. */
export const WATCH_WORDS = [
  'tapestry', 'landscape', 'unlock', 'unleash', 'elevate', 'game-changer', 'game changer',
  'transformative', 'revolutionize', 'revolutionise', 'groundbreaking', 'unparalleled',
  'synergy', 'holistic', 'paradigm', 'meticulous', 'meticulously', 'vibrant', 'intricate',
  'journey', 'beacon', 'testament', 'crucial', 'robust', 'comprehensive', 'navigate',
];

export const LONG_SENTENCE_WORDS = 30;

export const DEFAULT_OPTIONS = { swaps: true, openers: true, chat: true, dashes: false };

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Match the case of the original: "Utilize" -> "Use", "UTILIZE" -> "USE". */
export function matchCase(original, replacement) {
  if (!replacement) return replacement;
  if (original.length > 1 && original === original.toUpperCase() && /[A-Z]/.test(original)) {
    return replacement.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase() && /[A-Za-z]/.test(original[0])) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/** Split into sentences, keeping the closing punctuation and any following space. */
export function splitSentences(text) {
  const parts = String(text).match(/[^.!?\n]+(?:[.!?]+["')\]]*)?\s*|\n+/g);
  return parts || [];
}

const wordCount = (s) => (s.match(/[A-Za-z0-9À-ɏ'-]+/g) || []).length;

/**
 * Clean a draft.
 * @param {string} input
 * @param {{ swaps?: boolean, openers?: boolean, chat?: boolean, dashes?: boolean }} [options]
 * @returns {{ text: string, changes: Array<{ kind: string, from: string, to: string }>,
 *   watch: Array<{ word: string, count: number }>, longSentences: string[],
 *   stats: { wordsBefore: number, wordsAfter: number, sentences: number, averageSentence: number } }}
 */
export function cleanText(input, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const original = String(input ?? '').replace(/\r\n?/g, '\n');
  let text = original;
  const changes = [];

  if (opts.chat) {
    const kept = [];
    for (const part of splitSentences(text)) {
      const trimmed = part.trim();
      if (trimmed && CHAT_LEFTOVERS.some((re) => re.test(trimmed))) {
        changes.push({ kind: 'chat', from: trimmed, to: '' });
        continue;
      }
      kept.push(part);
    }
    text = kept.join('');
  }

  if (opts.openers) {
    // Removing one opener can expose another ("In today's world, it is worth
    // noting that ..."), so repeat until a pass changes nothing.
    for (let pass = 0; pass < 6; pass++) {
      const before = text;
      for (const opener of OPENERS) {
        // Only at the start of the text, a line, or a sentence.
        const re = new RegExp(`(^|[.!?]["')\\]]*\\s+|\\n)${escapeRe(opener)}\\s*([a-z\\u00C0-\\u024F])?`, 'gi');
        text = text.replace(re, (match, lead, next) => {
          changes.push({ kind: 'opener', from: opener, to: '' });
          return lead + (next ? next.toUpperCase() : '');
        });
      }
      if (text === before) break;
    }
  }

  if (opts.swaps) {
    for (const [phrase, plain] of SWAPS) {
      const startB = /^\w/.test(phrase) ? '\\b' : '';
      const endB = /\w$/.test(phrase) ? '\\b' : '';
      const re = new RegExp(`${startB}${escapeRe(phrase)}${endB}`, 'gi');
      text = text.replace(re, (match) => {
        const to = matchCase(match, plain);
        changes.push({ kind: 'swap', from: match, to });
        return to;
      });
    }
  }

  if (opts.dashes) {
    text = text.replace(/\s*—\s*/g, (match) => {
      changes.push({ kind: 'dash', from: '—', to: ',' });
      return match.includes('\n') ? match : ', ';
    });
  }

  text = tidy(text);

  const lower = text.toLowerCase();
  const watch = [];
  for (const word of WATCH_WORDS) {
    const hits = lower.match(new RegExp(`\\b${escapeRe(word)}\\b`, 'g'));
    if (hits) watch.push({ word, count: hits.length });
  }

  const sentences = splitSentences(text).map((s) => s.trim()).filter((s) => s && wordCount(s) > 0);
  const longSentences = sentences.filter((s) => wordCount(s) > LONG_SENTENCE_WORDS);
  const wordsAfter = wordCount(text);

  return {
    text,
    changes,
    watch,
    longSentences,
    stats: {
      wordsBefore: wordCount(original),
      wordsAfter,
      sentences: sentences.length,
      averageSentence: sentences.length ? Math.round(wordsAfter / sentences.length) : 0,
    },
  };
}

/** Fix the spacing and punctuation left behind by removals. */
export function tidy(text) {
  return text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([,.;:!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/,([.!?])/g, '$1')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

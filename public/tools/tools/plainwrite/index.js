// Plain writing editor — UI layer.
//
// Loaded lazily by the shell. Paste a draft, choose which rules to apply,
// and get a cleaned copy plus a list of every change and a few things worth a
// second look. All rules live in ./rules.js; nothing leaves the page.

import { cleanText, DEFAULT_OPTIONS, LONG_SENTENCE_WORDS } from './rules.js';

const OPTION_LABELS = [
  ['swaps', 'Swap wordy phrases for plain ones ("utilize" becomes "use")'],
  ['openers', 'Cut filler at the start of sentences ("It is important to note that")'],
  ['chat', 'Remove chatbot lines ("Certainly!", "I hope this helps")'],
  ['dashes', 'Turn em dashes into commas'],
];

const KIND_TITLES = {
  swap: 'Swapped',
  opener: 'Cut from sentence starts',
  chat: 'Removed chatbot lines',
  dash: 'Em dashes turned into commas',
};

export function mount(root) {
  const state = { result: '' };

  const wrap = el('div', 'stack plainwrite');

  /* ---- draft ---- */
  const draftPanel = el('div', 'panel');
  const draftTitle = el('h2', 'panel-title');
  draftTitle.textContent = 'Your draft';
  const draft = document.createElement('textarea');
  draft.className = 'field-textarea';
  draft.rows = 10;
  draft.id = 'plainwrite-draft';
  draft.setAttribute('aria-labelledby', 'plainwrite-draft-label');
  draft.placeholder = 'Paste a paragraph, an email or a report section.';
  draft.spellcheck = true;
  const draftLabel = el('p', 'field-hint');
  draftLabel.id = 'plainwrite-draft-label';
  draftLabel.textContent = 'Paste the text you want to tidy. It stays on this device.';
  draftPanel.append(draftTitle, draftLabel, draft);

  /* ---- options ---- */
  const optPanel = el('div', 'panel');
  const optTitle = el('h2', 'panel-title');
  optTitle.textContent = 'Rules to apply';
  const optList = el('div', 'stack-sm');
  const boxes = {};
  for (const [key, label] of OPTION_LABELS) {
    const row = el('label', 'check-row');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = Boolean(DEFAULT_OPTIONS[key]);
    const span = document.createElement('span');
    span.textContent = label;
    row.append(box, span);
    boxes[key] = box;
    optList.append(row);
  }
  optPanel.append(optTitle, optList);

  /* ---- actions ---- */
  const actions = el('div', 'row');
  const runBtn = document.createElement('button');
  runBtn.type = 'button';
  runBtn.className = 'btn btn-primary';
  runBtn.textContent = 'Clean up text';
  runBtn.disabled = true;
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'btn btn-secondary';
  copyBtn.textContent = 'Copy result';
  copyBtn.disabled = true;
  actions.append(runBtn, copyBtn);

  const status = el('p', 'status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  /* ---- result ---- */
  const resultPanel = el('div', 'panel');
  resultPanel.hidden = true;
  const resultTitle = el('h2', 'panel-title');
  resultTitle.textContent = 'Cleaned text';
  const stats = el('p', 'field-hint');
  const output = document.createElement('textarea');
  output.className = 'field-textarea';
  output.rows = 10;
  output.setAttribute('aria-label', 'Cleaned text, you can edit it here');
  resultPanel.append(resultTitle, stats, output);

  const changesPanel = el('div', 'panel');
  changesPanel.hidden = true;
  const changesTitle = el('h2', 'panel-title');
  changesTitle.textContent = 'What changed';
  const changesBody = el('div', 'stack-sm');
  changesPanel.append(changesTitle, changesBody);

  const reviewPanel = el('div', 'panel');
  reviewPanel.hidden = true;
  const reviewTitle = el('h2', 'panel-title');
  reviewTitle.textContent = 'Worth a second look';
  const reviewBody = el('div', 'stack-sm');
  reviewPanel.append(reviewTitle, reviewBody);

  const note = el('p', 'field-hint');
  note.textContent =
    'These are fixed rules. They cut stock phrases and filler; they do not add ideas or check facts. ' +
    'Read the result through and put your own examples and voice in.';

  wrap.append(draftPanel, optPanel, actions, status, resultPanel, changesPanel, reviewPanel, note);
  root.replaceChildren(wrap);

  /* ---- behaviour ---- */
  draft.addEventListener('input', () => {
    runBtn.disabled = draft.value.trim().length === 0;
  });
  runBtn.addEventListener('click', run);
  copyBtn.addEventListener('click', copy);
  output.addEventListener('input', () => { state.result = output.value; });

  function run() {
    const options = {};
    for (const key of Object.keys(boxes)) options[key] = boxes[key].checked;
    const r = cleanText(draft.value, options);
    state.result = r.text;
    output.value = r.text;
    resultPanel.hidden = false;
    copyBtn.disabled = r.text.length === 0;

    const n = r.changes.length;
    stats.textContent =
      `${r.stats.wordsBefore} words before, ${r.stats.wordsAfter} after. ` +
      `${n} ${n === 1 ? 'change' : 'changes'}. Average sentence: ${r.stats.averageSentence} words.`;
    status.className = 'status is-ok';
    status.textContent = n ? 'Done. Review the changes below.' : 'Done. No stock phrases found.';

    renderChanges(r.changes);
    renderReview(r.watch, r.longSentences);
  }

  function renderChanges(changes) {
    changesBody.replaceChildren();
    changesPanel.hidden = changes.length === 0;
    const groups = new Map();
    for (const c of changes) {
      if (!groups.has(c.kind)) groups.set(c.kind, new Map());
      const key = c.kind === 'swap' ? `${c.from.toLowerCase()}\u0000${c.to.toLowerCase()}` : c.from;
      const g = groups.get(c.kind);
      g.set(key, { ...c, count: (g.get(key)?.count || 0) + 1 });
    }
    for (const [kind, items] of groups) {
      const h = el('h3', 'plainwrite-group');
      h.textContent = KIND_TITLES[kind] || kind;
      const ul = el('ul', 'plainwrite-list');
      for (const item of items.values()) {
        const li = document.createElement('li');
        if (kind === 'swap') {
          const from = el('s', 'plainwrite-from');
          from.textContent = item.from.toLowerCase();
          const to = el('span', 'plainwrite-to');
          to.textContent = item.to.toLowerCase();
          const arrow = el('span', 'plainwrite-arrow');
          arrow.setAttribute('aria-label', 'changed to');
          arrow.textContent = ' → ';
          li.append(from, arrow, to);
        } else if (kind === 'dash') {
          li.textContent = 'Em dash';
        } else {
          const from = el('s', 'plainwrite-from');
          from.textContent = item.from;
          li.append(from);
        }
        if (item.count > 1) li.append(document.createTextNode(` (${item.count} times)`));
        ul.append(li);
      }
      changesBody.append(h, ul);
    }
  }

  function renderReview(watch, longSentences) {
    reviewBody.replaceChildren();
    reviewPanel.hidden = watch.length === 0 && longSentences.length === 0;
    if (watch.length) {
      const h = el('h3', 'plainwrite-group');
      h.textContent = 'Words that often read as filler';
      const p = el('p', 'field-hint');
      p.textContent = watch.map((w) => (w.count > 1 ? `${w.word} (${w.count})` : w.word)).join(', ');
      reviewBody.append(h, p);
    }
    if (longSentences.length) {
      const h = el('h3', 'plainwrite-group');
      h.textContent = `Sentences over ${LONG_SENTENCE_WORDS} words, consider splitting`;
      const ul = el('ul', 'plainwrite-list');
      for (const s of longSentences) {
        const li = document.createElement('li');
        li.textContent = s.length > 160 ? `${s.slice(0, 157)}...` : s;
        ul.append(li);
      }
      reviewBody.append(h, ul);
    }
  }

  async function copy() {
    if (!state.result) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(state.result);
      } else {
        output.select();
        document.execCommand('copy');
      }
      status.className = 'status is-ok';
      status.textContent = 'Copied to the clipboard.';
    } catch {
      status.className = 'status is-warn';
      status.textContent = 'Could not copy automatically. Select the cleaned text and copy it.';
    }
  }

  return () => {
    state.result = '';
  };
}

function el(tag, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
}

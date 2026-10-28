// Business card → contact — UI layer.
//
// Loaded lazily by the shell. A photo of a card is read with Tesseract (OCR)
// running in the browser from vendor/tesseract, nothing is uploaded. The user
// checks the fields, then saves a vCard (.vcf) that Contacts apps import.

import { createDropzone, createDownloadButton, downloadBlob } from '../../assets/ui.js';
import { assetUrl } from '../../assets/assetUrl.js';
import { parseCard, buildVCard } from './card.js';

const TESSERACT_URL = assetUrl('../../vendor/tesseract/tesseract.min.js', import.meta.url);
const WORKER_URL = assetUrl('../../vendor/tesseract/worker.min.js', import.meta.url);
const CORE_URL = assetUrl('../../vendor/tesseract/core/', import.meta.url);
const LANG_URL = assetUrl('../../vendor/tesseract/lang/', import.meta.url);
const MAX_SIDE = 2000; // resize big photos before OCR: faster and no less accurate

let tesseractLoad = null;

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!tesseractLoad) {
    tesseractLoad = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = TESSERACT_URL;
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR engine missing')));
      s.onerror = () => reject(new Error('OCR engine could not load'));
      document.head.append(s);
    });
  }
  return tesseractLoad;
}

export function mount(root) {
  const state = { worker: null, token: 0, photoUrl: '' };

  const wrap = el('div', 'stack image-tool');
  const dz = createDropzone({
    multiple: false,
    accept: 'image/png,image/jpeg,image/webp',
    title: 'Drop a photo of the card here',
    note: 'PNG, JPEG or WebP. Read on your device, nothing is uploaded.',
    ariaLabel: 'Choose a photo of a business card or drop it here',
    onFiles: (files) => readCard(files[0]),
  });

  const status = el('p', 'field-hint');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const photoWrap = el('div', 'panel');
  const photo = document.createElement('img');
  photo.alt = 'The business card you chose';
  photo.className = 'bizcard-photo';
  photo.style.cssText = 'width:100%;height:auto;display:none;';
  photoWrap.append(photo);

  const form = el('div', 'panel');
  const formTitle = el('h2', 'panel-title');
  formTitle.textContent = 'Contact details';
  const formHint = el('p', 'field-hint');
  formHint.textContent = 'OCR can misread small print. Check every field before you save.';
  const grid = el('div', 'field-grid');
  const fields = {
    name: input('Full name', 'text'),
    title: input('Job title', 'text'),
    company: input('Company', 'text'),
    phones: textarea('Phone numbers (one per line)'),
    emails: textarea('Email addresses (one per line)'),
    website: input('Website', 'url'),
  };
  for (const control of Object.values(fields)) {
    grid.append(labelled(control.dataset.label, control));
    control.addEventListener('input', () => saveBtn.setEnabled(Boolean(fields.name.value.trim())));
  }
  form.append(formTitle, formHint, grid);

  const saveBtn = createDownloadButton({ label: 'Save to contacts (.vcf)' });
  saveBtn.setEnabled(false);
  saveBtn.el.addEventListener('click', saveVCard);
  const actions = el('div', 'actions');
  actions.append(saveBtn.el);
  const howTo = el('p', 'field-hint');
  howTo.textContent =
    'After download: on iPhone tap the file and choose Add Contact. On Android open the file and choose Contacts.';

  wrap.append(dz.el, status, photoWrap, form, actions, howTo);
  root.replaceChildren(wrap);
  setFormVisible(false);

  function setFormVisible(on) {
    photoWrap.hidden = !on;
    form.hidden = !on;
    actions.hidden = !on;
    howTo.hidden = !on;
  }

  async function readCard(file) {
    if (!file) return;
    const token = ++state.token;
    setFormVisible(false);
    status.textContent = 'Loading the reader… (first time only, a few seconds)';
    try {
      const Tesseract = await loadTesseract();
      if (token !== state.token) return;
      if (!state.worker) {
        state.worker = await Tesseract.createWorker('eng', 1, {
          workerPath: WORKER_URL,
          corePath: CORE_URL,
          langPath: LANG_URL,
          logger: (m) => {
            if (token === state.token && m.status === 'recognizing text') {
              status.textContent = `Reading the card… ${Math.round((m.progress || 0) * 100)}%`;
            }
          },
        });
      }
      if (token !== state.token) return;

      const canvas = await toCanvas(file);
      status.textContent = 'Reading the card… 0%';
      const { data } = await state.worker.recognize(canvas);
      if (token !== state.token) return;

      const card = parseCard(data.text);
      fill(card);
      if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
      state.photoUrl = URL.createObjectURL(file);
      photo.src = state.photoUrl;
      photo.style.display = 'block';
      setFormVisible(true);
      status.textContent = card.name
        ? 'Done. Check the details below, then save.'
        : 'Done, but no name was found. Type it in before you save.';
      saveBtn.setEnabled(Boolean(fields.name.value.trim()));
    } catch (err) {
      if (token === state.token) {
        status.textContent = `Could not read this photo. ${err?.message || ''}`.trim();
      }
    }
  }

  function fill(card) {
    fields.name.value = card.name || '';
    fields.title.value = card.title || '';
    fields.company.value = card.company || '';
    fields.phones.value = (card.phones || []).join('\n');
    fields.emails.value = (card.emails || []).join('\n');
    fields.website.value = card.website || '';
  }

  function current() {
    const list = (s) => s.value.split('\n').map((x) => x.trim()).filter(Boolean);
    return {
      name: fields.name.value.trim(),
      title: fields.title.value.trim(),
      company: fields.company.value.trim(),
      phones: list(fields.phones),
      emails: list(fields.emails),
      website: fields.website.value.trim(),
    };
  }

  function saveVCard() {
    const c = current();
    if (!c.name) return;
    const text = buildVCard(c);
    const safe = c.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'contact';
    downloadBlob(new Blob([text], { type: 'text/vcard;charset=utf-8' }), `${safe}.vcf`);
  }

  return () => {
    state.token++;
    if (state.worker) {
      state.worker.terminate().catch(() => {});
      state.worker = null;
    }
    if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
    state.photoUrl = '';
  };
}

/** Draw the photo to a canvas, scaled down so its longest side is at most MAX_SIDE. */
async function toCanvas(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/* ---- small DOM helpers ---- */
function el(tag, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
}

function input(label, type) {
  const i = document.createElement('input');
  i.type = type;
  i.className = 'field-input';
  i.dataset.label = label;
  i.autocomplete = 'off';
  return i;
}

function textarea(label) {
  const t = document.createElement('textarea');
  t.className = 'field-textarea';
  t.rows = 2;
  t.dataset.label = label;
  return t;
}

function labelled(text, control) {
  const lab = el('label', 'field');
  const span = el('span', 'field-label');
  span.textContent = text;
  lab.append(span, control);
  return lab;
}

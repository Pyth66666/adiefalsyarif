// Instagram grid splitter — UI layer.
//
// Loaded lazily by the shell. The photo is decoded in the browser, the user
// positions a crop window (zoom + drag or sliders), and the photo is cut into
// equal tiles that are exported as JPEG downloads. Nothing is uploaded.

import { createDropzone, createDownloadButton, downloadBlob } from '../../assets/ui.js';
import { gridCrop, postingOrder, TILE_ASPECTS, TILE_COUNTS } from './grid.js';

const EXPORT_WIDTH = 1080; // Instagram's full-quality post width

export function mount(root) {
  const state = {
    img: null, // ImageBitmap
    name: 'photo',
    tiles: 3,
    aspect: TILE_ASPECTS[0].value,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    tileUrls: [],
    token: 0,
  };

  const wrap = el('div', 'stack image-tool');

  const dz = createDropzone({
    multiple: false,
    accept: 'image/png,image/jpeg,image/webp',
    title: 'Drop a photo here',
    note: 'PNG, JPEG or WebP. Processed on your device.',
    ariaLabel: 'Choose a photo or drop it here',
    onFiles: (files) => loadFile(files[0]),
  });

  const panel = el('div', 'panel');
  const title = el('h2', 'panel-title');
  title.textContent = 'Split settings';
  const grid = el('div', 'field-grid');

  const tilesSel = select(TILE_COUNTS.map((n) => [String(n), `${n} tiles`]), String(state.tiles), (v) => {
    state.tiles = Number(v);
    render();
  });
  const aspectSel = select(TILE_ASPECTS.map((a) => [String(a.value), a.label]), String(state.aspect), (v) => {
    state.aspect = Number(v);
    render();
  });
  const zoomRange = range(1, 3, 0.01, state.zoom, (v) => {
    state.zoom = v;
    render();
  });
  const xRange = range(-1, 1, 0.01, 0, (v) => {
    state.offsetX = v;
    render();
  });
  const yRange = range(-1, 1, 0.01, 0, (v) => {
    state.offsetY = v;
    render();
  });

  grid.append(
    labelled('Tiles', tilesSel),
    labelled('Tile shape', aspectSel),
    labelled('Zoom', zoomRange),
    labelled('Move left / right', xRange),
    labelled('Move up / down', yRange),
  );
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'btn btn-text';
  reset.textContent = 'Reset crop';
  reset.addEventListener('click', () => {
    state.zoom = 1;
    state.offsetX = 0;
    state.offsetY = 0;
    zoomRange.value = '1';
    xRange.value = '0';
    yRange.value = '0';
    render();
  });
  panel.append(title, grid, reset);

  const hint = el('p', 'field-hint');
  hint.textContent =
    'Drag on the preview to move the crop. The rectangle is what gets split into tiles. ' +
    'Instagram shows the newest post top-left, so post the tiles in the order shown below.';

  const previewWrap = el('div', 'panel');
  const previewCanvas = document.createElement('canvas');
  previewCanvas.className = 'grid-preview';
  previewCanvas.setAttribute('role', 'img');
  previewCanvas.setAttribute('aria-label', 'Photo with the crop area outlined');
  previewCanvas.style.cssText = 'width:100%;height:auto;touch-action:none;cursor:grab;display:block;';
  previewWrap.append(previewCanvas);

  const results = el('div', 'panel');
  const resultsTitle = el('h2', 'panel-title');
  resultsTitle.textContent = 'Tiles';
  const resultsBody = el('div', 'stack-sm');
  results.append(resultsTitle, resultsBody);

  const exportBtn = createDownloadButton({ label: 'Export tiles' });
  exportBtn.el.addEventListener('click', exportAll);
  exportBtn.setEnabled(false);
  const actions = el('div', 'actions');
  actions.append(exportBtn.el);

  wrap.append(dz.el, hint, panel, previewWrap, actions, results);
  root.replaceChildren(wrap);

  /* ---- preview drag ---- */
  let drag = null;
  previewCanvas.addEventListener('pointerdown', (e) => {
    if (!state.img) return;
    drag = { x: e.clientX, y: e.clientY, ox: state.offsetX, oy: state.offsetY };
    previewCanvas.setPointerCapture(e.pointerId);
  });
  previewCanvas.addEventListener('pointermove', (e) => {
    if (!drag || !state.img) return;
    const rect = previewCanvas.getBoundingClientRect();
    const geo = currentGeometry();
    // Work in source-image pixels. Offset -1..1 spans half the slack each way,
    // and dragging the picture right moves the crop window left (hence minus).
    const slackX = state.img.width - geo.crop.w;
    const slackY = state.img.height - geo.crop.h;
    const srcDx = ((e.clientX - drag.x) / rect.width) * state.img.width;
    const srcDy = ((e.clientY - drag.y) / rect.height) * state.img.height;
    if (slackX > 0) state.offsetX = clampNum(drag.ox - srcDx / (slackX / 2), -1, 1);
    if (slackY > 0) state.offsetY = clampNum(drag.oy - srcDy / (slackY / 2), -1, 1);
    xRange.value = String(state.offsetX);
    yRange.value = String(state.offsetY);
    render();
  });
  const endDrag = () => { drag = null; };
  previewCanvas.addEventListener('pointerup', endDrag);
  previewCanvas.addEventListener('pointercancel', endDrag);

  /* ---- load ---- */
  async function loadFile(file) {
    if (!file) return;
    const token = ++state.token;
    try {
      const bmp = await createImageBitmap(file);
      if (token !== state.token) return;
      state.img = bmp;
      state.name = (file.name || 'photo').replace(/\.[^.]+$/, '');
      state.zoom = 1;
      state.offsetX = 0;
      state.offsetY = 0;
      zoomRange.value = '1';
      xRange.value = '0';
      yRange.value = '0';
      exportBtn.setEnabled(true);
      render();
    } catch {
      resultsBody.replaceChildren(msg('That file could not be opened as an image.'));
    }
  }

  function currentGeometry() {
    return gridCrop({
      imgW: state.img.width,
      imgH: state.img.height,
      tiles: state.tiles,
      tileAspect: state.aspect,
      zoom: state.zoom,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
    });
  }

  /* ---- render preview + tile thumbnails ---- */
  function render() {
    if (!state.img) return;
    const geo = currentGeometry();
    const W = 720;
    const H = Math.round((state.img.height / state.img.width) * W);
    previewCanvas.width = W;
    previewCanvas.height = H;
    const ctx = previewCanvas.getContext('2d');
    ctx.drawImage(state.img, 0, 0, W, H);

    const s = W / state.img.width;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(geo.crop.x * s, geo.crop.y * s, geo.crop.w * s, geo.crop.h * s);
    ctx.clip();
    ctx.drawImage(state.img, 0, 0, W, H);
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(geo.crop.x * s, geo.crop.y * s, geo.crop.w * s, geo.crop.h * s);
    for (const t of geo.tiles.slice(1)) {
      ctx.beginPath();
      ctx.moveTo(t.x * s, t.y * s);
      ctx.lineTo(t.x * s, (t.y + t.h) * s);
      ctx.stroke();
    }

    renderTiles(geo);
  }

  function renderTiles(geo) {
    const token = ++state.token;
    const tileH = Math.round(EXPORT_WIDTH / state.aspect);
    renderExports(geo, tileH, postingOrder(state.tiles), token);
  }

  async function renderExports(geo, tileH, order, token) {
    const blobs = await Promise.all(geo.tiles.map((t) => tileBlob(t, tileH)));
    if (token !== state.token) return;
    // Revoke the previous thumbnail URLs only once the new set is ready.
    for (const u of state.tileUrls) URL.revokeObjectURL(u);
    state.tileUrls = [];
    const items = order.map((n) => {
      const blob = blobs[n - 1];
      const url = URL.createObjectURL(blob);
      state.tileUrls.push(url);
      const card = el('div', 'grid-tile');
      const img = document.createElement('img');
      img.src = url;
      img.alt = `Tile ${n} of ${state.tiles}`;
      img.style.cssText = 'width:100%;height:auto;display:block;';
      const cap = el('p', 'field-hint');
      cap.textContent = `Post ${order.indexOf(n) + 1}: tile ${n}`;
      const dl = createDownloadButton({ label: `Download tile ${n}` });
      dl.setEnabled(true);
      dl.el.addEventListener('click', () => downloadBlob(blob, tileName(n)));
      card.append(img, cap, dl.el);
      return card;
    });
    resultsBody.replaceChildren(...items);
  }

  async function tileBlob(rect, outH) {
    const c = document.createElement('canvas');
    c.width = EXPORT_WIDTH;
    c.height = outH;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(state.img, rect.x, rect.y, rect.w, rect.h, 0, 0, c.width, c.height);
    return new Promise((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', 0.92),
    );
  }

  function tileName(n) {
    return `${state.name}-grid-${n}-of-${state.tiles}.jpg`;
  }

  async function exportAll() {
    if (!state.img) return;
    const geo = currentGeometry();
    const tileH = Math.round(EXPORT_WIDTH / state.aspect);
    for (const n of postingOrder(state.tiles)) {
      const blob = await tileBlob(geo.tiles[n - 1], tileH);
      downloadBlob(blob, tileName(n));
    }
  }

  return () => {
    state.token++;
    for (const u of state.tileUrls) URL.revokeObjectURL(u);
    state.tileUrls = [];
    if (state.img && typeof state.img.close === 'function') state.img.close();
    state.img = null;
  };
}

/* ---- small DOM helpers ---- */
function el(tag, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
}

function msg(text) {
  const p = el('p', 'field-hint');
  p.textContent = text;
  return p;
}

function labelled(text, control) {
  const lab = el('label', 'field');
  const span = el('span', 'field-label');
  span.textContent = text;
  lab.append(span, control);
  return lab;
}

function select(options, value, onChange) {
  const s = document.createElement('select');
  for (const [v, label] of options) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    s.append(o);
  }
  s.value = value;
  s.addEventListener('change', () => onChange(s.value));
  return s;
}

function range(min, max, step, value, onInput) {
  const r = document.createElement('input');
  r.type = 'range';
  r.min = String(min);
  r.max = String(max);
  r.step = String(step);
  r.value = String(value);
  r.addEventListener('input', () => onInput(Number(r.value)));
  return r;
}

function clampNum(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

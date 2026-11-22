// Instagram grid splitter — pure geometry helpers (no DOM).
//
// The user picks one photo and a number of tiles (2–5) laid out in a row.
// A "panorama" crop is chosen from the photo so that the row of tiles has the
// exact aspect ratio of the whole strip, then cut into equal tiles.
//
//   tileAspect  = tile width / tile height        (e.g. 3/4 for a 3:4 grid tile)
//   panorama    = (tiles * tileAspect) : 1         (width : height of the strip)
//
// zoom >= 1 shrinks the crop window (zooms into the photo). offsetX / offsetY
// move the window inside the slack left over by the photo, from -1 (left/top
// edge) through 0 (centred) to 1 (right/bottom edge).

export const TILE_ASPECTS = [
  { id: '3:4', label: '3:4 (Instagram grid)', value: 3 / 4 },
  { id: '4:5', label: '4:5 (portrait post)', value: 4 / 5 },
  { id: '1:1', label: '1:1 (square)', value: 1 },
];

export const TILE_COUNTS = [2, 3, 4, 5];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Compute the crop window and the per-tile rectangles, in source-image pixels.
 * @param {object} p
 * @param {number} p.imgW source width
 * @param {number} p.imgH source height
 * @param {number} p.tiles number of tiles in the row (>= 1)
 * @param {number} p.tileAspect tile width / height (> 0)
 * @param {number} [p.zoom=1] >= 1
 * @param {number} [p.offsetX=0] -1..1
 * @param {number} [p.offsetY=0] -1..1
 * @returns {{ crop: {x:number,y:number,w:number,h:number}, tiles: Array<{x:number,y:number,w:number,h:number}> }}
 */
export function gridCrop({ imgW, imgH, tiles, tileAspect, zoom = 1, offsetX = 0, offsetY = 0 }) {
  if (!(imgW > 0 && imgH > 0)) throw new RangeError('Image size must be positive.');
  if (!Number.isInteger(tiles) || tiles < 1) throw new RangeError('tiles must be a whole number >= 1.');
  if (!(tileAspect > 0)) throw new RangeError('tileAspect must be > 0.');

  const panoAspect = tiles * tileAspect; // strip width : height (height = 1)
  const z = Math.max(1, zoom);

  // Largest window with the strip's aspect that fits in the photo.
  let fullW;
  let fullH;
  if (imgW / imgH > panoAspect) {
    fullH = imgH;
    fullW = imgH * panoAspect;
  } else {
    fullW = imgW;
    fullH = imgW / panoAspect;
  }

  const w = fullW / z;
  const h = fullH / z;
  const slackX = imgW - w;
  const slackY = imgH - h;
  const ox = clamp(offsetX, -1, 1);
  const oy = clamp(offsetY, -1, 1);
  const x = slackX / 2 + (ox * slackX) / 2;
  const y = slackY / 2 + (oy * slackY) / 2;

  const crop = { x, y, w, h };
  const tileW = w / tiles;
  const out = [];
  for (let i = 0; i < tiles; i++) {
    out.push({ x: x + i * tileW, y, w: tileW, h });
  }
  return { crop, tiles: out };
}

/**
 * Posting order for an Instagram profile grid. The grid shows the newest post
 * top-left, so the rightmost tile must be posted first and tile 1 last.
 * @param {number} tiles
 * @returns {number[]} 1-based tile numbers in the order to post them
 */
export function postingOrder(tiles) {
  const order = [];
  for (let i = tiles; i >= 1; i--) order.push(i);
  return order;
}

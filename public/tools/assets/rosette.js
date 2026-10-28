// Guilloché rosettes — the engraved line patterns printed on banknotes and
// share certificates to make them hard to forge. Used as the hub's artwork:
// one large rosette on the home page and a small one as the brand mark.
//
// The curves are hypotrochoids (the "spirograph" curve):
//   x(t) = (R - r) cos t + d cos(((R - r) / r) t)
//   y(t) = (R - r) sin t - d sin(((R - r) / r) t)
// which close after r / gcd(R, r) full turns. The path maths is pure and
// tested in node (tests/rosette.test.mjs); drawRosette() only builds SVG.

const NS = 'http://www.w3.org/2000/svg';

export function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Number of full turns of t before the curve closes. */
export function closingTurns(R, r) {
  return r / gcd(R, r);
}

/**
 * Hypotrochoid as SVG path data, centred on (0, 0).
 * @param {number} R fixed circle radius (integer)
 * @param {number} r rolling circle radius (integer, < R)
 * @param {number} d pen distance from the rolling circle's centre
 * @param {{ stepsPerTurn?: number, rotate?: number }} [opts]
 * @returns {string}
 */
export function hypotrochoidPath(R, r, d, opts = {}) {
  const stepsPerTurn = opts.stepsPerTurn ?? 360;
  const rot = opts.rotate ?? 0;
  const turns = closingTurns(R, r);
  const steps = Math.max(8, Math.round(turns * stepsPerTurn));
  const total = 2 * Math.PI * turns;
  const k = (R - r) / r;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  let out = '';
  for (let i = 0; i <= steps; i++) {
    const t = (total * i) / steps;
    const x = (R - r) * Math.cos(t) + d * Math.cos(k * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(k * t);
    const xr = x * cosR - y * sinR;
    const yr = x * sinR + y * cosR;
    out += `${i ? 'L' : 'M'}${xr.toFixed(2)} ${yr.toFixed(2)}`;
  }
  return `${out}Z`;
}

/** Furthest distance a hypotrochoid reaches from the centre. */
export function hypotrochoidExtent(R, r, d) {
  return R - r + Math.abs(d);
}

/** The large home-page rosette: layered curves, each a separate ink. */
// Coprime R and r give many fine loops; two near-identical bands (41 and 43)
// overlap into the moiré weave typical of banknote engraving.
export const HERO_LAYERS = [
  { R: 150, r: 41, d: 40, ink: 'green', rotate: 0, stepsPerTurn: 130 },
  { R: 150, r: 43, d: 42, ink: 'plum', rotate: Math.PI / 150, stepsPerTurn: 130 },
  { R: 96, r: 37, d: 22, ink: 'gold', rotate: 0, stepsPerTurn: 130 },
  { R: 40, r: 11, d: 14, ink: 'green', rotate: 0, stepsPerTurn: 160 },
];

/** The small brand mark. */
export const MARK_LAYERS = [
  { R: 30, r: 7, d: 9, ink: 'green', rotate: 0, stepsPerTurn: 90 },
  { R: 13, r: 4, d: 4, ink: 'plum', rotate: 0, stepsPerTurn: 90 },
];

const MICROTEXT_PHRASE = 'utility hub \u2002 runs on this device \u2002 nothing is uploaded \u2002 ';

/**
 * Draw a rosette into an <svg> element.
 * @param {SVGSVGElement} svg
 * @param {{ layers: Array<{R:number,r:number,d:number,ink:string,rotate?:number}>, ring?: number, microtext?: boolean, animate?: boolean }} opts
 */
export function drawRosette(svg, opts) {
  const layers = opts.layers;
  const extent = Math.max(...layers.map((l) => hypotrochoidExtent(l.R, l.r, l.d)));
  const ring = opts.ring ?? extent + 12;
  const box = Math.ceil(ring + (opts.microtext ? 22 : 4));
  svg.setAttribute('viewBox', `${-box} ${-box} ${box * 2} ${box * 2}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.replaceChildren();

  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'rosette-lines');
  layers.forEach((l, i) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', hypotrochoidPath(l.R, l.r, l.d, { rotate: l.rotate || 0, stepsPerTurn: l.stepsPerTurn }));
    p.setAttribute('class', `rosette-ink-${l.ink}`);
    p.style.setProperty('--i', String(i));
    g.append(p);
  });

  // Two fine frame rings, like the border of an engraved seal.
  for (const rad of [ring, ring + 4]) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', String(rad));
    c.setAttribute('class', 'rosette-ring');
    g.append(c);
  }
  svg.append(g);

  if (opts.microtext) {
    const id = `rosette-ring-${Math.random().toString(36).slice(2, 8)}`;
    const defs = document.createElementNS(NS, 'defs');
    const path = document.createElementNS(NS, 'path');
    const rr = ring + 13;
    path.setAttribute('id', id);
    path.setAttribute('d', `M0 ${-rr}a${rr} ${rr} 0 1 1 0 ${rr * 2}a${rr} ${rr} 0 1 1 0 ${-rr * 2}`);
    defs.append(path);
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('class', 'rosette-microtext');
    const tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', `#${id}`);
    // Repeat the phrase a whole number of times and stretch it to exactly one
    // lap, so the ring has no seam where the text would otherwise be cut.
    const circumference = 2 * Math.PI * rr;
    const repeats = Math.max(1, Math.round(circumference / (MICROTEXT_PHRASE.length * 5.4)));
    tp.textContent = MICROTEXT_PHRASE.repeat(repeats);
    tp.setAttribute('textLength', circumference.toFixed(1));
    tp.setAttribute('lengthAdjust', 'spacing');
    text.append(tp);
    svg.append(defs, text);
  }

  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (opts.animate && !reduce) {
    for (const p of g.querySelectorAll('path')) {
      const len = Math.ceil(p.getTotalLength());
      p.style.setProperty('--len', String(len));
    }
    svg.classList.add('is-drawing');
  }
}

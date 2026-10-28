// Tool logos — one small line-art emblem per tool, drawn as inline SVG on a
// 24 x 24 grid with a 1.5 stroke. Pure data: no network, no images, no fonts.
// Each value is trusted, static markup written in this file (never user input).

export const TOOL_ICONS = {
  // PDF: a folded page with text lines
  pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 15h6M9 18h4"/>',
  // Images to PDF: a stack of two frames
  imgpdf: '<rect x="4" y="4" width="11" height="11" rx="1"/><path d="M9 9h11v11H9z"/><path d="M12 17l3-3 3 3"/>',
  // Compress PDF: arrows pulling inward
  compresspdf: '<path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/>',
  // Page numbers and sign: a pen nib
  signpdf: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M13 7l3 3"/>',
  // Image resize / convert: a frame with a hill and a sun
  image: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/>',
  // Instagram grid splitter: three tall tiles
  gridsplit: '<rect x="3" y="4" width="5" height="16"/><rect x="9.5" y="4" width="5" height="16"/><rect x="16" y="4" width="5" height="16"/>',
  // EXIF viewer: a camera aperture
  exif: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M20.5 8.2l-5.2 3M16.3 19.9l-3.8-5.6M7.7 19.9l3.8-5.6M3.5 8.2l5.2 3"/>',
  // Text tools: stacked text lines
  text: '<path d="M4 6h16M4 10h12M4 14h14M4 18h8"/>',
  // JWT: a key
  jwt: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M15 12v2"/>',
  // CIDR: a small network tree
  cidr: '<rect x="9" y="3" width="6" height="4"/><rect x="3" y="17" width="6" height="4"/><rect x="15" y="17" width="6" height="4"/><path d="M12 7v4M12 11H6v6M12 11h6v6"/>',
  // QR generator: three finder squares and a dot
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h2v2h-2zM18 14h3M14 18h3v3"/>',
  // Certificates: a seal with ribbons
  certificates: '<circle cx="12" cy="9" r="5"/><path d="M9 13l-2 8 5-3 5 3-2-8"/>',
  // Scanner: a viewfinder with a scan line
  scanner: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M7 12h10"/>',
  // Redact: a solid bar over text lines
  redact: '<path d="M4 7h10M4 17h16"/><rect x="4" y="10" width="16" height="4" fill="currentColor"/>',
  // File type: concentric rings, like a fingerprint
  filetype: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="4"/><path d="M12 12v1"/>',
  // URL tools: a link
  urltools: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
  // Business card to contact: a card with a person and a line of text
  bizcard: '<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.4 1.6-2 3-2s2.4.6 3 2M14 10h4M14 13h3"/>',
  // Plain writing editor: a nib striking through a line of text
  plainwrite: '<path d="M4 7h9M4 11h6M4 15h5"/><path d="M3.5 19h7"/><path d="M14 20l1-4 6-6-3-3-6 6z"/><path d="M16.5 8.5l3 3"/>',
  // Password: a padlock
  password: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/>',
};

// Fallback for a tool without a logo yet: a plain square with a dot.
const FALLBACK = '<rect x="4" y="4" width="16" height="16"/><circle cx="12" cy="12" r="1.5"/>';

/**
 * Build the SVG logo for a tool.
 * @param {string} id tool id from assets/tools.js
 * @returns {SVGElement}
 */
export function toolIcon(id) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('tool-logo');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  // Static markup from this file only (never user input). Setting innerHTML on
  // an <svg> element parses its children in the SVG namespace.
  svg.innerHTML = TOOL_ICONS[id] || FALLBACK;
  return svg;
}

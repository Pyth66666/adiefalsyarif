// Shared app bar: logo, the three tools, the theme switch and a favicon.
// Include as the first thing in <body>: <script src="/shell.js"></script>
(function () {
  // Theme first, before anything paints. "scene" = crime scene (default), "paper" = light investigation board.
  let theme = 'scene';
  try { theme = localStorage.getItem('lc.theme') === 'paper' ? 'paper' : 'scene'; } catch { /* private window */ }
  const asked = new URLSearchParams(location.search).get('theme'); // ?theme=paper, handy for sharing a view
  if (asked === 'paper' || asked === 'scene'){ theme = asked; try { localStorage.setItem('lc.theme', theme); } catch {} }
  document.documentElement.dataset.theme = theme;

  // Original mark: a lens framing three linked nodes; the yellow node echoes an evidence marker.
  const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<circle cx="13.5" cy="13.5" r="10" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
    '<path d="M20.8 20.8 29 29" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M9.4 16.6 13.6 9.6 17.8 15.4Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" opacity=".5"/>' +
    '<circle cx="9.4" cy="16.6" r="2.4" fill="currentColor"/><circle cx="13.6" cy="9.6" r="2.6" fill="#ffc629" stroke="#141414" stroke-width=".8"/><circle cx="17.8" cy="15.4" r="2.4" fill="currentColor"/>' +
    '</svg>';
  const FAV = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#17181b"/>' +
    '<circle cx="13.5" cy="13.5" r="8.5" fill="none" stroke="#edebe5" stroke-width="2.6"/><path d="M19.8 19.8 26 26" stroke="#edebe5" stroke-width="3.4" stroke-linecap="round"/>' +
    '<circle cx="10" cy="16" r="2.2" fill="#edebe5"/><circle cx="13.6" cy="10" r="2.6" fill="#ffc629"/><circle cx="17.2" cy="15" r="2.2" fill="#edebe5"/></svg>';
  const IC = {
    analyze: '<path d="M3 4h10M3 8h6M3 12h8"/><circle cx="12.5" cy="10.5" r="2.5"/><path d="m14.3 12.3 1.4 1.4"/>',
    map: '<circle cx="3.5" cy="8" r="2"/><circle cx="12.5" cy="3.5" r="2"/><circle cx="12.5" cy="12.5" r="2"/><path d="M5.3 7.1 10.7 4.4M5.3 8.9l5.4 2.7"/>',
    compare: '<rect x="1.8" y="2.5" width="5.4" height="11" rx="1"/><rect x="8.8" y="2.5" width="5.4" height="11" rx="1"/><path d="M3.6 6h1.8M3.6 9h1.8M10.6 6h1.8M10.6 9h1.8"/>',
    footprint: '<circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c1.8 1.7 2.6 3.8 2.6 6.2S9.8 12.5 8 14.2M8 1.8C6.2 3.5 5.4 5.6 5.4 8s.8 4.5 2.6 6.2"/>',
    lock: '<rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  };
  const svg = (k) => '<svg viewBox="0 0 16 16" aria-hidden="true">' + IC[k] + '</svg>';
  const here = location.pathname.replace(/\/index\.html$/, '/');
  const tabs = [['/', 'analyze', 'Analyzer'], ['/graph.html', 'map', 'Link map'], ['/compare.html', 'compare', 'Compare'], ['/footprint.html', 'footprint', 'Footprint']];
  const bar = document.createElement('div');
  bar.className = 'appbar';
  bar.innerHTML = '<a class="brand" href="/">' + LOGO + '<span>Logs Checker</span></a>' +
    '<nav aria-label="Tools">' + tabs.map(([href, ic, name]) =>
      '<a href="' + href + '"' + (here === href ? ' aria-current="page"' : '') + '>' + svg(ic) + name + '</a>').join('') + '</nav>' +
    '<div class="right"><span class="note">' + svg('lock') + 'Runs on this computer only</span>' +
    '<div class="themes" role="group" aria-label="Look"><button type="button" data-t="scene">Scene</button><button type="button" data-t="paper">Paper</button></div></div>';
  const me = document.currentScript;
  if (me && me.parentNode) me.parentNode.insertBefore(bar, me); else document.body.prepend(bar);

  const btns = bar.querySelectorAll('.themes button');
  const paint = () => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === theme)));
  btns.forEach((b) => b.addEventListener('click', () => {
    theme = b.dataset.t;
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lc.theme', theme); } catch { /* not saved, still switches */ }
    paint();
    window.dispatchEvent(new CustomEvent('lc-theme', { detail: theme }));
  }));
  paint();

  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = 'data:image/svg+xml,' + encodeURIComponent(FAV);
  document.head.append(link);
})();

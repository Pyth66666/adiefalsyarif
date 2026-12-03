"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCms } from "@/components/cms/CmsGate";

/** The site's own address; for GitHub Pages, the page's name (the host is the same for all of them). */
function siteLabel(url: string) {
  const u = new URL(url);
  if (u.host.endsWith("github.io")) return u.pathname.split("/").filter(Boolean)[0] ?? u.host;
  return u.host.replace(/^www\./, "");
}

/**
 * Live, open projects as pictures only. Each picture goes straight to the site
 * (for a research paper, to the paper).
 */
export function LiveNow() {
  const { projects } = useCms();
  const reduced = useReducedMotion();
  const live = projects.filter(p => p.image && (/^https?:\/\//.test(p.demo) || (p.kind === "paper" && (p.demo || p.github))));
  if (!live.length) return null;
  return (
    <section id="live" className="mx-auto w-full max-w-7xl px-6 py-20 md:px-10" aria-labelledby="live-title">
      <h2 id="live-title" className="sr-only">Live projects you can open now</h2>
      <ul className="live-grid">
        {live.map((p, i) => (
          <motion.li key={p.id}
            initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }} transition={{ duration: .5, delay: i * .06, ease: [0.16, 1, 0.3, 1] }}>
            <a className="live-card" href={p.kind === "paper" ? p.demo || p.github : p.demo} target="_blank" rel="noreferrer" aria-label={`Open ${p.title} (opens in a new tab)`} data-cursor="view">
              <img src={p.image} alt="" loading="lazy" decoding="async" width={1200} height={750} />
              <span className="live-card-host" data-kind={p.kind} aria-hidden="true"><i />{p.kind === "paper" ? "research paper" : siteLabel(p.demo)}<b>↗</b></span>
            </a>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

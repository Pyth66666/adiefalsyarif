"use client";

import { TextReveal } from "@/components/shared/TextReveal";

const story = [
  {
    when: "AGE 15",
    title: "Into cybersecurity",
    body: "I started in cybersecurity at 15. I competed in CTFs and took part in operations with DragonForce, including Ops Badai.",
  },
  {
    when: "AGE 18",
    title: "The startup road",
    body: "Two days after my last SPM paper, I set off with my mentor Matt Kamil, co-founder of Aphelia. We travelled across Malaysia to meet the CEOs and founders of STEM startups.",
  },
  {
    when: "APRIL 2026",
    title: "Taking the lead at HackDev",
    body: "I took over HackDev when it had 150 people. Three months later it had grown to 2,000, making it the largest student-led cybersecurity community.",
  },
];

/** How I got into building: the origin story that opens the BUILD world. */
export function StorySoFar() {
  return (
    <section id="story" className="relative mx-auto w-full max-w-6xl px-6 py-24 md:px-10" aria-labelledby="story-title">
      <TextReveal as="p" className="eyebrow text-build">
        ORIGIN
      </TextReveal>
      <TextReveal as="h2" delay={0.05} className="mt-4 font-display text-4xl leading-tight md:text-6xl">
        <span id="story-title">The story so far.</span>
      </TextReveal>
      <ol className="mt-14 border-l border-white/15">
        {story.map((s, i) => (
          <li key={s.when} className="relative pb-14 pl-8 last:pb-0 md:pl-12">
            <span className="absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full bg-paper" aria-hidden="true" />
            <TextReveal delay={0.05 * i}>
              <p className="font-display text-xs tracking-[0.35em] text-paper/50">{s.when}</p>
              <h3 className="mt-3 font-display text-2xl tracking-[0.05em] text-paper md:text-4xl">{s.title}</h3>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-paper/70 md:text-lg">{s.body}</p>
            </TextReveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

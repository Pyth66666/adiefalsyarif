"use client";

import { TextReveal } from "@/components/shared/TextReveal";
import { useCms } from "@/components/cms/CmsGate";

const now = [
  { word: "LEADING", desc: "HackDev MY as CEO" },
  { word: "REPRESENTING", desc: "Cyberjaya as a Youth Ambassador" },
  { word: "BUILDING", desc: "Rooted, the startup I co-founded" },
  { word: "HOSTING", desc: "the first Claude Impact Lab, December 2026" },
];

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

/**
 * Who I am right now, then the road that got me here.
 */
export function About() {
  const { site } = useCms();
  return (
    <section
      id="about"
      className="relative mx-auto min-h-screen w-full max-w-6xl px-6 py-24 md:px-10"
      aria-label="About"
    >
      <TextReveal as="p" className="font-display text-xs tracking-[0.4em] text-paper/60">
        ABOUT
      </TextReveal>

      <TextReveal as="h2" delay={0.05} className="mt-10 font-display text-4xl leading-tight tracking-[0.05em] md:text-7xl">
        {site.fullName}
      </TextReveal>
      <TextReveal as="p" delay={0.12} className="mt-4 text-[0.6rem] tracking-[0.35em] text-paper/50 md:text-xs">
        CEO, HACKDEV MY / YOUTH AMBASSADOR, CYBERJAYA / CO-FOUNDER, ROOTED
      </TextReveal>

      <div className="mt-12 max-w-3xl">
        <TextReveal as="p" delay={0.15} className="text-xl leading-relaxed text-paper/80 md:text-3xl">
          {site.about}
        </TextReveal>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2">
        {now.map((v, i) => (
          <TextReveal key={v.word} delay={0.05 * i}>
            <div className="flex items-baseline gap-4 border-b border-white/10 py-4">
              <span className="font-display text-3xl text-paper md:text-5xl">{v.word}</span>
              <span className="text-sm text-paper/50">{v.desc}</span>
            </div>
          </TextReveal>
        ))}
      </div>

      <TextReveal as="p" className="mt-28 font-display text-xs tracking-[0.4em] text-paper/60">
        THE STORY SO FAR
      </TextReveal>
      <ol className="mt-10 border-l border-white/15">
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

"use client";

import { useCountUp } from "@/components/shared/useCountUp";
import { useCms } from "@/components/cms/CmsGate";
import type { Metric } from "@/data/telemetry";

function CommunityMetric({ m }: { m: Metric }) {
  const { ref, value } = useCountUp(m.value);
  return (
    <div className="hd-metric">
      <p><span ref={ref}>{value}</span>{m.suffix ?? ""}</p>
      <p>{m.label}</p>
    </div>
  );
}

/**
 * HackDev community, styled after the real hackdev.my hero: pixelated green backdrop,
 * dot-matrix wordmark with a slight colour split, the shield mark, and the same call to action.
 */
export function HackDev() {
  const { community, hackdev } = useCms();
  const site = hackdev.websiteUrl || "https://hackdev.my";
  const base = site.replace(/\/$/, "");
  return (
    <section id="hackdev" className="relative mx-auto w-full max-w-6xl px-6 py-24 md:px-10" aria-label="HackDev community">
      <div className="hd-card">
        <div className="hd-backdrop" aria-hidden="true" />
        <div className="hd-identity">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hd-mark" src="/hackdev/hackdev-mark.webp" alt="HackDev shield logo" width={128} height={128} />
          <p className="hd-wordmark" aria-label="HackDev"><span aria-hidden="true">HackDev</span></p>
        </div>
        <p className="hd-location">MALAYSIA</p>

        <div className="hd-copy">
          <div>
            <p className="hd-kicker">MALAYSIA&apos;S CYBERSECURITY COMMUNITY</p>
            <p className="hd-desc">Learn in public, build with intent, and defend what matters.</p>
            <p className="hd-role">I lead HackDev MY as CEO, bringing students together to learn, share and build.</p>
          </div>
          <div className="hd-side">
            <div className="hd-metrics">{community.map(m => <CommunityMetric key={m.id} m={m} />)}</div>
            <div className="hd-actions">
              <a className="hd-btn hd-btn-primary" href={site} target="_blank" rel="noreferrer" data-cursor="enter">Explore the community <span aria-hidden="true">↓</span></a>
              <a className="hd-btn hd-btn-secondary" href={`${base}/activities`} target="_blank" rel="noreferrer" data-cursor="enter">Browse activities <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

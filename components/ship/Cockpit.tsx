"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCms } from "@/components/cms/CmsGate";
import { isMuted, playJump, playRumble, playTick, setMuted, unlockAudio } from "@/lib/ship-audio";

/** Places you can set a course for. Each one is a real section further down the page. */
const DESTINATIONS = [
  { key: "1", label: "PROJECTS", target: "#projects", note: "Selected work" },
  { key: "2", label: "MISSION LOG", target: "#timeline", note: "Events & results" },
  { key: "3", label: "HACKDEV", target: "#hackdev", note: "Community" },
  { key: "4", label: "PHOTOGRAPHY", target: "#create", note: "Create" },
  { key: "5", label: "COLLECTION", target: "#collection", note: "Badges & passes" },
  { key: "6", label: "ARCADE", target: "#lab", note: "Two small games" },
  { key: "7", label: "CREW FILE", target: "#about", note: "About me" },
  { key: "8", label: "COMMS", target: "#contact", note: "Get in touch" },
] as const;

function useClock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => setNow(fmt.format(new Date()));
    tick(); const id = window.setInterval(tick, 1000); return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Star-streak "jump" drawn on a 2D canvas for under a second, then removed. */
function runJump(canvas: HTMLCanvasElement, onPeak: () => void, done: () => void) {
  const ctx = canvas.getContext("2d"); if (!ctx) { onPeak(); done(); return; }
  const w = canvas.width = innerWidth, h = canvas.height = innerHeight, cx = w / 2, cy = h * .42;
  const stars = Array.from({ length: 260 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * 40 + 4, s: Math.random() * .6 + .4 }));
  const start = performance.now(); let peaked = false;
  const frame = (now: number) => {
    const t = (now - start) / 900; // 0..1
    // Fade the previous frame (leaves light trails) and darken toward the end of the jump.
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    if (t > .55) { ctx.fillStyle = `rgba(2,3,8,${(t - .55) * 1.6})`; ctx.fillRect(0, 0, w, h); }
    const speed = 6 + Math.pow(Math.min(t, .6) / .6, 2) * 90;
    ctx.lineCap = "round";
    for (const s of stars) {
      const r0 = s.r, r1 = s.r + speed * s.s * 6; s.r += speed * s.s * .9;
      ctx.strokeStyle = `rgba(226,236,255,${Math.min(1, .45 + t)})`; ctx.lineWidth = 1.2 + s.s * 1.6;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0); ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1); ctx.stroke();
      if (s.r > Math.max(w, h)) s.r = Math.random() * 30;
    }
    if (t > .62 && !peaked) { peaked = true; onPeak(); }
    if (t < 1) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
}

export function Cockpit({ opening }: { opening: boolean }) {
  const { projects, events, community, site } = useCms();
  const crew = community.find(m => /member/i.test(m.label))?.value ?? 2000;
  const clock = useClock();
  const [shutters, setShutters] = useState(opening ? "closed" : "open");
  const [jumping, setJumping] = useState<string | null>(null);
  const [muted, setMutedState] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const jumpCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => { setMutedState(isMuted()); }, []);

  // Shutters part shortly after arriving from the boot screen.
  useEffect(() => {
    if (shutters !== "closed") return;
    const t1 = window.setTimeout(() => { setShutters("opening"); playRumble(2.4); }, 350);
    const t2 = window.setTimeout(() => setShutters("open"), 2600);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [shutters]);

  // The view outside drifts slightly with the pointer (transform only, no WebGL).
  useEffect(() => {
    const el = view.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const onMove = (e: PointerEvent) => { tx = (e.clientX / innerWidth - .5) * -18; ty = (e.clientY / innerHeight - .5) * -10; if (!frame) frame = requestAnimationFrame(loop); };
    const loop = () => { x += (tx - x) * .08; y += (ty - y) * .08; el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; frame = Math.abs(tx - x) + Math.abs(ty - y) > .05 ? requestAnimationFrame(loop) : 0; };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
  }, []);

  const jump = useCallback((target: string, label: string) => {
    if (jumping) return;
    unlockAudio();
    const go = () => document.querySelector(target)?.scrollIntoView({ behavior: "instant", block: "start" });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !jumpCanvas.current) { go(); return; }
    setJumping(label); playJump();
    runJump(jumpCanvas.current, go, () => setJumping(null));
  }, [jumping]);

  // Number keys 1-8 set a course while the cockpit is on screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.getElementById("cockpit"); if (!el) return;
      const r = el.getBoundingClientRect(); if (r.bottom < innerHeight * .4) return;
      const d = DESTINATIONS.find(x => x.key === e.key); if (d) jump(d.target, d.label);
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [jump]);

  return <section id="cockpit" className={`cockpit shutters-${shutters}`} aria-label="Cockpit">
    {/* Outside the window: a real Milky Way photograph */}
    <div className="cockpit-space" aria-hidden="true">
      <div ref={view} className="cockpit-space-layer">
        <picture>
          <source media="(max-aspect-ratio: 3/4)" srcSet="/space/milky-way-portrait.jpg" />
          <img src="/space/milky-way.jpg" alt="" decoding="async" />
        </picture>
      </div>
    </div>

    {/* HUD projected on the glass */}
    <div className="cockpit-hud">
      <p className="hud-tag">FORWARD VIEW · SAGITTARIUS ARM · {clock || "--:--:--"} MYT</p>
      <h1 className="hud-name">{site.fullName}</h1>
      <p className="hud-role hud-roles">
        {["CEO, HACKDEV MY", "YOUTH AMBASSADOR, CYBERJAYA", "CO-FOUNDER, ROOTED"].map(r => <span key={r}>{r}</span>)}
      </p>
      <p className="hud-next"><span className="hud-next-dot" aria-hidden="true" />NEXT MISSION · HOSTING THE FIRST CLAUDE IMPACT LAB · DEC 2026</p>
    </div>

    {/* Cockpit frame: dark interior with three canopy panes cut out */}
    <svg className="cockpit-frame" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14171c" /><stop offset="1" stopColor="#07080a" /></linearGradient>
      </defs>
      <path fillRule="evenodd" fill="url(#hull)" d="M0 0H1600V900H0Z M120 70 L1480 70 L1560 470 L1260 610 L340 610 L40 470 Z" />
      <g className="frame-struts" stroke="#0b0d10" strokeWidth="26" strokeLinecap="square">
        <line x1="400" y1="70" x2="330" y2="610" /><line x1="1200" y1="70" x2="1270" y2="610" />
      </g>
      <g stroke="#2a3038" strokeWidth="2" fill="none">
        <path d="M120 70 L1480 70 L1560 470 L1260 610 L340 610 L40 470 Z" />
        <line className="frame-struts" x1="400" y1="70" x2="330" y2="610" /><line className="frame-struts" x1="1200" y1="70" x2="1270" y2="610" />
      </g>
      <g fill="#3a3f47">{[160, 400, 700, 900, 1200, 1440].map(x => <circle key={x} cx={x} cy="52" r="4" />)}</g>
    </svg>

    {/* Shutters: slide apart on arrival */}
    <div className="shutter shutter-top" aria-hidden="true"><span className="shutter-stripe" /></div>
    <div className="shutter shutter-bottom" aria-hidden="true"><span className="shutter-stripe" /></div>

    {/* Console */}
    <div className="console">
      <div className="console-screen console-nav">
        <p className="screen-title">NAV / SET COURSE <span className="nav-hint">PRESS 1–8</span></p>
        <ul>
          {DESTINATIONS.map(d => <li key={d.key}>
            <button onClick={() => jump(d.target, d.label)} onMouseEnter={() => playTick()} data-cursor="enter">
              <span className="nav-key">{d.key}</span><span className="nav-label">{d.label}</span><span className="nav-note">{d.note}</span>
            </button>
          </li>)}
        </ul>
      </div>
      <div className="console-screen console-crew">
        <p className="screen-title">CREW</p>
        <p className="crew-name">AL SYARIF, A.</p>
        <dl>
          <div><dt>ROLE</dt><dd>CEO, HackDev MY</dd></div>
          <div><dt>YOUTH AMB.</dt><dd>Cyberjaya</dd></div>
          <div><dt>CO-FOUNDER</dt><dd>Rooted</dd></div>
          <div><dt>BASE</dt><dd>UTM Kuala Lumpur</dd></div>
          <div><dt>LOCAL TIME</dt><dd>{clock || "--:--:--"}</dd></div>
        </dl>
      </div>
      <div className="console-screen console-status">
        <p className="screen-title">SHIP STATUS</p>
        <dl>
          <div><dt>PROJECTS</dt><dd>{projects.length}</dd></div>
          <div><dt>LOG ENTRIES</dt><dd>{events.length}</dd></div>
          <div><dt>CREW (HACKDEV)</dt><dd>{crew}+</dd></div>
          <div><dt>SYSTEMS</dt><dd className="ok">NOMINAL</dd></div>
        </dl>
        <button className="console-toggle" aria-pressed={!muted} onClick={() => { const next = !muted; setMutedState(next); unlockAudio(); setMuted(next); }}>
          <span className="toggle-led" data-on={!muted} /> SOUND
        </button>
      </div>
    </div>

    <p className="cockpit-scroll" aria-hidden="true">SCROLL TO EXPLORE · OR SET A COURSE</p>
    <canvas ref={jumpCanvas} className={`jump-canvas${jumping ? " is-active" : ""}`} aria-hidden="true" />
    {jumping && <p className="jump-label" role="status">JUMPING TO {jumping}</p>}
  </section>;
}

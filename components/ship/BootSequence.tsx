"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useCms } from "@/components/cms/CmsGate";
import { isMuted, playSwitch, playTick, setMuted, startHum, unlockAudio } from "@/lib/ship-audio";

type Phase = "off" | "warming" | "booting" | "ready";

/**
 * Opening: the ship is dark. Flip MAIN POWER, the CRT warms up and the ship's computer
 * boots line by line (Alien / cassette-futurism inspired). Any key opens the shutters.
 */
export function BootSequence({ onEnter }: { onEnter: () => void }) {
  const { projects, events, community } = useCms();
  const crew = community.find(m => /member/i.test(m.label))?.value ?? 2000;
  // [label, value] rows; a row with no value is a plain line. Leaders are drawn in CSS so rows fit any width.
  const rows = useMemo<[string, string?][]>(() => [
    ["ADIEF/OS V1.0  (C) 2026  KUALA LUMPUR, MY"],
    [""],
    ["MAIN POWER", "ONLINE"],
    ["LIFE SUPPORT", "NOMINAL"],
    ["CREW MANIFEST", "01  AL SYARIF, A."],
    ["MISSION ARCHIVE", `${projects.length} PROJECTS / ${events.length} LOGS`],
    ["COMMS ARRAY", `HACKDEV MY / ${crew}+ CREW`],
    ["NAV COMPUTER", "READY"],
    [""],
    ["OPEN FORWARD SHUTTERS?"],
  ], [projects.length, events.length, crew]);
  const lines = useMemo(() => rows.map(([a, b]) => b === undefined ? a : `${a}\u0000${b}`), [rows]);

  const [phase, setPhase] = useState<Phase>("off");
  const [typed, setTyped] = useState(0); // characters typed so far across all lines
  const [muted, setMutedState] = useState(false);
  const total = useMemo(() => lines.reduce((n, l) => n + l.length + 1, 0), [lines]);
  const reduced = useRef(false);
  const left = useRef(false);

  useEffect(() => { setMutedState(isMuted()); reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  const powerOn = useCallback(() => {
    if (phase !== "off") return;
    unlockAudio(); playSwitch(); startHum();
    if (reduced.current) { setTyped(total); setPhase("ready"); return; }
    setPhase("warming");
    window.setTimeout(() => setPhase("booting"), 750);
  }, [phase, total]);

  // Type the boot log: fast, with a soft tick every few characters.
  useEffect(() => {
    if (phase !== "booting") return;
    let n = typed, frame = 0, last = 0;
    const step = (now: number) => {
      if (now - last > 16) {
        last = now; n = Math.min(total, n + 3);
        setTyped(n); if (n % 9 < 3) playTick();
        if (n >= total) { setPhase("ready"); return; }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [phase, total]); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = useCallback(() => {
    if (left.current) return; left.current = true;
    unlockAudio(); playSwitch(); onEnter();
  }, [onEnter]);
  const skip = () => { setTyped(total); setPhase("ready"); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") return;
      if (phase === "off" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); powerOn(); }
      else if (phase === "booting") skip();
      else if (phase === "ready") { e.preventDefault(); leave(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // re-bind each render so the handler sees the current phase

  // Split the typed character count back into lines.
  let remaining = typed;
  const shown = lines.map(line => { const take = Math.max(0, Math.min(line.length, remaining)); remaining -= line.length + 1; return line.slice(0, take); });
  const typingLine = shown.findIndex((s, i) => s.length < lines[i].length);

  const toggleSound = () => { const next = !muted; setMutedState(next); unlockAudio(); setMuted(next); };

  return <motion.div className="boot" role="dialog" aria-modal="true" aria-label="Ship start-up"
    exit={{ opacity: 0 }} transition={{ duration: 0.5 }} onClick={phase === "ready" ? leave : undefined}>
    <button className="boot-sound" onClick={e => { e.stopPropagation(); toggleSound(); }} aria-pressed={!muted}>
      SOUND {muted ? "OFF" : "ON"}
    </button>

    {phase === "off" && <div className="boot-panel">
      <p className="boot-plate-top">ADIEF-01 · SHIP SYSTEMS OFFLINE</p>
      <button className="power-switch" onClick={powerOn} aria-label="Turn on main power">
        <span className="power-switch-plate">
          <i className="screw" /><i className="screw" /><i className="screw" /><i className="screw" />
          <span className="power-switch-label">MAIN POWER</span>
          <span className="power-switch-slot"><span className="power-switch-lever" /></span>
          <span className="power-switch-states"><b>OFF</b><b>ON</b></span>
        </span>
      </button>
      <p className="boot-hint">CLICK THE SWITCH TO POWER ON</p>
    </div>}

    {phase !== "off" && <div className={`crt ${phase === "warming" ? "crt-warming" : "crt-on"}`}>
      <div className="crt-glass">
        <div className="crt-text" aria-live="polite">
          {shown.map((line, i) => {
            const caret = i === typingLine && <span className="crt-caret">█</span>;
            const [label, value] = line.split("\u0000");
            if (rows[i][1] === undefined) return <span key={i} className="crt-line">{line || "\u00a0"}{caret}</span>;
            return <span key={i} className="crt-line crt-row"><span>{label}</span>{value !== undefined && <><span className="crt-leader" aria-hidden="true" /><span>{value}</span></>}{caret}</span>;
          })}
          {phase === "ready" && <span className="crt-line crt-prompt">{"> "}<button className="crt-action" onClick={e => { e.stopPropagation(); leave(); }}>PRESS ANY KEY</button><span className="crt-caret">█</span></span>}
        </div>
      </div>
      {phase === "booting" && <button className="boot-skip" onClick={e => { e.stopPropagation(); skip(); }}>SKIP ▸▸</button>}
    </div>}
  </motion.div>;
}

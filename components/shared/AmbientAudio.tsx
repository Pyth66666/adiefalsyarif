"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isMuted, setMuted, startAmbience, unlockAudio } from "@/lib/ship-audio";

/**
 * Space ambience for every page. Audio needs a user gesture, so it starts on the first
 * click or key press anywhere. The mute setting is shared with the cockpit toggle.
 * On the home page the cockpit already has its own toggle, so this button only shows elsewhere.
 */
export function AmbientAudio() {
  const pathname = usePathname();
  const [muted, setMutedState] = useState(false);

  useEffect(() => {
    setMutedState(isMuted());
    const start = () => { unlockAudio(); startAmbience(); };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => { window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
  }, []);

  if (pathname === "/") return null;
  const toggle = () => { const next = !muted; setMutedState(next); unlockAudio(); setMuted(next); };
  return <button type="button" className="ambient-toggle" aria-pressed={!muted} onClick={toggle}>
    SOUND {muted ? "OFF" : "ON"}
  </button>;
}

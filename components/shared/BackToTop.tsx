"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { activeLenis } from "@/components/shared/LenisProvider";

/** A small button that appears once you have scrolled down, and takes you back to the top. */
export function BackToTop() {
  const pathname = usePathname();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const check = () => setShown(window.scrollY > window.innerHeight * 0.8);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  const toTop = () => {
    if (activeLenis) activeLenis.scrollTo(0, { duration: 1.2 });
    else {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  };

  return <button type="button" className="back-to-top" data-shown={shown} data-above-sound={pathname !== "/"}
    onClick={toTop} aria-label="Back to top" tabIndex={shown ? 0 : -1} aria-hidden={!shown}>
    <span aria-hidden="true">↑</span> TOP
  </button>;
}

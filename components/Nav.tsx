"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "@/lib/SmoothScroll";
import { intro } from "@/components/hero3d/introState";
import { hero } from "@/content/site";

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

/**
 * STAGE 0 of the hero intro owns the viewport — the nav stays hidden in
 * the void and appears once the visitor scrolls out of it. After the
 * one-way intro completes (the hero unpins into a normal landing), the
 * nav stays for good. Reduced-motion users get it immediately.
 */
function useVeiled(): boolean {
  return useSyncExternalStore(
    subscribeScroll,
    // The hero pin holds 360vh — the nav enters with the final squeeze.
    () =>
      !intro.completed &&
      window.scrollY < window.innerHeight * 3.2 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true
  );
}

const LINKS = [
  { href: "#work", label: "Work" },
  { href: "#services", label: "Services" },
  { href: "#process", label: "Process" },
  { href: "#studio", label: "Studio" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const lenis = useLenis();
  const veiled = useVeiled();

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    const target = document.querySelector(href);
    if (!target) return;
    if (lenis.current) lenis.current.scrollTo(target as HTMLElement, { offset: -24 });
    else target.scrollIntoView();
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 backdrop-blur-md transition-opacity duration-500 ${
        veiled ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ background: "var(--nav-background)" }}
    >
      <nav
        aria-label="Main"
        className="flex h-(--nav-height) items-center justify-between px-gutter"
      >
        <a
          href="#top"
          onClick={go("#top")}
          className="font-display text-sm font-bold uppercase tracking-tight text-foreground"
        >
          Artificial<span className="text-accent">&nbsp;</span>Media
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={go(l.href)}
              className="font-mono text-label uppercase tracking-label text-secondary transition-colors duration-200 hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={go("#contact")}
            className="border border-border-strong px-5 py-2.5 font-mono text-label uppercase tracking-label text-foreground transition-colors duration-200 hover:border-accent hover:text-accent"
          >
            {hero.cta}
          </a>
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
          className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 md:hidden"
        >
          <motion.span animate={{ rotate: open ? 45 : 0, y: open ? 4 : 0 }} className="h-px w-6 bg-foreground" />
          <motion.span animate={{ rotate: open ? -45 : 0, y: open ? -4 : 0 }} className="h-px w-6 bg-foreground" />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-border bg-background px-gutter py-8 md:hidden"
          >
            <ul className="flex flex-col gap-6">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={go(l.href)}
                    className="font-display text-h3 font-semibold tracking-tight text-foreground"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#contact"
                  onClick={go("#contact")}
                  className="font-mono text-label uppercase tracking-label text-accent"
                >
                  {hero.cta}
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

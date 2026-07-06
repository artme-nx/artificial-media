"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useLenis } from "@/lib/SmoothScroll";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { intro } from "@/components/hero3d/introState";
import { hero } from "@/content/site";

// The 3D scene ships only to the client, after hydration.
const HeroScene = dynamic(() => import("@/components/hero3d/HeroScene"), { ssr: false });

/*
 * Scroll-driven intro. The hero is pinned for 280vh and scroll scrubs the
 * sequence — nothing autoplays. Progress goes into `intro` where the R3F
 * director reads it per frame (stages 1-3 beams, stage 4 pull-back);
 * the DOM copy fades in over the last stretch of the scrub.
 * Reduced motion skips it all and lands on the lit, composed hero.
 */
export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const lenis = useLenis();
  const [inView, setInView] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  // Pause all rendering when the hero leaves the viewport.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.05,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The scroll hint disappears after the first scroll input.
  useEffect(() => {
    const dismiss = () => setScrolled(true);
    window.addEventListener("scroll", dismiss, { passive: true, once: true });
    window.addEventListener("wheel", dismiss, { passive: true, once: true });
    window.addEventListener("touchmove", dismiss, { passive: true, once: true });
    return () => {
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("wheel", dismiss);
      window.removeEventListener("touchmove", dismiss);
    };
  }, []);

  // Pin + scrub. Copy reveal rides the same trigger.
  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      intro.progress = 1;
      intro.completed = true;
      gsap.set("[data-hero-copy]", { autoAlpha: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set("[data-hero-copy]", { autoAlpha: 0 });
      const copy = el.querySelector<HTMLElement>("[data-hero-copy]");
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=360%",
        pin: true,
        scrub: 1.2,
        onUpdate: (self) => {
          if (intro.completed) return;
          intro.progress = self.progress;
          if (copy) {
            // Copy fades in over the last stretch of the scrub (STAGE 4).
            const t = Math.min(1, Math.max(0, (self.progress - 0.88) / 0.1));
            const eased = t * t * (3 - 2 * t);
            copy.style.opacity = String(eased);
            copy.style.visibility = eased > 0.01 ? "visible" : "hidden";
          }
          // The intro is one-way: once it completes, unpin the hero and
          // collapse the page into a normal landing — scrolling back up
          // can never re-enter the sequence.
          if (self.progress > 0.995) {
            intro.completed = true;
            intro.progress = 1;
            if (copy) {
              copy.style.opacity = "1";
              copy.style.visibility = "visible";
              // "IFICIAL" / "DIA" start cutting through the static.
              copy.classList.add("glitch-live");
            }
            requestAnimationFrame(() => {
              self.kill(true);
              ScrollTrigger.refresh();
              // Leftover momentum (iOS fling, trackpad inertia) would hurl
              // the collapsed page far past the headline. Hold the landing
              // pinned to the top for a beat — long enough for any inertia
              // to die — and release early on a fresh touch.
              const doc = document.documentElement;
              const prevOverflow = doc.style.overflow;
              doc.style.overflow = "hidden";
              lenis.current?.stop();
              window.scrollTo(0, 0);
              const clamp = () => {
                if (window.scrollY !== 0) window.scrollTo(0, 0);
              };
              window.addEventListener("scroll", clamp, { passive: true });
              let done = false;
              const finish = () => {
                if (done) return;
                done = true;
                window.removeEventListener("scroll", clamp);
                window.removeEventListener("touchstart", finish);
                if (lenis.current) {
                  lenis.current.scrollTo(0, { immediate: true, force: true });
                  lenis.current.start();
                }
                window.scrollTo(0, 0);
              };
              setTimeout(() => {
                doc.style.overflow = prevOverflow;
              }, 150);
              setTimeout(finish, 900);
              window.addEventListener("touchstart", finish, { passive: true });
            });
          }
        },
      });
    }, el);
    return () => ctx.revert();
  }, [lenis]);

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.querySelector(href);
    if (!target) return;
    if (lenis.current) lenis.current.scrollTo(target as HTMLElement, { offset: -24 });
    else target.scrollIntoView();
  };

  return (
    <section ref={sectionRef} id="top" className="grain relative min-h-svh overflow-hidden">
      <HeroScene paused={!inView} staticScene={reduced} />
      {/* Vignette lives in CSS now — the postprocessing composer broke
          the glass transmission buffer. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(115% 90% at 50% 42%, transparent 55%, color-mix(in srgb, var(--background) 82%, transparent) 100%)",
        }}
      />

      {/* STAGE 4 reveal — the artifact mass becomes the living background. */}
      <div
        data-hero-copy
        className="pointer-events-none absolute inset-x-0 bottom-0 px-gutter pb-[9vh] opacity-0"
      >
        <span className="mb-6 inline-block h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden />
        <h1 className="font-display text-hero font-bold uppercase leading-[0.86] tracking-display text-foreground">
          Art<span className="hero-glitch">ificial</span>{" "}
          <span className="ml-[0.6em] inline-block">
            Me<span className="hero-glitch hero-glitch-b">dia</span>
          </span>
        </h1>
        <p className="mt-8 max-w-xl text-lead text-secondary">{hero.descriptor}</p>
        <div className="mt-10 flex items-center gap-4">
          <a
            href="#contact"
            onClick={go("#contact")}
            className="pointer-events-auto bg-(--button-background) px-7 py-4 font-mono text-label uppercase tracking-label text-(--button-foreground) transition-colors duration-300 hover:bg-(--button-hover-background) hover:text-(--button-hover-foreground)"
          >
            {hero.cta}
          </a>
          <a
            href="#work"
            onClick={go("#work")}
            className="pointer-events-auto px-2 py-4 font-mono text-label uppercase tracking-label text-secondary transition-colors duration-200 hover:text-foreground"
          >
            {hero.ctaSecondary} ↓
          </a>
        </div>
      </div>

      {!scrolled && !reduced && (
        <div className="absolute inset-x-0 bottom-10 flex justify-center">
          <span className="animate-pulse font-mono text-label uppercase tracking-label text-dim">
            Scroll for experience
          </span>
        </div>
      )}
    </section>
  );
}

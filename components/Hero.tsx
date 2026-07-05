"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useLenis } from "@/lib/SmoothScroll";
import RevealLines from "@/components/RevealLines";
import HeroCanvas from "@/components/HeroCanvas";
import { hero } from "@/content/site";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const lenis = useLenis();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The headline drifts up slightly faster than the scroll while the
    // canvas stays put — one restrained parallax layer, nothing else moves.
    const ctx = gsap.context(() => {
      gsap.to("[data-hero-type]", {
        yPercent: -14,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.querySelector(href);
    if (!target) return;
    if (lenis.current) lenis.current.scrollTo(target as HTMLElement, { offset: -24 });
    else target.scrollIntoView();
  };

  return (
    <section ref={ref} id="top" className="grain relative flex min-h-svh flex-col justify-end overflow-hidden">
      <HeroCanvas />

      <div data-hero-type className="relative z-10 px-gutter pb-[10vh]">
        <span className="mb-6 inline-block h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden />
        <h1 className="font-display text-hero font-bold uppercase leading-[0.86] tracking-display text-foreground">
          <RevealLines
            as="span"
            immediate
            delay={0.15}
            lines={["Artificial", <span key="m" className="ml-[0.6em] inline-block">Media</span>]}
          />
        </h1>
        <RevealLines
          as="p"
          immediate
          delay={0.5}
          className="mt-8 max-w-xl text-lead text-secondary"
          lines={[hero.descriptor]}
        />
      </div>

      <div className="relative z-10 flex items-center gap-4 border-t border-border px-gutter py-8">
        <a
          href="#contact"
          onClick={go("#contact")}
          className="bg-(--button-background) px-7 py-4 font-mono text-label uppercase tracking-label text-(--button-foreground) transition-colors duration-300 hover:bg-(--button-hover-background) hover:text-(--button-hover-foreground)"
        >
          {hero.cta}
        </a>
        <a
          href="#work"
          onClick={go("#work")}
          className="px-2 py-4 font-mono text-label uppercase tracking-label text-secondary transition-colors duration-200 hover:text-foreground"
        >
          {hero.ctaSecondary} ↓
        </a>
      </div>
    </section>
  );
}

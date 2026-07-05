"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";

type Props = {
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
  lines: ReactNode[];
  className?: string;
  /** Delay in seconds before the reveal starts (after trigger). */
  delay?: number;
  /** Play immediately on mount instead of on scroll into view. */
  immediate?: boolean;
};

/**
 * Masked line reveal — each line slides up out of an overflow-hidden mask,
 * driven by GSAP ScrollTrigger. Falls back to static text with reduced motion.
 */
export default function RevealLines({
  as = "div",
  lines,
  className,
  delay = 0,
  immediate = false,
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(el.querySelectorAll(".reveal-line"), { y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.to(el.querySelectorAll(".reveal-line"), {
        y: 0,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.09,
        delay,
        scrollTrigger: immediate
          ? undefined
          : { trigger: el, start: "top 88%", once: true },
      });
    }, el);

    return () => ctx.revert();
  }, [delay, immediate]);

  const Tag = as as "div";
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={className}>
      {lines.map((line, i) => (
        <span className="reveal-line-mask" key={i}>
          <span className="reveal-line">{line}</span>
        </span>
      ))}
    </Tag>
  );
}

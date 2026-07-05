"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { gsap } from "@/lib/gsap";
import RevealLines from "@/components/RevealLines";
import { work } from "@/content/site";

type Slot = (typeof work.slots)[number];

/* Irregular 12-column editorial placement — no uniform card grid. */
const PLACEMENT = [
  "md:col-start-1 md:col-end-9",
  "md:col-start-9 md:col-end-13 md:mt-40",
  "md:col-start-2 md:col-end-6 md:-mt-16",
  "md:col-start-7 md:col-end-13 md:mt-24",
  "md:col-start-1 md:col-end-6 md:mt-32",
  "md:col-start-6 md:col-end-13 md:mt-64",
];

function Poster({ slot, index }: { slot: Slot; index: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Muted autoplay while in view, once real videos exist.
  useLayoutEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.35 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className="relative w-full overflow-hidden border border-(--poster-border) bg-(--poster-background)"
      style={{ aspectRatio: slot.aspect }}
    >
      {slot.video ? (
        <video
          ref={videoRef}
          src={slot.video}
          poster={slot.poster}
          muted
          playsInline
          loop
          preload="none"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          <span className="absolute left-5 top-5 flex items-center gap-2.5 font-mono text-label uppercase tracking-label text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
            {slot.label}
          </span>
          <span className="absolute bottom-5 right-5 font-mono text-label tracking-label text-dim">
            {slot.aspect.replace(" / ", ":")}
          </span>
        </>
      )}
      <span className="absolute bottom-0 left-0 font-mono text-label text-dim opacity-0">
        {String(index + 1).padStart(2, "0")}
      </span>
    </div>
  );
}

export default function Work() {
  const ref = useRef<HTMLElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Slight scrubbed drift on alternating items — the section's only motion.
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>("[data-work-item]").forEach((item, i) => {
        gsap.to(item, {
          yPercent: i % 2 === 0 ? -5 : 4,
          ease: "none",
          scrollTrigger: { trigger: item, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, []);

  const open = openIndex !== null ? work.slots[openIndex] : null;

  return (
    <section ref={ref} id="work" className="relative px-gutter py-section">
      <div className="mb-20 flex items-end justify-between md:mb-28">
        <RevealLines
          as="h2"
          className="font-display text-h2 font-bold uppercase leading-[0.92] tracking-display text-foreground"
          lines={["Selected", "Work"]}
        />
        <span className="font-mono text-label uppercase tracking-label text-dim">01–06</span>
      </div>

      <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-8 md:gap-y-0">
        {work.slots.map((slot, i) => (
          <motion.button
            key={slot.label}
            type="button"
            data-work-item
            data-cursor="play"
            onClick={() => setOpenIndex(i)}
            whileHover={{ scale: 1.015 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className={`block w-full text-left ${PLACEMENT[i]}`}
          >
            <Poster slot={slot} index={i} />
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-background/90 px-gutter backdrop-blur-sm"
            onClick={() => setOpenIndex(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.97, y: 8 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              {open.video ? (
                // Sound on click-through: lightbox plays with audio.
                <video src={open.video} poster={open.poster} controls autoPlay playsInline className="w-full" />
              ) : (
                <div
                  className="relative flex w-full items-center justify-center border border-(--poster-border) bg-(--poster-background)"
                  style={{ aspectRatio: open.aspect }}
                >
                  <span className="font-mono text-label uppercase tracking-label text-muted">
                    {open.label}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setOpenIndex(null)}
                className="absolute -top-12 right-0 font-mono text-label uppercase tracking-label text-secondary transition-colors duration-200 hover:text-foreground"
              >
                Close ✕
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

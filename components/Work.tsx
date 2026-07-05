"use client";

import { memo, useLayoutEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimation,
  useMotionValue,
  useTransform,
  type LegacyAnimationControls,
} from "motion/react";
import RevealLines from "@/components/RevealLines";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { work } from "@/content/site";

type Slot = (typeof work.slots)[number];

function Poster({ slot }: { slot: Slot }) {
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
          <span className="absolute left-4 top-4 flex items-center gap-2 font-mono text-label uppercase tracking-label text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
            {slot.label}
          </span>
          <span className="absolute bottom-4 right-4 font-mono text-label tracking-label text-dim">
            {slot.aspect.replace(" / ", ":")}
          </span>
        </>
      )}
    </div>
  );
}

/*
 * 3D cylinder carousel — structure adapted from an external component,
 * visual layer fully rewritten to design tokens (posters, borders, mono
 * labels; no external imagery). Drag to spin, click a face to open.
 */
const Carousel = memo(function Carousel({
  onOpen,
  controls,
  active,
}: {
  onOpen: (index: number) => void;
  controls: LegacyAnimationControls;
  active: boolean;
}) {
  const small = useMediaQuery("(max-width: 640px)");
  const cylinderWidth = small ? 1100 : 1900;
  const faceCount = work.slots.length;
  const faceWidth = cylinderWidth / faceCount;
  const radius = cylinderWidth / (2 * Math.PI);
  const rotation = useMotionValue(0);
  const transform = useTransform(rotation, (v) => `rotate3d(0, 1, 0, ${v}deg)`);

  return (
    <div
      className="flex h-full items-center justify-center"
      style={{ perspective: "1100px", transformStyle: "preserve-3d" }}
    >
      <motion.div
        drag={active ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0}
        dragMomentum={false}
        data-cursor="drag"
        className="relative flex h-full origin-center justify-center"
        style={{ transform, rotateY: rotation, width: cylinderWidth, transformStyle: "preserve-3d" }}
        onDrag={(_, info) => active && rotation.set(rotation.get() + info.offset.x * 0.05)}
        onDragEnd={(_, info) =>
          active &&
          controls.start({
            rotateY: rotation.get() + info.velocity.x * 0.05,
            transition: { type: "spring", stiffness: 100, damping: 30, mass: 0.1 },
          })
        }
        animate={controls}
      >
        {work.slots.map((slot, i) => (
          <div
            key={slot.label}
            className="absolute flex h-full origin-center items-center justify-center px-2"
            style={{
              width: `${faceWidth}px`,
              transform: `rotateY(${i * (360 / faceCount)}deg) translateZ(${radius}px)`,
              backfaceVisibility: "hidden",
            }}
          >
            <button
              type="button"
              data-cursor="play"
              onClick={() => onOpen(i)}
              className="block w-full text-left"
            >
              <Poster slot={slot} />
            </button>
          </div>
        ))}
      </motion.div>
    </div>
  );
});

export default function Work() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const controls = useAnimation();

  const openSlot = (i: number) => {
    setOpenIndex(i);
    controls.stop();
  };

  const open = openIndex !== null ? work.slots[openIndex] : null;

  return (
    <section id="work" className="relative overflow-hidden px-gutter py-section">
      <div className="mb-12 flex items-end justify-between md:mb-16">
        <RevealLines
          as="h2"
          className="font-display text-h2 font-bold uppercase leading-[0.92] tracking-display text-foreground"
          lines={["Selected", "Work"]}
        />
        <span className="font-mono text-label uppercase tracking-label text-dim">01–06</span>
      </div>

      <div className="relative h-[24rem] w-full sm:h-[30rem] md:h-[34rem]">
        <Carousel onOpen={openSlot} controls={controls} active={openIndex === null} />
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

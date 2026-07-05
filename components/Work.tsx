"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useTransform,
} from "motion/react";
import RevealLines from "@/components/RevealLines";
import { useLenis } from "@/lib/SmoothScroll";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { work } from "@/content/site";

type Slot = (typeof work.slots)[number];

function Poster({ slot, expanded }: { slot: Slot; expanded: boolean }) {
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
        // Expanded card gets sound and controls; ring cards stay muted loops.
        <video
          ref={videoRef}
          src={slot.video}
          poster={slot.poster}
          muted={!expanded}
          controls={expanded}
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
 * 3D perspective ring (angled faces on a cylinder), rotated by simple
 * mouse movement over the section — no dragging on desktop. Horizontal
 * distance from center sets the spin speed and direction; touch and
 * reduced-motion users spin by drag instead. Clicking a card rotates it
 * to the front and enlarges it in place while the rest dim; clicking it
 * again (or Esc) closes. No routing, no overlays.
 */
const Carousel = memo(function Carousel({
  activeIndex,
  onToggle,
}: {
  activeIndex: number | null;
  onToggle: (index: number) => void;
}) {
  const isScreenSizeSm = useMediaQuery("(max-width: 640px)");
  const finePointer = useMediaQuery("(pointer: fine)");
  const reducedMotion = useReducedMotion();
  const cylinderWidth = isScreenSizeSm ? 1100 : 1800;
  const faceCount = work.slots.length;
  const faceWidth = cylinderWidth / faceCount;
  const radius = cylinderWidth / (2 * Math.PI);
  const rotation = useMotionValue(0);
  const transform = useTransform(
    rotation,
    (value) => `rotate3d(0, 1, 0, ${value}deg)`
  );

  const hoverRotate = finePointer && !reducedMotion;
  const dragRotate = !hoverRotate;
  const idle = activeIndex === null;

  // Expanded card must fit the viewport whole: scale by the limiting
  // dimension (portrait → height, wide → width), capped at 90svh / 90vw.
  // Rendered size at the front of the ring includes the perspective boost
  // (P / (P - radius)), so the scale factor accounts for it.
  const expandScale = (slot: Slot) => {
    const [aw, ah] = slot.aspect.split(" / ").map(Number);
    const boost = 1000 / (1000 - radius);
    const renderedW = (faceWidth - 16) * boost;
    const renderedH = renderedW / (aw / ah);
    return Math.min(
      (0.9 * window.innerWidth) / renderedW,
      (0.9 * window.innerHeight) / renderedH
    );
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const pointerX = useRef(0); // -1 (left edge) .. 1 (right edge)
  const hovering = useRef(false);

  // Hover-driven spin: angular velocity proportional to the pointer's
  // horizontal offset from center, with a small dead zone.
  useAnimationFrame((_, delta) => {
    if (!hoverRotate || !idle || !hovering.current) return;
    const v = pointerX.current;
    if (Math.abs(v) < 0.08) return;
    rotation.set(rotation.get() - v * (delta / 1000) * 55);
  });

  // Opening a card rotates the ring the shortest way to face it front.
  useEffect(() => {
    if (activeIndex === null) return;
    const step = 360 / faceCount;
    const target = -activeIndex * step;
    const current = rotation.get();
    const diff = (((target - current) % 360) + 540) % 360 - 180;
    const anim = animate(rotation, current + diff, {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => anim.stop();
  }, [activeIndex, faceCount, rotation]);

  return (
    <div
      ref={containerRef}
      className="flex h-full items-center justify-center"
      style={{
        perspective: "1000px",
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
      onPointerEnter={() => (hovering.current = true)}
      onPointerLeave={() => (hovering.current = false)}
      onPointerMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        pointerX.current = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      }}
    >
      <motion.div
        drag={dragRotate && idle ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0}
        dragMomentum={false}
        className="relative flex h-full origin-center justify-center"
        style={{
          transform,
          rotateY: rotation,
          width: cylinderWidth,
          transformStyle: "preserve-3d",
        }}
        onDrag={(_, info) =>
          dragRotate && idle && rotation.set(rotation.get() + info.offset.x * 0.05)
        }
      >
        {work.slots.map((slot, i) => {
          const isActive = activeIndex === i;
          const dimmed = activeIndex !== null && !isActive;
          return (
            <div
              key={slot.label}
              className="absolute flex h-full origin-center items-center justify-center p-2"
              style={{
                width: `${faceWidth}px`,
                transform: `rotateY(${i * (360 / faceCount)}deg) translateZ(${radius}px)`,
                zIndex: isActive ? 1 : undefined,
              }}
            >
              <motion.button
                type="button"
                data-cursor={isActive ? "close" : "play"}
                aria-expanded={isActive}
                onClick={() => onToggle(i)}
                className="block w-full"
                animate={{
                  scale: isActive ? expandScale(slot) : 1,
                  opacity: dimmed ? 0.25 : 1,
                }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <Poster slot={slot} expanded={isActive} />
              </motion.button>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
});

export default function Work() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActiveIndex(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Center the ring in the viewport when a card opens so the enlarged
  // card (up to 90svh tall) never leaves the screen.
  const centerRing = () => {
    const rect = ringRef.current?.getBoundingClientRect();
    if (!rect) return;
    const delta = rect.top + rect.height / 2 - window.innerHeight / 2;
    const target = window.scrollY + delta;
    if (lenis.current) lenis.current.scrollTo(target, { duration: 0.55 });
    else window.scrollTo({ top: target, behavior: "smooth" });
  };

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

      <div ref={ringRef} className="relative h-[500px] w-full">
        <Carousel
          activeIndex={activeIndex}
          onToggle={(i) => {
            const next = activeIndex === i ? null : i;
            if (next !== null) centerRing();
            setActiveIndex(next);
          }}
        />
      </div>
    </section>
  );
}

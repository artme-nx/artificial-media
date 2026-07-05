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

/*
 * 3D rotation mechanics kept identical to the source ThreeDPhotoCarousel
 * (perspective ring, angled faces, drag physics, layoutId expand) — only
 * colors, typography and content are rewritten to design tokens.
 */
const duration = 0.15;
const transition = { duration, ease: [0.32, 0.72, 0, 1] as const };
const transitionOverlay = { duration: 0.5, ease: [0.32, 0.72, 0, 1] as const };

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

const Carousel = memo(function Carousel({
  handleClick,
  controls,
  isCarouselActive,
}: {
  handleClick: (slot: Slot, index: number) => void;
  controls: LegacyAnimationControls;
  isCarouselActive: boolean;
}) {
  const isScreenSizeSm = useMediaQuery("(max-width: 640px)");
  const cylinderWidth = isScreenSizeSm ? 1100 : 1800;
  const faceCount = work.slots.length;
  const faceWidth = cylinderWidth / faceCount;
  const radius = cylinderWidth / (2 * Math.PI);
  const rotation = useMotionValue(0);
  const transform = useTransform(
    rotation,
    (value) => `rotate3d(0, 1, 0, ${value}deg)`
  );

  return (
    <div
      className="flex h-full items-center justify-center"
      style={{
        perspective: "1000px",
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
    >
      <motion.div
        drag={isCarouselActive ? "x" : false}
        data-cursor="drag"
        className="relative flex h-full origin-center cursor-grab justify-center active:cursor-grabbing"
        style={{
          transform,
          rotateY: rotation,
          width: cylinderWidth,
          transformStyle: "preserve-3d",
        }}
        onDrag={(_, info) =>
          isCarouselActive && rotation.set(rotation.get() + info.offset.x * 0.05)
        }
        onDragEnd={(_, info) =>
          isCarouselActive &&
          controls.start({
            rotateY: rotation.get() + info.velocity.x * 0.05,
            transition: { type: "spring", stiffness: 100, damping: 30, mass: 0.1 },
          })
        }
        animate={controls}
      >
        {work.slots.map((slot, i) => (
          <motion.div
            key={`key-${slot.label}-${i}`}
            data-cursor="play"
            className="absolute flex h-full origin-center items-center justify-center p-2"
            style={{
              width: `${faceWidth}px`,
              transform: `rotateY(${i * (360 / faceCount)}deg) translateZ(${radius}px)`,
            }}
            onClick={() => handleClick(slot, i)}
          >
            <motion.div
              layoutId={`work-${slot.label}`}
              layout="position"
              className="pointer-events-none w-full"
              initial={{ filter: "blur(4px)" }}
              animate={{ filter: "blur(0px)" }}
              transition={transition}
            >
              <Poster slot={slot} />
            </motion.div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
});

export default function Work() {
  const [activeSlot, setActiveSlot] = useState<Slot | null>(null);
  const [isCarouselActive, setIsCarouselActive] = useState(true);
  const controls = useAnimation();

  const handleClick = (slot: Slot) => {
    setActiveSlot(slot);
    setIsCarouselActive(false);
    controls.stop();
  };

  const handleClose = () => {
    setActiveSlot(null);
    setIsCarouselActive(true);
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

      <motion.div layout className="relative">
        <AnimatePresence mode="sync">
          {activeSlot && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0 }}
              layoutId={`img-container-${activeSlot.label}`}
              layout="position"
              onClick={handleClose}
              className="fixed inset-0 z-[90] m-5 flex items-center justify-center bg-background/95 backdrop-blur-sm md:m-36 lg:mx-[19rem]"
              style={{ willChange: "opacity" }}
              transition={transitionOverlay}
            >
              <motion.div
                layoutId={`work-${activeSlot.label}`}
                className="w-full"
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
                style={{ willChange: "transform" }}
              >
                {activeSlot.video ? (
                  // Sound on click-through: expanded view plays with audio.
                  <video
                    src={activeSlot.video}
                    poster={activeSlot.poster}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-full w-full"
                  />
                ) : (
                  <div
                    className="relative mx-auto flex items-center justify-center border border-(--poster-border) bg-(--poster-background)"
                    style={{
                      aspectRatio: activeSlot.aspect,
                      width: `min(100%, calc(80svh * ${
                        Number(activeSlot.aspect.split(" / ")[0]) /
                        Number(activeSlot.aspect.split(" / ")[1])
                      }))`,
                    }}
                  >
                    <span className="font-mono text-label uppercase tracking-label text-muted">
                      {activeSlot.label}
                    </span>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative h-[500px] w-full overflow-hidden">
          <Carousel
            handleClick={handleClick}
            controls={controls}
            isCarouselActive={isCarouselActive}
          />
        </div>
      </motion.div>
    </section>
  );
}

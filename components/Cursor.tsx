"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

const CURSOR_QUERY = "(pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribeCursorQuery(callback: () => void) {
  const mq = window.matchMedia(CURSOR_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function useCursorEnabled(): boolean {
  return useSyncExternalStore(
    subscribeCursorQuery,
    () => window.matchMedia(CURSOR_QUERY).matches,
    () => false
  );
}

/**
 * Subtle custom cursor: a small dot that swells into a ring over
 * interactive elements. Elements can set data-cursor="play" to show a
 * label inside the ring. Only mounts on fine pointers without
 * reduced-motion; native cursor is hidden via body.has-custom-cursor.
 */
export default function Cursor() {
  const enabled = useCursorEnabled();
  const [label, setLabel] = useState<string | null>(null);
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 900, damping: 70 });
  const sy = useSpring(y, { stiffness: 900, damping: 70 });

  useEffect(() => {
    if (!enabled) return;
    document.body.classList.add("has-custom-cursor");

    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const target = (e.target as HTMLElement).closest<HTMLElement>(
        "a, button, [data-cursor]"
      );
      setHovering(!!target);
      const cursorTag = target?.dataset.cursor;
      setLabel(cursorTag ? cursorTag.charAt(0).toUpperCase() + cursorTag.slice(1) : null);
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.body.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center rounded-full"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{
        width: hovering ? "var(--cursor-hover-size)" : "var(--cursor-size)",
        height: hovering ? "var(--cursor-hover-size)" : "var(--cursor-size)",
        backgroundColor: hovering ? "rgba(237, 237, 233, 0)" : "rgba(237, 237, 233, 1)",
        borderColor: "rgba(237, 237, 233, 0.9)",
        borderWidth: hovering ? 1 : 0,
        opacity: visible ? 1 : 0,
      }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      {label && (
        <span className="font-mono text-label uppercase tracking-label text-foreground">
          {label}
        </span>
      )}
    </motion.div>
  );
}

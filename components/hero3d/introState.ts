/**
 * Shared mutable state between the DOM scroll timeline (GSAP ScrollTrigger
 * in Hero.tsx) and the R3F scene (read per-frame, no React state involved).
 *
 * `progress` is the scrub position of the pinned hero (0..1).
 * The director derives per-stage levels from it each frame:
 *   b1 warm key beam · b2 red laser · b3 green laser · pull camera pullback
 */
export const intro = {
  progress: 0,
  completed: false,
};

export const rig = {
  b1: 0,
  b2: 0,
  b3: 0,
  pull: 0,
  /** Laser presence: full during stages 2-3, dimmed in the final composition. */
  laser: 1,
  /**
   * Shatter envelope: 0 = cube assembled (fragments hidden inside),
   * 1 = fragments blasted wide across the frame. Rises at the burst,
   * falls back as the organism gathers into the cube again.
   */
  burst: 0,
};

/** Smoothstep of `p` across the [a, b] window. */
export function stage(p: number, a: number, b: number) {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

# ARTIFICIAL MEDIA — Design System

Dark editorial, cinematic, work-first. The page behaves like the first shot of a film:
one dominant motion moment per viewport, everything else holds still.

Content source of truth: `../artificial-media-premium-sadrzaj.md` (v2) → mirrored verbatim
in `content/site.ts`. No copy is invented or extended. `[BRACKETED]` values are
intentional visible placeholders.

## Token architecture

Three layers, defined in `design/tokens.json`, generated to `app/tokens.css`,
mapped to Tailwind utilities via `@theme inline` in `app/globals.css`.
**No raw color/size values outside the token files.**

- **Primitive** — raw scales
  - `carbon` 950–700: near-black neutrals (base `#0B0B0C`, not pure black)
  - `signal` 100–600: warm-neutral off-whites and greys for type
  - `rec` 500–900: the single accent — "REC light" red `#E23B2E`, used sparingly
    (dots, indices, hover states, one manifest line)
  - type scale with real contrast: `hero` clamp(3.4–12rem) → `label` 0.6875rem
  - motion durations/easings (`out-expo`, `cine`)
- **Semantic** — `background`, `foreground`, `surface`, `muted/dim/secondary-foreground`,
  `accent`, `border`, `ring`
- **Component** — `nav`, `button`, `poster`, `cursor`

## Typography

- **Display:** Bricolage Grotesque (characterful editorial grotesque) — oversized
  uppercase headlines, tracking `-0.045em`, leading 0.86–0.92
- **Text:** Instrument Sans (quiet)
- **Labels:** IBM Plex Mono — uppercase, tracking `0.22em`, for nav, tags, indices,
  impressum
- Loaded via `next/font/google` (self-hosted, `--font-*` variables)

## Motion architecture (strict separation)

- **Lenis + GSAP ScrollTrigger** own all scroll-driven animation:
  smooth scroll (`lib/SmoothScroll.tsx`), masked line reveals (`components/RevealLines.tsx`),
  hero type parallax, subtle scrubbed drift on work items, services entrance.
- **Motion (framer-motion)** only for UI micro-interactions: custom cursor, menu
  open/close, work-item hover scale, lightbox transitions.
- **Hero:** raw WebGL2 fragment shader (`components/HeroCanvas.tsx`) — volumetric
  off-frame light with drifting haze, carbon base, faint rec-red ember; reacts subtly
  to pointer and scroll. No three.js dependency (bundle stays lean). Software
  rasterizers get a single static frame; `prefers-reduced-motion` and no-WebGL get a
  static CSS gradient.
- `prefers-reduced-motion: reduce` → full static fallback everywhere, no exceptions.

## Layout

Asymmetric, editorial, one dominant moment per viewport. Selected Work presents the
six posters (16:9 / 4:5 / 1:1 / 21:9) on a draggable 3D cylinder carousel — structure
adapted from an external component, skin fully rewritten to tokens (sharp-edged
posters, mono labels, backfaces hidden); click opens the lightbox (video with sound
once real work lands). Sections change rhythm: sticky-heading index list (services),
staggered oversized ghost numerals (process), off-center manifest (studio).

## Quality gates

Lighthouse (desktop, static export): **98 performance / 100 accessibility /
100 best practices / 100 SEO**. All text ≥ 4.5:1 contrast (dim tone `#7E7E76` is the
floor). Semantic HTML, single h1, sequential headings, visible focus states.

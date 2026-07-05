/**
 * All copy comes verbatim from artificial-media-premium-sadrzaj.md (v2).
 * That document is the single source of truth — do not invent or extend copy here.
 * [BRACKETED] values are intentional placeholders awaiting real data.
 */

export const hero = {
  h1: "ARTIFICIAL MEDIA",
  descriptor: "AI-native production studio — commercials, motion, web experiences.",
  cta: "Start a project",
  ctaSecondary: "Selected work",
};

export const work = {
  title: "Selected Work",
  // Slot labels from the content doc. No fabricated project names or clients.
  slots: [
    { label: "[WORK 01]", aspect: "16 / 9" },
    { label: "[WORK 02]", aspect: "4 / 5" },
    { label: "[WORK 03]", aspect: "1 / 1" },
    { label: "[WORK 04]", aspect: "16 / 9" },
    { label: "[WORK 05]", aspect: "4 / 5" },
    { label: "[WORK 06]", aspect: "21 / 9" },
  ] as { label: string; aspect: string; video?: string; poster?: string }[],
};

export const services = {
  title: "What we do",
  items: [
    {
      name: "Commercials & Brand Films",
      text: "Product films, campaign spots and brand films with a cinematographer's eye. Hybrid production — organic shooting where it matters, AI where it multiplies. 4K, every platform, every format.",
    },
    {
      name: "Motion Design",
      text: "Kinetic identities, launch assets and motion systems that make a brand recognizable in the first second — and consistent in every one after.",
    },
    {
      name: "Web Experiences",
      text: "Interactive, 3D and story-driven websites for brands that have outgrown templates. Designed and built in-house. You are looking at one.",
    },
    {
      name: "AI Ambassadors & Virtual Production",
      text: "Persistent AI talent, built and directed for your brand: a face that never reschedules, never ages, and shows up in every campaign exactly as intended.",
    },
  ],
};

export const process = {
  title: "How we work",
  steps: [
    { num: "01", name: "Brief", text: "One call or one email. Same-day reply." },
    { num: "02", name: "Concept", text: "Visual directions in days, not decks in weeks." },
    { num: "03", name: "Production", text: "Fixed quote. Fixed deadline. Revisions built in." },
  ],
};

export const studio = {
  title: "The studio",
  text: "Artificial Media is an AI-native production studio. A small core with a full-scale pipeline: cinematography-first thinking, executed with the most advanced generative tools in production today. That combination compresses months into days — without touching the standard.",
  closing: "Fixed quotes. Fixed deadlines. Work you can judge in one press of play.",
  manifest: [
    "Tools are everywhere. Taste isn't.",
    "The pipeline is new. The craft isn't.",
    "The work carries the argument.",
  ],
};

export const contact = {
  title: "Start a project",
  text: "Tell us what you're building. Same-day reply.",
  // Placeholders — filled in later. Values starting with "[" render as
  // visible placeholders instead of live links.
  email: "[EMAIL]",
  whatsapp: "[BROJ]",
  instagram: "[PROFIL]",
  button: "Start a project",
};

export const footer = {
  copyright: "ARTIFICIAL MEDIA © 2026",
  impressum: "[PUNI NAZIV TVRTKE d.o.o.] · OIB: [OIB] · [OSTALI IMPRESSUM PODACI — daje računovođa]",
  email: "[EMAIL]",
};

export const isPlaceholder = (value: string) => value.startsWith("[");

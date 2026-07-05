/**
 * Scene palette for the hero 3D sequence, derived from the approved
 * style-frame reference (hf_20260705_151231) and the design tokens.
 * WebGL colors can't read CSS custom properties, so they live here —
 * this file is the single source for every color in the scene.
 */
export const scene = {
  background: "#0B0B0C", // = --primitive-color-carbon-950
  fog: "#101014", // reference bg: cold near-black with a blue-grey cast
  paneBase: "#0E0E11", // smoked-glass albedo
  warmEdge: "#FFC98F", // the hot rim on the key pane (reference)
  redEdge: "#FF3B2E", // red accent rims (brand rec-red, brightened for emissive)
  laserRed: "#FF2A1F",
  laserGreen: "#35F06A",
  keyLight: "#FFC98F",
  redFill: "#E23B2E", // = --primitive-color-rec-500
  coldFill: "#5A6478",
} as const;

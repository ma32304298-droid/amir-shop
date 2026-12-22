# Huly-inspired design upgrade (2026-12-22)

Owner asked to study https://huly.io/ and apply the skills/tools behind
its luxury feel to Amir Shop, especially on desktop. Technique
inspiration only: no Huly assets, copy, logo, fonts or code were copied.
Identity stays Amir Shop gold/violet, Arabic RTL, official artwork.

## What Huly actually uses (verified vs inferred)

- Marketing site is Next.js + React: assets under `/_next/static/...`
  and images through `/_next/image` (hero/cta illustrations). The open
  source product (`hcengineering/platform`) is TypeScript + Svelte —
  a different codebase from the marketing site.
- Built by Pixel Point; their case study credits complex/smooth
  animations, and secondary summaries name Next.js + Rive. Tailwind is
  reported by one secondary source, not officially confirmed.
- The famous hero light beam is a short looping MP4 (about 4s), not a
  live WebGL shader. CTA glow pulses on hover.
- Glows around product shots are radial-gradient + blur + opacity
  layers (or baked into artwork); bright color appears as light around
  elements, never as flat fills.
- Scroll feel: moving light lines, floating cards, hover spotlights,
  glowing borders, text brightening mid-viewport (third-party
  observations). No reliable evidence of GSAP/Framer/Lenis/Three.js on
  the marketing site; Rive canvas is the likely interactive layer.
- Fonts: ES Build (headings) + Inter (body), near-black background.
  Neither is an Arabic solution, so Cairo/Inter stay.
- Tilted product shots are largely pre-rendered illustration/image
  assets with masks and fade-outs, not live perspective transforms.

Sources: huly.io, github.com/hcengineering/platform,
pixelpoint.io/case-studies/huly, bolt.new Huly beam analysis.

## Applied to Amir Shop (original implementation)

- `src/index.css` luxury layer 4: one dominant vertical gold/violet
  light pillar (`.huly-beam-core` + blurred halo) landing in a horizon
  glow (`.huly-horizon`), breathing/pulsing via opacity/scale only.
  CSS instead of Huly's MP4: zero download, weak-phone safe, and the
  static light is the fallback. Beam sits between artwork and RTL copy
  on desktop (40%) and at the edge on phones (90%) so it never crosses
  the headline.
- Tilted official-art stage on desktop only (`.huly-stage`, >=1024px):
  PUBG/Free Fire/Netflix official artwork in perspective tiles with
  gold rims and violet glow — Huly's floating product collage, rebuilt
  with our licensed-by-source artwork. Hidden on phones.
- Taller cinematic hero on desktop (640px), unchanged content, CTAs,
  member-only pricing note and coming-soon badge.
- `src/lib/motion-fx.ts`: GSAP scroll reveals (`data-reveal` on
  showcase/sections/how-to-order), pointer parallax on beam + stage
  (hover devices only, quickTo), scroll parallax fading the beam.
  Transform/opacity only; initial hidden state is set by GSAP only
  when motion is allowed, so reduced-motion/no-JS sees final content.
- Existing layers kept: WebGL nebula (lazy/idle, skipped on
  reduced-motion/save-data/2G/weak memory), aurora, holo cards,
  marquee, Embla showcase, assistant, five sections.

## Verification

- typecheck clean, Vitest 54/54, Vite build OK, Playwright 26/26
  (navigation, cards, carousel, assistant, axe, overflow).
- Screenshots inspected: `qa-shots/huly-home-desktop-1440.png`,
  `qa-shots/huly-home-phone-390.png`. First pass had the beam crossing
  the headline; moved and re-shot before delivery.

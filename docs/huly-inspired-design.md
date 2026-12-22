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

## Round 2: Huly palette + 3D depth (2026-12-22)

Owner: "make my site colors like that site, with glows, luxury motion,
3D color gradients and 3D things like luxury sites". Applied as CSS
luxury layer 5 in `src/index.css`: deep blue-black background
(#04060d), electric blue primary, cyan secondary, violet accent;
gold kept only as a small glint (headline gradient tail, step numbers).
Blue light pillar/horizon, blue aurora/sparkles/holo ring, layered
colored card shadows + inset top light, glowing conic gradient rims,
floating depth orbs in the hero, stronger desktop card tilt
(10deg, perspective 800, hover + no-preference only). Reduced-motion
disables orb/beam/aurora animation; phone keeps static light with
dimmer halo. No Huly assets copied.

## Library research + real 3D (2026-12-22, owner: "بدي اشيا 3D",
## latest libraries, phones 128GB+ with good processors)

Checked Dec 2026 sources: three 0.187.0 (MIT), @react-three/fiber
9.8.2 (MIT), drei 10.7.9 (MIT) — minimal scene ~135KB gz vanilla
Three, ~320KB gz with R3F+React; GSAP 3.15.1 (free "no charge"
license, already in project at ^3.15.1), Motion 15 (MIT; project has
framer-motion), Lenis 1.3.32 (MIT, <5KB, smooth scroll — not added:
scroll hijack risk in RTL store), Rive runtime MIT (editor paid
tiers; needs designer asset — not added), Spline (hosted/proprietary
runtime — rejected), Aceternity/Magic UI patterns (already
re-implemented originally in layers 2-5), Embla 8.6 (MIT, in project).

Choice: no new heavy dependency. Real 3D via original canvas
perspective projection (`GlowSphere3D` in heavy-fx.tsx): 700-point
glowing sphere (380 on weaker devices) with depth sorting, two 3D
orbit rings, pointer parallax, lazy/idle mount, 30fps, pauses
off-screen/hidden. Plus CSS 3D glass cube (6 faces, preserve-3d),
tilted official-art stage, GSAP 10deg card tilt. Capability gate:
ON by default on good phones; off only for reduced-motion,
Save-Data, 2G, deviceMemory<2. CSS orbs/beam remain as fallback.
WebGL nebula shader recolored blue/cyan/violet.

# GitHub research — 1,905 projects examined (2026-12-21)

Owner asked for 950+ projects. Method: 57 GitHub API search queries
(32 narrow topic queries + 25 official `topic:` queries), top 100 by
stars each; 2,233 raw results, **1,905 unique** after de-duplication by
`owner/repo`. Each project's name, stars, SPDX licence, description,
language, topics, archived flag and last push were examined
programmatically. Licences: MIT 1,152 + Apache-2.0 131 = 1,283
copy-eligible; no licence 271; NOASSERTION 147; GPL-3.0 80; AGPL 41;
archived 95. Honest limit: top-100-by-stars per query, not all of GitHub.

## Best 30 (all MIT/Apache, React/Vite/Tailwind, RTL, mid-range phone)

magicuidesign/magicui (marquee, border-beam, shimmer), motiondivision/motion,
ibelick/motion-primitives, codeweb-dev/holo-card (3D tilt + rainbow glare),
justin-chu/react-fast-marquee, davidjerleke/embla-carousel (RTL),
nolimits4web/swiper, emilkowalski/sonner (toasts), shadcn-ui/ui,
radix-ui/primitives, tailwindlabs/headlessui, satnaing/shadcn-admin,
vuestorefront/storefront-ui, reliverse/relivator,
abdouh071/perfume-ecommerce-store-dashboard (Arabic RTL luxury reference),
nphivu414/game-store-monorepo-app, karyanayandi/check-ign (player-name
check idea), Blazity/shadcn-chatbot-kit, alibaba/ChatUI,
JamesBrill/react-speech-recognition, miladniroee/ai-rtl-resolver,
MohammadYounes/rtlcss, CAMeL-Lab/camel_tools (Arabic normalisation rules),
tsparticles/tsparticles, glennreyes/react-countup,
vydimitrov/react-countdown-circle-timer, MinJieLiu/react-photo-view,
lucaong/react-minisearch, Gamote/lottie-react, 47vigen/raqam.

## Rejected, and why

- simeydotme/pokemon-cards-css: GPL-3.0 — visual inspiration only.
- No mature MIT game top-up project exists; most top-up repos are
  unlicensed — ideas only.
- Medusa/Saleor: full backends conflicting with Supabase.
- Botpress/Rasa/vercel-chatbot: paid LLM keys or heavy servers.
- WebGL hologram materials: too heavy for mid-range phones; CSS foil wins.
- topic:wallet results are crypto wallets, unrelated to store points.

## Arabic chat research (18 projects opened in depth)

No ready project gives rich natural Arabic small talk that can be copied
safely: arabic-aiml (no licence, early), chatterbot-corpus BSD but no
Arabic, Hassaniya-GPT CC BY-NC, Alexandria non-commercial, empathetic
chatbots heavy/translated. Best patterns taken: hierarchical intents
(small-talk-rasa), dialect synonym reduction (AIML srai), Arabic
normalisation rules (shamy-arabic-nlp MIT, CAMeL Tools MIT), store
routing without guessing (rafiq pattern). All Arabic replies in
`src/lib/assistant.ts` are original text.

## Applied from this research (2026-12-21)

1. Clickable offers/sections marquee with real content (Magic UI /
   react-fast-marquee pattern, original CSS); fixed direction bug that
   pushed content off-screen leaving an empty strip.
2. Holographic foil drift over official artwork on home sections, games
   and catalog cards (holo-card pattern, original CSS, reduced-motion
   respected, transform/opacity/background-position only).
3. "How ordering works" three-step luxury strip.
4. Assistant: laughter/emoji/random-talk natural fallback, ~20 new
   small-talk intents (age, favourite, hungry, sleepy, angry, wow,
   agree/disagree, yes/no/maybe/don't-know, story, poem, football,
   advice, insult handling, name, thinking), simple maths, honest
   general-question replies — never a dead-end "unavailable".

## Heavy-but-smart layer (owner: "add strong features even if heavy")

Applied 2026-12-21 in `src/components/heavy-fx.tsx` (original code, no
new dependency): WebGL nebula hero shader (Paper Shaders / tsParticles
pattern) lazy after idle, pauses off-screen/hidden tab, capped
resolution and 30fps, skipped for reduced-motion/Save-Data/2g/low
memory with CSS aurora fallback; gold confetti burst on order success
(canvas-confetti pattern, dynamic import only at success); Embla
luxury showcase carousel (MIT, already installed) auto-advancing only
while visible, pausing on hover/touch/focus.

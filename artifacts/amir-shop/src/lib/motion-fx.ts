
/**
 * Luxury motion layer (GSAP official skills principles):
 * transform/opacity only, stagger timelines, quickTo for pointer glare,
 * gsap.matchMedia for reduced-motion. Returns a cleanup function.
 */
export function initHomeMotion(root: HTMLElement): () => void {
  let cleanup: (() => void) | undefined;
  let cancelled = false;
  // Lazy-load GSAP after first paint so it never delays content or taps.
  import('gsap').then(({ default: gsap }) => {
    if (cancelled) return;
    cleanup = run(gsap, root);
  }).catch(() => { /* motion is progressive enhancement only */ });
  return () => { cancelled = true; cleanup?.(); };
}

function run(gsap: typeof import('gsap').default, root: HTMLElement): () => void {
  const mm = gsap.matchMedia();
  const ctx = gsap.context(() => {
    mm.add(
      {
        reduce: '(prefers-reduced-motion: reduce)',
        ok: '(prefers-reduced-motion: no-preference)',
      },
      (context) => {
        if (context.conditions?.reduce) return;
        const mmCleanups: Array<() => void> = []; // final state immediately

        // Hero artwork: slow cinematic settle (scale only, compositor-friendly)
        gsap.fromTo(
          '[data-gsap="hero-art"]',
          { scale: 1.08 },
          { scale: 1, duration: 2.4, ease: 'power2.out' },
        );
        // Floating auto-topup badge: gentle yoyo float
        gsap.to('[data-gsap="hero-badge"]', {
          y: -8, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1,
        });
        // Section cards: staggered cinematic rise on scroll into view
        const sectionCards = gsap.utils.toArray<HTMLElement>('[data-gsap="section-card"]');
        if (sectionCards.length && 'IntersectionObserver' in window) {
          gsap.set(sectionCards, { opacity: 0, y: 34, scale: 0.97 });
          const sectionIo = new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting)) {
                gsap.to(sectionCards, {
                  opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power3.out', stagger: 0.1,
                });
                sectionIo.disconnect();
              }
            },
            { threshold: 0.12 },
          );
          sectionIo.observe(sectionCards[0]);
        }

        // Huly-inspired scroll reveals: sections rise with a soft blur-free
        // settle, once, transform/opacity only.
        const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal]', root);
        if (reveals.length && 'IntersectionObserver' in window) {
          reveals.forEach((el) => {
            gsap.set(el, { opacity: 0, y: 44 });
            const io = new IntersectionObserver(([e]) => {
              if (!e.isIntersecting) return;
              gsap.to(el, { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out' });
              io.disconnect();
            }, { threshold: 0.08 });
            io.observe(el);
          });
        }
        // Light pillar + tilted stage parallax (desktop pointer + scroll).
        const beam = root.querySelector<HTMLElement>('[data-huly-beam]');
        const stage = root.querySelector<HTMLElement>('[data-huly-stage]');
        const hero = root.querySelector<HTMLElement>('[data-huly-hero]');
        if (hero && (beam || stage) && window.matchMedia('(hover: hover)').matches) {
          const beamX = beam ? gsap.quickTo(beam, 'x', { duration: 0.7, ease: 'power3' }) : undefined;
          const stageX = stage ? gsap.quickTo(stage, 'x', { duration: 0.8, ease: 'power3' }) : undefined;
          const stageY = stage ? gsap.quickTo(stage, 'y', { duration: 0.8, ease: 'power3' }) : undefined;
          const onHeroMove = (e: PointerEvent) => {
            const r = hero.getBoundingClientRect();
            const dx = (e.clientX - r.left) / r.width - 0.5;
            const dy = (e.clientY - r.top) / r.height - 0.5;
            beamX?.(dx * 26); stageX?.(dx * -16); stageY?.(dy * -10);
          };
          hero.addEventListener('pointermove', onHeroMove, { passive: true });
          mmCleanups.push(() => hero.removeEventListener('pointermove', onHeroMove));
        }
        if (beam && 'IntersectionObserver' in window) {
          let ticking = false;
          const onScroll = () => {
            if (ticking) return; ticking = true;
            requestAnimationFrame(() => {
              const y = Math.min(window.scrollY, 700);
              gsap.set(beam, { y: y * 0.12, opacity: 1 - y / 1400 });
              ticking = false;
            });
          };
          window.addEventListener('scroll', onScroll, { passive: true });
          // cleanup registered below via context revert of listeners is not
          // automatic; remove on matchMedia revert through a one-shot hook.
          mmCleanups.push(() => window.removeEventListener('scroll', onScroll));
        }
        // Feature strip: staggered rise when scrolled into view
        const features = gsap.utils.toArray<HTMLElement>('[data-gsap="feature"]');
        if (features.length && 'IntersectionObserver' in window) {
          gsap.set(features, { opacity: 0, y: 18 });
          const io = new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting)) {
                gsap.to(features, {
                  opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08,
                });
                io.disconnect();
              }
            },
            { threshold: 0.2 },
          );
          io.observe(features[0]);
        }
        return () => mmCleanups.forEach((fn) => fn());
      },
      root,
    );

    const cleanups: Array<() => void> = [];
    // Pause hero CSS layers while the hero is off-screen (phone battery/GPU).
    const heroArt = root.querySelector<HTMLElement>('[data-gsap="hero-art"]');
    const heroBox = heroArt?.parentElement;
    if (heroBox && 'IntersectionObserver' in window) {
      const heroIo = new IntersectionObserver(
        ([entry]) => heroBox.classList.toggle('fx-paused', !entry.isIntersecting),
        { threshold: 0.02 },
      );
      heroIo.observe(heroBox);
      cleanups.push(() => { heroIo.disconnect(); heroBox.classList.remove('fx-paused'); });
    }
    // Card glare (React Bits spotlight style): pointer-tracked CSS vars via quickTo
    const cards = gsap.utils.toArray<HTMLElement>('.t-card, .holo-card', root);
    if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
      cards.forEach((card) => {
        const xTo = gsap.quickTo(card, '--glare-x', { duration: 0.35, ease: 'power3' });
        const yTo = gsap.quickTo(card, '--glare-y', { duration: 0.35, ease: 'power3' });
        const onMove = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          xTo(((e.clientX - r.left) / r.width) * 100);
          yTo(((e.clientY - r.top) / r.height) * 100);
        };
        card.addEventListener('pointermove', onMove);
        cleanups.push(() => card.removeEventListener('pointermove', onMove));
      });
    }
    if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
      gsap.utils.toArray<HTMLElement>('.holo-card', root).forEach((card) => {
        gsap.set(card, { transformPerspective: 800 });
        const rxTo = gsap.quickTo(card, 'rotationX', { duration: 0.5, ease: 'power3' });
        const ryTo = gsap.quickTo(card, 'rotationY', { duration: 0.5, ease: 'power3' });
        const onMove = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          ryTo(((e.clientX - r.left) / r.width - 0.5) * 10);
          rxTo(-((e.clientY - r.top) / r.height - 0.5) * 10);
        };
        const onLeave = () => { rxTo(0); ryTo(0); };
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerleave', onLeave);
        cleanups.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
        });
      });
    }
    return () => cleanups.forEach((fn) => fn());
  }, root);

  return () => {
    mm.revert();
    ctx.revert();
  };
}

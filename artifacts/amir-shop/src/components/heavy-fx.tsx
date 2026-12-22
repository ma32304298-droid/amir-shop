import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Heavy-but-smart luxury layer (owner request 2026-12-21: "add strong,
 * distinctive features even if heavy"). Patterns studied in the 1,905
 * project research: Paper Shaders / WebGL hero backgrounds, tsParticles,
 * canvas-confetti (MIT), Embla carousel (MIT, already a dependency).
 * All code here is original; no library code copied, no new dependency.
 *
 * Cost control so customers are not hurt:
 * - WebGL shader mounts lazily after idle, only when the hero is on
 *   screen; it pauses off-screen and when the tab is hidden.
 * - Skipped entirely for prefers-reduced-motion, Save-Data, slow
 *   connections (2g), very low device memory, or no WebGL — the CSS
 *   aurora/sparkles underneath remain as the light fallback.
 * - Render resolution capped (0.6x, max 900px wide), 30fps cap.
 * - Confetti is a one-shot canvas burst on order success only.
 * - Carousel auto-advances only while visible, pauses on touch/hover.
 */

function heavyFxAllowed() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (nav.connection?.effectiveType && /2g/.test(nav.connection.effectiveType)) return false;
  if (nav.deviceMemory && nav.deviceMemory < 2) return false;
  return true;
}

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FRAG = `
precision mediump float;
uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse;
float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 q){
  vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 q){
  float v=0., a=.5;
  for(int i=0;i<5;i++){ v+=a*noise(q); q=q*2.03+vec2(17.3,9.1); a*=.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 q = uv; q.x *= u_res.x/u_res.y;
  float t = u_time*0.045;
  vec2 warp = vec2(fbm(q*2.2+t), fbm(q*2.2-t+5.2));
  float n = fbm(q*2.6 + warp*1.6 + t*0.7);
  float glow = smoothstep(.45,.95,n);
  vec3 deep = vec3(.004,.012,.045);
  vec3 violet = vec3(.28,.16,.78);
  vec3 gold = vec3(.10,.55,1.0);
  vec3 col = deep + violet*glow*.55 + gold*pow(glow,3.0)*.55;
  vec2 m = u_mouse; m.x *= u_res.x/u_res.y;
  col += gold * .18 * exp(-6.0*length(q-m));
  float stars = step(.9985, hash(floor(gl_FragCoord.xy/2.0)));
  col += vec3(.75,.9,1.)*stars*(.35+.35*sin(u_time*2.0+hash(floor(gl_FragCoord.xy))*40.));
  float vig = smoothstep(1.25,.35,length(uv-vec2(.5,.45)));
  gl_FragColor = vec4(col*vig, .82);
}`;

/** WebGL nebula hero backdrop. Renders nothing when not allowed. */
export function HeroShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!heavyFxAllowed()) return;
    const start = () => setActive(true);
    const idle = window.setTimeout(start, 900);
    return () => window.clearTimeout(idle);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let raf = 0;
    let visible = true;
    let last = 0;
    const mouse = { x: 0.72, y: 0.55 };
    const t0 = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(0.6, 900 / Math.max(rect.width, 1));
      canvas.width = Math.max(2, Math.floor(rect.width * scale));
      canvas.height = Math.max(2, Math.floor(rect.height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || now - last < 33) return;
      last = now;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 });
    io.observe(canvas);
    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) / rect.width;
      mouse.y = 1 - (e.clientY - rect.top) / rect.height;
    };
    canvas.parentElement?.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.parentElement?.removeEventListener('pointermove', onPointer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      data-testid="hero-shader"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
    />
  );
}

/** One-shot gold confetti burst (canvas-confetti pattern, original code). */
export function fireGoldConfetti() {
  if (!heavyFxAllowed()) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#f0d48c', '#c6a15b', '#fff3cf', '#7c5cff', '#5eead4'];
  const parts = Array.from({ length: 140 }, () => ({
    x: window.innerWidth / 2 + (Math.random() - 0.5) * window.innerWidth * 0.5,
    y: window.innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 9 - 4,
    size: 5 + Math.random() * 7,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
    circle: Math.random() < 0.35,
  }));
  const start = performance.now();
  const tick = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of parts) {
      p.vy += 0.22;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 2600);
      ctx.fillStyle = p.color;
      if (p.circle) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    if (elapsed < 2800) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}

const showcase = [
  { href: '/games', title: 'شحن الألعاب', desc: 'ببجي • فري فاير • إي فوتبول • FC Mobile', image: 'official/pubg-mobile.webp' },
  { href: '/games', title: 'ألعاب أكثر', desc: 'موبايل ليجندز • روبلوكس • كلاش • براول ستارز', image: 'official/mobile-legends.webp' },
  { href: '/apps', title: 'بث وموسيقى', desc: 'نتفليكس • شاهد • سبوتيفاي', image: 'official/shahid.webp' },
  { href: '/apps', title: 'ذكاء اصطناعي', desc: 'ChatGPT • Claude • Google AI', image: 'official/chatgpt.webp' },
  { href: '/offers', title: 'العروض', desc: 'عروض المتجر المعتمدة فور إطلاقها', image: 'official/free-fire.webp' },
];

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

/** Luxury auto-playing showcase carousel (Embla, MIT — already installed).
 *  Auto-advance only while on screen; pauses on hover/touch/focus. */
export function ShowcaseCarousel() {
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, direction: 'rtl', align: 'center' });
  const rootRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    embla.on('select', onSelect);
    onSelect();
    return () => { embla.off('select', onSelect); };
  }, [embla]);

  useEffect(() => {
    if (!embla || !rootRef.current || !heavyFxAllowed()) return;
    let timer = 0;
    let visible = false;
    let held = false;
    const root = rootRef.current;
    const step = () => { if (visible && !held && !document.hidden) embla.scrollNext(); };
    timer = window.setInterval(step, 4200);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.25 });
    io.observe(root);
    const hold = () => { held = true; };
    const release = () => { held = false; };
    root.addEventListener('pointerdown', hold);
    root.addEventListener('pointerup', release);
    root.addEventListener('mouseenter', hold);
    root.addEventListener('mouseleave', release);
    root.addEventListener('focusin', hold);
    root.addEventListener('focusout', release);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
      root.removeEventListener('pointerdown', hold);
      root.removeEventListener('pointerup', release);
      root.removeEventListener('mouseenter', hold);
      root.removeEventListener('mouseleave', release);
      root.removeEventListener('focusin', hold);
      root.removeEventListener('focusout', release);
    };
  }, [embla]);

  return (
    <div ref={rootRef} className="relative" data-testid="showcase-carousel">
      <div ref={emblaRef} className="overflow-hidden rounded-[1.6rem]">
        <div className="flex">
          {showcase.map((slide) => (
            <div key={slide.title} className="min-w-0 flex-[0_0_100%] sm:flex-[0_0_72%] sm:ps-4">
              <article className="holo-card group relative overflow-hidden rounded-[1.6rem] border border-[#c6a15b]/30 shadow-[0_24px_60px_rgba(0,0,0,.55)]">
                <div className="relative aspect-[16/8] overflow-hidden sm:aspect-[16/7]">
                  <img src={asset(slide.image)} alt="" aria-hidden="true" loading="lazy" decoding="async"
                    className="lux-kenburns h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent" />
                  <div className="holo-foil" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5 sm:p-7">
                    <span>
                      <span className="block text-xl font-black text-white drop-shadow sm:text-2xl">{slide.title}</span>
                      <span className="mt-1 block text-xs font-semibold text-white/75">{slide.desc}</span>
                    </span>
                    <Link href={slide.href}
                      className="lux-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-6 py-3 text-xs font-black text-[#17130b] shadow-[0_10px_30px_rgba(198,161,91,.45)] transition hover:brightness-110">
                      افتح القسم<ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-3">
        <button type="button" aria-label="الشريحة السابقة" onClick={() => embla?.scrollPrev()}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#c6a15b]/40 bg-black/50 text-[#e6ca83] transition hover:bg-[#c6a15b]/15">
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="flex gap-1.5" aria-hidden="true">
          {showcase.map((slide, i) => (
            <span key={slide.title}
              className={`h-1.5 rounded-full transition-all ${i === selected ? 'w-6 bg-[#e6ca83]' : 'w-1.5 bg-white/25'}`} />
          ))}
        </span>
        <button type="button" aria-label="الشريحة التالية" onClick={() => embla?.scrollNext()}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#c6a15b]/40 bg-black/50 text-[#e6ca83] transition hover:bg-[#c6a15b]/15">
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Real 3D glowing point-sphere + orbit rings (original canvas code,
 * perspective projection with depth-sorted points). Chosen over
 * Three.js/R3F (~135-320KB gz) for a single decorative object: this is
 * a few KB, lazy/idle-mounted, 30fps, pauses off-screen/hidden.
 * Capability gate: on by default for good phones (owner: 128GB+,
 * good processors); off only for reduced-motion, Save-Data, 2G, or
 * very low memory. Point count scales with deviceMemory/cores.
 * CSS .depth-orb fallback remains underneath when canvas is off.
 */
export function GlowSphere3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!heavyFxAllowed()) return;
    const idle = window.setTimeout(() => setActive(true), 500);
    return () => window.clearTimeout(idle);
  }, []);
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const strong = (nav.deviceMemory ?? 4) >= 4 && (navigator.hardwareConcurrency ?? 4) >= 4;
    const N = strong ? 700 : 380;
    const pts = Array.from({ length: N }, (_, i) => {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = i * 2.399963; // golden angle
      return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });
    let raf = 0, visible = true, last = 0;
    let mx = 0, my = 0, tx = 0, ty = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(2, rect.width * dpr);
      canvas.height = Math.max(2, rect.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 });
    io.observe(canvas);
    const onPointer = (e: PointerEvent) => {
      const r = canvas.parentElement?.getBoundingClientRect();
      if (!r) return;
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.9;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.6;
    };
    canvas.parentElement?.addEventListener('pointermove', onPointer, { passive: true });
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || now - last < 33) return;
      last = now;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      const t = (now - t0) / 1000;
      const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
      const R = Math.min(W, H) * 0.34;
      ctx.clearRect(0, 0, W, H);
      const ay = t * 0.35 + mx, ax = 0.42 + my + Math.sin(t * 0.4) * 0.08;
      const cyA = Math.cos(ay), syA = Math.sin(ay), cxA = Math.cos(ax), sxA = Math.sin(ax);
      const proj = pts.map((p) => {
        const x1 = p.x * cyA + p.z * syA;
        const z1 = -p.x * syA + p.z * cyA;
        const y2 = p.y * cxA - z1 * sxA;
        const z2 = p.y * sxA + z1 * cxA;
        const s = 2.6 / (2.6 + z2);
        return { sx: cx + x1 * R * s, sy: cy + y2 * R * s, z: z2, s };
      }).sort((a, b) => b.z - a.z);
      for (const q of proj) {
        const depth = (1 - (q.z + 1) / 2);
        const size = (0.8 + depth * 2.1) * (W / 300);
        ctx.beginPath();
        ctx.arc(q.sx, q.sy, Math.max(0.6, size), 0, Math.PI * 2);
        ctx.fillStyle = depth > 0.72
          ? `rgba(186,230,253,${0.35 + depth * 0.6})`
          : depth > 0.45
            ? `rgba(56,189,248,${0.25 + depth * 0.55})`
            : `rgba(124,92,255,${0.18 + depth * 0.4})`;
        ctx.fill();
      }
      // Orbit rings in 3D (tilted ellipses rotating with the sphere)
      for (const [tilt, col, rad] of [[0.9, 'rgba(56,189,248,', 1.45], [-0.5, 'rgba(167,139,250,', 1.62]] as const) {
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2 + t * 0.25;
          const x1 = Math.cos(a) * rad, z1 = Math.sin(a) * rad;
          const y2 = -z1 * Math.sin(tilt) * 0.42, z2 = z1 * Math.cos(tilt);
          const s = 2.6 / (2.6 + z2 * 0.55);
          const px = cx + x1 * R * s, py = cy + y2 * R * s;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `${col}0.55)`;
        ctx.lineWidth = Math.max(1, W / 260);
        ctx.shadowColor = `${col}0.8)`;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      // Core glow
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
      g.addColorStop(0, 'rgba(125,211,252,0.20)');
      g.addColorStop(0.55, 'rgba(37,99,255,0.10)');
      g.addColorStop(1, 'rgba(37,99,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2); ctx.fill();
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      canvas.parentElement?.removeEventListener('pointermove', onPointer);
    };
  }, [active]);
  if (!active) return null;
  return <canvas ref={canvasRef} data-testid="glow-sphere-3d" aria-hidden="true"
    className="glow-sphere-3d pointer-events-none absolute z-[2] mix-blend-screen" />;
}

'use client';

import { useEffect, useRef } from 'react';
import styles from './Hero.module.css';

// Chocolate chip cookie over the hero logo: 4 rapid chomps (animated SVG mask, timed in CSS)
// eat it completely. Each chomp throws crumbs onto a canvas "floor" at the bottom of the
// viewport; the first scroll knocks them off-screen.

const C = 100; // viewBox center
const R = 93; // cookie radius
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}; // deterministic 0..1 (SSR-safe)
const f = (n: number) => +n.toFixed(1);

// Lumpy closed shape: quadratic curves through midpoints of jittered points
function blob(cx: number, cy: number, r: number, n: number, seed: number, jitter: number) {
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rand(seed + i) - 0.5) * jitter);
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
  const mid = (a: number[], b: number[]) => `${f((a[0] + b[0]) / 2)},${f((a[1] + b[1]) / 2)}`;
  return `M${mid(p[n - 1], p[0])}` + p.map((q, i) => ` Q${f(q[0])},${f(q[1])} ${mid(q, p[(i + 1) % n])}`).join('') + 'Z';
}

const OUTLINE = blob(C, C, R, 30, 1, 0.05);
const CHIPS = [
  [68, 58, 9], [116, 50, 8], [150, 88, 9], [92, 96, 11], [56, 118, 8], [128, 130, 10],
  [96, 154, 8], [152, 140, 7], [38, 86, 7], [114, 78, 6], [78, 138, 7], [140, 62, 5],
  [72, 82, 5], [166, 112, 6], [44, 142, 5], [120, 170, 6],
].map(([x, y, r], i) => ({ x, y, r, d: blob(x, y, r, 7, 50 + i * 9, 0.5) }));
const SPECKS = Array.from({ length: 40 }, (_, i) => {
  const a = rand(200 + i) * Math.PI * 2;
  const d = Math.sqrt(rand(300 + i)) * 84;
  return { x: f(C + d * Math.cos(a)), y: f(C + d * Math.sin(a)), r: f(0.6 + rand(400 + i) * 1.4), light: i % 3 !== 0 };
});
const CRACKS = Array.from({ length: 6 }, (_, i) => {
  let a = rand(500 + i) * Math.PI * 2;
  let d = 25 + rand(600 + i) * 50;
  let x = C + d * Math.cos(a);
  let y = C + d * Math.sin(a);
  let path = `M${f(x)},${f(y)}`;
  for (let s = 0; s < 3; s++) {
    a += (rand(700 + i * 3 + s) - 0.5) * 1.6;
    d = 6 + rand(800 + i * 3 + s) * 8;
    x += d * Math.cos(a);
    y += d * Math.sin(a);
    path += ` L${f(x)},${f(y)}`;
  }
  return path;
});

// Chomps: mouth center/radius in viewBox units; delays must match cookieLife in Hero.module.css.
// The last is a giant gulp that covers whatever is left.
const BITES = [
  { x: 200, y: 80, r: 70, t: 0.9 },
  { x: 0, y: 125, r: 70, t: 1.1 },
  { x: 95, y: 0, r: 72, t: 1.3 },
  { x: 100, y: 130, r: 150, t: 1.5 },
];
const teeth = (b: (typeof BITES)[number]) => {
  const n = 22;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: f(b.x + b.r * Math.cos(a)), y: f(b.y + b.r * Math.sin(a)), r: f(b.r * 0.15) };
  });
};

// ---- Crumb physics (canvas) ----
const DOUGH = ['#D99A55', '#C4843F', '#E8B676', '#B5712F'];
const G = 1800; // px/s²

interface Crumb {
  x: number; y: number; vx: number; vy: number; a: number; vr: number;
  r: number; color: string; pts: number[][]; rest: boolean;
}

function crumbFall(svg: SVGSVGElement) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;

  let w = 0, h = 0, raf = 0, last = 0, floor = true;
  let crumbs: Crumb[] = [];
  let pile = new Float32Array(0); // pile height per 4px column

  const size = () => {
    const dpr = Math.min(devicePixelRatio, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pile = new Float32Array(Math.ceil(w / 4) + 1);
  };
  size();

  const pileAt = (x: number, r: number) => {
    let m = 0;
    for (let i = Math.max(0, Math.floor((x - r * 0.6) / 4)); i <= Math.min(pile.length - 1, (x + r * 0.6) / 4); i++) m = Math.max(m, pile[i]);
    return m;
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(61,37,18,.25)';
    ctx.lineWidth = 0.8;
    for (const c of crumbs) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.a);
      // rounded lump: curves through midpoints
      const p = c.pts;
      const n = p.length;
      ctx.beginPath();
      ctx.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
      for (let i = 0; i < n; i++) {
        const q = p[(i + 1) % n];
        ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2);
      }
      ctx.fillStyle = c.color;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  };

  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    let moving = false;
    for (const c of crumbs) {
      if (c.rest) continue;
      moving = true;
      c.vy += G * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.a += c.vr * dt;
      if (c.x < c.r || c.x > w - c.r) {
        c.x = Math.min(Math.max(c.x, c.r), w - c.r);
        c.vx *= -0.5;
      }
      if (!floor || c.vy < 0) continue;
      const base = pileAt(c.x, c.r);
      const top = h - base;
      if (c.y + c.r * 0.55 < top) continue;
      c.y = top - c.r * 0.55;
      if (c.vy > 260) {
        // bounce
        c.vy *= -0.32;
        c.vx *= 0.6;
        c.vr *= 0.5;
        continue;
      }
      // slide off a steep pile, else come to rest
      const l = pileAt(c.x - c.r * 2, c.r);
      const r = pileAt(c.x + c.r * 2, c.r);
      if (base - Math.min(l, r) > c.r * 1.2) {
        c.vx = l < r ? -90 : 90;
        c.vy = 0;
        continue;
      }
      c.rest = true;
      c.vx = c.vy = c.vr = 0;
      for (let i = Math.max(0, Math.floor((c.x - c.r) / 4)); i <= Math.min(pile.length - 1, (c.x + c.r) / 4); i++) {
        pile[i] = Math.max(pile[i], base + c.r * 1.1);
      }
    }
    crumbs = crumbs.filter((c) => c.y - c.r < h + 10);
    draw();
    raf = moving && crumbs.length ? requestAnimationFrame(step) : 0;
    if (!floor && !crumbs.length) dispose();
  };

  const run = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  };

  // Throw crumbs from chomp i (viewBox coords → screen)
  const spawn = (i: number) => {
    const box = svg.getBoundingClientRect();
    const s = box.width / 200;
    const b = BITES[i];
    const final = i === BITES.length - 1;
    const count = final ? 45 : 16;
    for (let n = 0, tries = 0; n < count && tries < 400; tries++) {
      // edge of the bite inside the cookie, or anywhere in the cookie for the final gulp
      const a = Math.random() * Math.PI * 2;
      const d = final ? Math.sqrt(Math.random()) * 88 : b.r;
      const px = (final ? C : b.x) + d * Math.cos(a);
      const py = (final ? C : b.y) + d * Math.sin(a);
      if (Math.hypot(px - C, py - C) > 88) continue;
      n++;
      let r = (1.2 + Math.random() * 2.3) * s;
      if (final && Math.random() < 0.15) r *= 1.6;
      const sx = box.left + px * s;
      const sy = box.top + py * s;
      crumbs.push({
        x: sx, y: sy,
        vx: (Math.random() - 0.5) * 220 + (sx - (box.left + box.width / 2)) * 0.6,
        vy: -(200 + Math.random() * 450),
        a: Math.random() * 6.28, vr: (Math.random() - 0.5) * 10,
        r,
        color: Math.random() < 0.22 ? '#3D2512' : DOUGH[Math.floor(Math.random() * DOUGH.length)],
        pts: Array.from({ length: 7 }, (_, k) => {
          const ang = (k / 7) * Math.PI * 2;
          const rr = r * (0.75 + Math.random() * 0.55);
          return [rr * Math.cos(ang), rr * Math.sin(ang)];
        }),
        rest: false,
      });
    }
    run();
  };

  // First scroll (or resize): crumbs hop and fall out of view
  const knock = () => {
    if (!floor) return;
    floor = false;
    for (const c of crumbs) {
      c.rest = false;
      c.vy = -(120 + Math.random() * 220);
      c.vx = (Math.random() - 0.5) * 120;
      c.vr = (Math.random() - 0.5) * 8;
    }
    if (crumbs.length) run();
    else dispose();
  };

  const dispose = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    removeEventListener('scroll', knock);
    removeEventListener('resize', knock);
    canvas.remove();
  };

  addEventListener('scroll', knock, { passive: true });
  addEventListener('resize', knock);
  return { spawn, dispose };
}

export default function HeroCookie() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const crumbs = crumbFall(svg);
    const bites = [...svg.querySelectorAll<SVGGElement>('[data-chomp]')];

    const onStart = (e: AnimationEvent) => {
      const i = bites.indexOf(e.target as SVGGElement);
      if (i >= 0) crumbs.spawn(i);
    };
    svg.addEventListener('animationstart', onStart);
    // Chomps that already happened before hydration still drop their crumbs
    bites.forEach((el, i) => {
      const t = el.getAnimations()[0]?.currentTime;
      if (typeof t === 'number' && t >= BITES[i].t * 1000) crumbs.spawn(i);
    });

    return () => {
      svg.removeEventListener('animationstart', onStart);
      crumbs.dispose();
    };
  }, []);

  return (
    <svg ref={ref} className={styles.cookie} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="pp-dough" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#F4C688" />
          <stop offset="60%" stopColor="#E0A35C" />
          <stop offset="88%" stopColor="#C4843F" />
          <stop offset="100%" stopColor="#9E5A25" />
        </radialGradient>
        {/* bumpy baked surface: noise → lighting, multiplied onto the dough */}
        <filter id="pp-tex" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="4" seed="7" result="noise" />
          <feDiffuseLighting in="noise" surfaceScale="3" lightingColor="#fff" result="light">
            <feDistantLight azimuth="235" elevation="52" />
          </feDiffuseLighting>
          <feComposite in="light" in2="SourceAlpha" operator="in" result="lit" />
          <feBlend in="SourceGraphic" in2="lit" mode="multiply" />
        </filter>
        <mask id="pp-bites">
          <rect width="200" height="200" fill="#fff" />
          {BITES.map((b, i) => (
            <g key={i} data-chomp={i} className={styles.bite} style={{ animationDelay: `${b.t}s` }}>
              <circle cx={b.x} cy={b.y} r={b.r} fill="#000" />
              {teeth(b).map((t, j) => (
                <circle key={j} cx={t.x} cy={t.y} r={t.r} fill="#000" />
              ))}
            </g>
          ))}
        </mask>
      </defs>

      <g mask="url(#pp-bites)">
        <path d={OUTLINE} fill="url(#pp-dough)" filter="url(#pp-tex)" />
        <path d={OUTLINE} fill="none" stroke="#8A4A1F" strokeOpacity="0.35" strokeWidth="3" />
        {CRACKS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#8A4A1F" strokeOpacity="0.35" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {SPECKS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.light ? '#F8DDAE' : '#9A5524'} opacity={0.7} />
        ))}
        {CHIPS.map((c, i) => (
          <g key={i}>
            <path d={c.d} fill="#3D2512" />
            <ellipse cx={f(c.x - c.r * 0.3)} cy={f(c.y - c.r * 0.35)} rx={f(c.r * 0.35)} ry={f(c.r * 0.18)} fill="#7A4A2A" opacity={0.7} />
          </g>
        ))}
      </g>
    </svg>
  );
}

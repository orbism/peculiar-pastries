'use client';

import { useEffect } from 'react';

// Site-wide motion: eased wheel scrolling, scroll-reveal, sprinkle bursts on click.
// One component, no deps; everything is skipped for prefers-reduced-motion.

const REVEAL = 'h1, h2, h3, p, li, article, form, [data-reveal-block]';
const SPRINKLES = ['#7C2F1F', '#D9739E', '#E2C44D', '#8B5A2B'];
const EASE = 0.12;

function canScrollWithin(el: Element | null, dy: number) {
  for (; el && el !== document.body; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight : el.scrollTop > 0) return true;
    }
  }
  return false;
}

function smoothWheel() {
  if (!matchMedia('(pointer: fine)').matches) return () => {};
  let target = scrollY;
  let current = scrollY;
  let raf = 0;

  const tick = () => {
    current += (target - current) * EASE;
    if (Math.abs(target - current) < 0.5) {
      current = target;
      raf = 0;
    } else {
      raf = requestAnimationFrame(tick);
    }
    scrollTo({ top: current, behavior: 'instant' });
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (getComputedStyle(document.body).overflow === 'hidden' || canScrollWithin(e.target as Element, e.deltaY)) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!raf) target = current = scrollY;
    target = Math.max(0, Math.min(target + dy, document.documentElement.scrollHeight - innerHeight));
    if (!raf) raf = requestAnimationFrame(tick);
  };

  // Keyboard, scrollbar, anchors and route changes move the page natively: stay in sync
  const onScroll = () => {
    if (!raf) target = current = scrollY;
  };

  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('scroll', onScroll, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('wheel', onWheel);
    removeEventListener('scroll', onScroll);
  };
}

function scrollReveal() {
  const main = document.querySelector('main');
  if (!main) return () => {};
  const seen = new WeakSet<Element>();

  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e, i) => {
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.style.setProperty('--d', `${Math.min(i, 5) * 70}ms`);
          el.classList.add('in');
          // Hand the element back to its own styles once it lands
          setTimeout(() => {
            el.removeAttribute('data-reveal');
            el.classList.remove('in');
            el.style.removeProperty('--d');
          }, 1200);
        });
    },
    { rootMargin: '0px 0px -8% 0px' }
  );

  let queued = 0;
  const scan = () => {
    queued = 0;
    for (const el of main.querySelectorAll(REVEAL)) {
      if (seen.has(el)) continue;
      seen.add(el);
      // Animate outermost blocks only, and only what starts below the fold
      const outer = el.parentElement?.closest(REVEAL);
      if (outer && main.contains(outer)) continue;
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.setAttribute('data-reveal', '');
      io.observe(el);
    }
  };
  const queue = () => {
    if (!queued) queued = requestAnimationFrame(scan);
  };

  const mo = new MutationObserver(queue);
  mo.observe(main, { childList: true, subtree: true });
  scan();
  return () => {
    io.disconnect();
    mo.disconnect();
    cancelAnimationFrame(queued);
  };
}

function sprinkleClicks() {
  const onDown = (e: PointerEvent) => {
    if (!(e.target as Element).closest?.('a, button, [role="button"]')) return;
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      const angle = (i / 7) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 18 + Math.random() * 16;
      s.className = 'sprinkle';
      s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${SPRINKLES[i % SPRINKLES.length]};--x:${Math.cos(angle) * dist}px;--y:${Math.sin(angle) * dist}px;--r:${Math.random() * 360}deg`;
      s.addEventListener('animationend', () => s.remove(), { once: true });
      document.body.appendChild(s);
    }
  };
  addEventListener('pointerdown', onDown);
  return () => removeEventListener('pointerdown', onDown);
}

export default function Motion() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cleanups = [smoothWheel(), scrollReveal(), sprinkleClicks()];
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}

import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * The page's single scroll model. Lenis smooths the scroll, GSAP's ticker
 * advances it, and one ScrollTrigger writes the journey progress into a plain
 * object. R3F reads `scrollState` each frame; React state is touched only when
 * the chapter index changes, so scrolling never re-renders the page.
 */
export const scrollState = {
  progress: 0,
  chapter: 0,
  local: 0,
  velocity: 0,
};

let lenis: Lenis | null = null;
let started = false;

export function startScroll(reduced: boolean, onChapter: (i: number) => void): () => void {
  if (started) return () => {};
  started = true;
  document.documentElement.classList.add('is-intro');

  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    // The intro is a still frame until the visitor begins.
    return teardown(() => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
      ScrollTrigger.getAll().forEach((t) => t.kill());
    });
  }

  return teardown(() => ScrollTrigger.getAll().forEach((t) => t.kill()));

  function teardown(fn: () => void) {
    const trigger = ScrollTrigger.create({
      trigger: '#journey',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate(self) {
        const total = 6;
        const p = self.progress;
        const idx = Math.min(total - 1, Math.floor(p * total));
        scrollState.progress = p;
        scrollState.velocity = self.getVelocity();
        if (idx !== scrollState.chapter) {
          scrollState.chapter = idx;
          onChapter(idx);
        }
        scrollState.local = Math.min(1, p * total - idx);
      },
    });

    return () => {
      trigger.kill();
      fn();
      started = false;
    };
  }
}

/** Called once the intro hands over to the journey. */
export function unlockScroll() {
  lenis?.start();
  document.documentElement.classList.remove('is-intro');
  // The page height is only final once the intro stops holding the page.
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

export function goTo(target: string | number) {
  if (target === 0 || target === '#top') {
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : null;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView({ behavior: 'smooth' });
}

/** Jump to a chapter's first screen. Used by the HUD and number keys. */
export function goToChapter(index: number) {
  const section = document.getElementById(`chapter-${index}`);
  if (!section) return;
  if (lenis) lenis.scrollTo(section, { duration: 1.5 });
  else section.scrollIntoView();
}

export function lockScroll(lock: boolean) {
  if (lock) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle('lenis-locked', lock);
}

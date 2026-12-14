import { useEffect } from 'react';
import type { Quality } from '../lib/quality';
import { useCosmos } from '../store';

const ORDER: Quality[] = ['low', 'medium', 'high', 'ultra'];

/**
 * Samples the real frame rate in 1.6 s windows. In auto mode it drops a tier
 * when frames are missed and climbs back after three good windows. A manual
 * choice in the HUD turns auto mode off.
 */
export function AdaptiveQuality() {
  const quality = useCosmos((s) => s.quality);
  const auto = useCosmos((s) => s.qualityAuto);
  const autoTier = useCosmos((s) => s.autoTier);

  useEffect(() => {
    if (!auto) return;
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    let good = 0;
    let bad = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      frames += 1;
      const dt = now - last;
      if (dt < 1600) return;
      const fps = (frames * 1000) / dt;
      frames = 0;
      last = now;
      if (document.hidden) return;
      const i = ORDER.indexOf(quality);
      if (fps < 42 && i > 0) {
        bad += 1;
        good = 0;
        if (bad >= 2) {
          autoTier(ORDER[i - 1]);
          bad = 0;
        }
      } else if (fps > 57 && i < ORDER.length - 1) {
        good += 1;
        bad = 0;
        if (good >= 3) {
          autoTier(ORDER[i + 1]);
          good = 0;
        }
      } else {
        good = 0;
        bad = 0;
      }
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [auto, quality, autoTier]);

  return null;
}

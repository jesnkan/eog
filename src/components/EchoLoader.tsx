import { useCallback, useEffect, useRef, useState } from 'react';
import { GlassIconReveal } from '@/components/ui/liquid-glass-logo-reveal';

const LOADER_SEEN_KEY = 'eog_loader_seen_v1';
const FADE_OUT_MS = 420;
const SAFETY_MAX_MS = 3200;

function shouldShowLoader(): boolean {
  if (typeof window === 'undefined') return false;

  // Respect prefers-reduced-motion immediately
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  try {
    if (sessionStorage.getItem(LOADER_SEEN_KEY) === '1') {
      return false;
    }
  } catch {
    // If sessionStorage is blocked, play once for this mount
  }

  return true;
}

interface EchoLoaderProps {
  onComplete?: () => void;
}

/**
 * Full-screen intro overlay powered by the 21st.dev WebGL2 Liquid Glass Logo Reveal:
 * - Uses public/assets/echoes-logo.PNG with originalColors=true (white lettering, red "OF"
 *   ribbon, coral-to-violet swoosh untouched) over deep navy #05030F / indigo #0B0630 glass.
 * - Tuned to ~2.4s total, plays once per visit (sessionStorage), never waits on Firestore,
 *   includes a hard 3.2s safety cap, and skips immediately under prefers-reduced-motion.
 */
export function EchoLoader({ onComplete }: EchoLoaderProps) {
  const [visible, setVisible] = useState<boolean>(shouldShowLoader);
  const [fadingOut, setFadingOut] = useState(false);
  const closingRef = useRef(false);
  const unmountTimerRef = useRef<number | null>(null);

  const beginFadeOut = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setFadingOut(true);

    unmountTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, FADE_OUT_MS);
  }, [onComplete]);

  useEffect(() => {
    if (!visible) {
      onComplete?.();
      return;
    }

    try {
      sessionStorage.setItem(LOADER_SEEN_KEY, '1');
    } catch {
      // Ignore private mode restrictions
    }

    // Hard safety cap so slow phones or network hiccups can never keep the loader stuck
    const safetyTimer = window.setTimeout(() => {
      beginFadeOut();
    }, SAFETY_MAX_MS);

    return () => {
      window.clearTimeout(safetyTimer);
      if (unmountTimerRef.current !== null) {
        window.clearTimeout(unmountTimerRef.current);
      }
    };
  }, [visible, onComplete, beginFadeOut]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#05030F] transition-[opacity,filter] duration-[420ms] ease-out ${
        fadingOut ? 'pointer-events-none opacity-0 blur-[6px]' : 'opacity-100 blur-none'
      }`}
    >
      <GlassIconReveal
        logo="/assets/echoes-logo.PNG"
        label="Echoes of Gratitude"
        look="dark"
        originalColors
        background="#05030F"
        plateColor="#0B0630"
        iconPlate
        keepPlate={false}
        tileSize={300}
        logoScale={0.88}
        finalScale={1.06}
        loop={false}
        speed={1.38}
        replayOnClick={false}
        onFinish={beginFadeOut}
        tuning={{
          present: 1.85,
          glide: 1.65,
          response: 0.36,
          startZoom: 1.75,
          dispersion: 1.15,
          colorBleed: 0.65,
          ripple: 0.75,
          halo: 1.1,
          sheen: 1.1,
        }}
        className="h-full w-full"
      />
    </div>
  );
}

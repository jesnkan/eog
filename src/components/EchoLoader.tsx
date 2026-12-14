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
        iconPlate={false}
        keepPlate={false}
        tileSize={340}
        logoScale={0.86}
        finalScale={1.04}
        loop={false}
        speed={1.38}
        replayOnClick={false}
        onFinish={beginFadeOut}
        tuning={{
          corner: 2,
          cornerPull: 0,
          cornerWidth: 0,
          edgeSmear: 0,
          stretch: 0,
          doubleBevel: 0.25,
          bevelWidth: 0.26,
          opticalDepth: 0.85,
          bulge: 1.15,
          present: 1.85,
          glide: 1.65,
          response: 0.36,
          startZoom: 1.75,
          dispersion: 1.1,
          colorBleed: 0.55,
          ripple: 0.85,
          halo: 0.45,
          sheen: 1.0,
        }}
        className="h-full w-full"
      />
    </div>
  );
}

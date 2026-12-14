import { useEffect, useState } from 'react';
import { EchoesLogo } from './EchoesLogo';

const LOADER_SEEN_KEY = 'eog_loader_seen_v1';
const LOADER_DURATION_MS = 2350;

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
 * Full-screen intro overlay (2.3s total):
 * 1. Echoes logo starts faint and heavily blurred on #05030F
 * 2. Sharpens into crisp focus
 * 3. Three soft rings ripple outward like an echo
 * 4. Blurs away as the live page fades in underneath
 *
 * Runs once per visit (sessionStorage) and never waits on Firestore/network.
 */
export function EchoLoader({ onComplete }: EchoLoaderProps) {
  const [visible, setVisible] = useState<boolean>(shouldShowLoader);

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

    const timer = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, LOADER_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="animate-eog-veil fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#05030F] px-6"
    >
      {/* Subtle ambient glow behind loader */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(91, 46, 230, 0.38) 0%, rgba(201, 81, 79, 0.18) 45%, transparent 72%)',
        }}
      />

      {/* Echo ripples + logo container */}
      <div className="relative flex w-full max-w-[300px] items-center justify-center">
        {/* Three concentric echo rings */}
        <span className="animate-eog-ripple-1 pointer-events-none absolute h-52 w-52 rounded-full border border-[#FFD29A]/45 opacity-0" />
        <span className="animate-eog-ripple-2 pointer-events-none absolute h-52 w-52 rounded-full border border-[#C9514F]/45 opacity-0" />
        <span className="animate-eog-ripple-3 pointer-events-none absolute h-52 w-52 rounded-full border border-[#5B2EE6]/50 opacity-0" />

        {/* Logo blur -> focus -> blur out */}
        <div className="animate-eog-logo relative z-10 w-full">
          <EchoesLogo priority />
        </div>
      </div>
    </div>
  );
}

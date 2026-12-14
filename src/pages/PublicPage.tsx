import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomNav, type PublicSectionId } from '../components/BottomNav';
import { EchoLoader } from '../components/EchoLoader';
import { GiveSection } from '../components/GiveSection';
import { HeroSection } from '../components/HeroSection';
import { PrayerSection } from '../components/PrayerSection';
import {
  ProgrammeSection,
  type ProgrammeEntrancePhase,
} from '../components/ProgrammeSection';
import { WelcomeSection } from '../components/WelcomeSection';
import { useLiveProgramme } from '../hooks/useLiveProgramme';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Smoothly glides to a target element using an ease-in-out curve without ever
 * blocking the user's own scroll (cancels immediately on touch, wheel, or key input).
 */
function smoothGlideToElement(
  target: HTMLElement,
  durationMs: number,
  onDone?: () => void,
): () => void {
  const startY = window.scrollY;
  const targetTop = target.getBoundingClientRect().top + startY - 20;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const destinationY = Math.min(Math.max(0, targetTop), maxScroll);
  const distance = destinationY - startY;

  if (Math.abs(distance) < 2) {
    onDone?.();
    return () => {};
  }

  let rafId = 0;
  let cancelled = false;
  const startTime = performance.now();

  const cleanupListeners = () => {
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', cancelOnKey);
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    cleanupListeners();
    onDone?.();
  };

  const cancelOnKey = (e: KeyboardEvent) => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'PageUp' ||
      e.key === 'PageDown' ||
      e.key === 'Space' ||
      e.key === ' '
    ) {
      cancel();
    }
  };

  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', cancelOnKey, { passive: true });

  const step = (now: number) => {
    if (cancelled) return;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = easeInOutCubic(progress);
    window.scrollTo({ top: startY + distance * eased, behavior: 'auto' });

    if (progress < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      cleanupListeners();
      onDone?.();
    }
  };

  rafId = window.requestAnimationFrame(step);

  return cancel;
}

export function PublicPage() {
  const { items, currentPublicItemId } = useLiveProgramme();
  const [activeSection, setActiveSection] = useState<PublicSectionId>('programme');
  const [ctaReady, setCtaReady] = useState(false);
  const [isTransitioningToProgramme, setIsTransitioningToProgramme] = useState(false);
  const [programmeEntrance, setProgrammeEntrance] = useState<ProgrammeEntrancePhase>('idle');

  const hasPlayedEntranceRef = useRef(false);
  const cancelGlideRef = useRef<(() => void) | null>(null);
  const entranceTimersRef = useRef<number[]>([]);

  const clearEntranceTimers = useCallback(() => {
    entranceTimersRef.current.forEach((id) => window.clearTimeout(id));
    entranceTimersRef.current = [];
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setCtaReady(true);
  }, []);

  const triggerProgrammeEntranceOnce = useCallback(() => {
    if (hasPlayedEntranceRef.current) return;
    hasPlayedEntranceRef.current = true;
    setProgrammeEntrance('playing');
    const doneTimer = window.setTimeout(() => {
      setProgrammeEntrance('done');
    }, 1400);
    entranceTimersRef.current.push(doneTimer);
  }, []);

  // Hero "View Programme" CTA handler (~900ms choreographed transition)
  const handleViewProgramme = useCallback(() => {
    const programmeEl = document.getElementById('programme');
    if (!programmeEl) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      hasPlayedEntranceRef.current = true;
      setProgrammeEntrance('done');
      setActiveSection('programme');
      programmeEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      return;
    }

    cancelGlideRef.current?.();
    setActiveSection('programme');
    setIsTransitioningToProgramme(true);

    // Start the one-time Programme reveal slightly into the glide so heading, spine,
    // staggered items (60ms apart), and the Now pulse complete around ~900ms total.
    if (!hasPlayedEntranceRef.current) {
      const revealTimer = window.setTimeout(() => {
        triggerProgrammeEntranceOnce();
      }, 170);
      entranceTimersRef.current.push(revealTimer);
    }

    cancelGlideRef.current = smoothGlideToElement(programmeEl, 720, () => {
      cancelGlideRef.current = null;
      const recoverTimer = window.setTimeout(() => {
        setIsTransitioningToProgramme(false);
      }, 180);
      entranceTimersRef.current.push(recoverTimer);
    });
  }, [triggerProgrammeEntranceOnce]);

  // Bottom navigation bar handler (works just as before)
  const handleNavigate = useCallback((sectionId: PublicSectionId) => {
    cancelGlideRef.current?.();
    setIsTransitioningToProgramme(false);
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  useEffect(() => {
    return () => {
      cancelGlideRef.current?.();
      clearEntranceTimers();
    };
  }, [clearEntranceTimers]);

  useEffect(() => {
    const sectionIds: PublicSectionId[] = ['programme', 'give', 'prayer'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as PublicSectionId);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="eog-atmosphere relative min-h-dvh pb-[calc(5.25rem+env(safe-area-inset-bottom))]">
      <EchoLoader onComplete={handleLoaderComplete} />

      <main>
        {/* 1. Hero */}
        <HeroSection
          ctaReady={ctaReady}
          isTransitioningToProgramme={isTransitioningToProgramme}
          onViewProgramme={handleViewProgramme}
        />

        {/* 2. Welcome */}
        <WelcomeSection />

        {/* 3. Programme */}
        <ProgrammeSection
          items={items}
          currentPublicItemId={currentPublicItemId}
          entrancePhase={programmeEntrance}
        />

        {/* 4. Give */}
        <GiveSection />

        {/* 5. Prayer request */}
        <PrayerSection />
      </main>

      <footer className="px-5 pb-4 text-center text-[11.5px] leading-relaxed text-[#ACA4CC]">
        <p className="font-medium text-[#CEC7E6]">Echoes of Gratitude</p>
        <p className="mt-0.5">Saturday, 19th December 2026</p>
      </footer>

      <BottomNav activeSection={activeSection} onSelect={handleNavigate} />
    </div>
  );
}

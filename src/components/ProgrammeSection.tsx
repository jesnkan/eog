import { useCallback, useRef } from 'react';
import { ArrowDown, Check, Radio } from 'lucide-react';
import type { PublicProgrammeItem } from '../types/event';

export type ProgrammeEntrancePhase = 'idle' | 'playing' | 'done';

interface ProgrammeSectionProps {
  items: PublicProgrammeItem[];
  currentPublicItemId: number | null;
  entrancePhase: ProgrammeEntrancePhase;
}

export function ProgrammeSection({
  items,
  currentPublicItemId,
  entrancePhase,
}: ProgrammeSectionProps) {
  const itemRefs = useRef<Record<number, HTMLLIElement | null>>({});

  const currentIndex =
    currentPublicItemId === null
      ? -1
      : items.findIndex((item) => item.id === currentPublicItemId);

  const currentItem = currentIndex >= 0 ? items[currentIndex] : null;
  const isAnimatingEntrance = entrancePhase === 'playing';

  const handleJumpToNow = useCallback(() => {
    if (!currentItem) return;
    const node = itemRefs.current[currentItem.id];
    if (!node) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [currentItem]);

  return (
    <section
      id="programme"
      aria-labelledby="programme-heading"
      className="scroll-section px-5 py-8 sm:px-6 sm:py-10"
    >
      <div className="mx-auto max-w-md">
        {/* Section header + Jump to now control */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="programme-heading"
              className={`font-serif-display text-[2rem] font-semibold leading-none text-white ${
                isAnimatingEntrance ? 'animate-eog-heading-sharpen' : ''
              }`}
            >
              Programme
            </h2>
            <p className="mt-1.5 text-[13px] text-[#CFC8E8]">
              Follow along as the evening unfolds
            </p>
          </div>

          {currentItem && (
            <button
              type="button"
              onClick={handleJumpToNow}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#FFD29A]/45 bg-[#2A1670]/70 px-4 py-2 text-[13px] font-semibold text-[#FFF4E3] shadow-[0_0_20px_rgba(91,46,230,0.35)] transition-colors hover:bg-[#5B2EE6]/60 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              <ArrowDown aria-hidden="true" strokeWidth={1.75} className="h-4 w-4 text-[#FFD29A]" />
              <span>Jump to now</span>
            </button>
          )}
        </div>

        {/* Live accessible announcement for screen readers */}
        <p className="sr-only" aria-live="polite">
          {currentItem
            ? `Currently on item ${currentItem.publicNumber}: ${currentItem.title}`
            : 'Programme has not started yet.'}
        </p>

        {/* Vertical Timeline */}
        <ol className="relative mt-7 space-y-3">
          {/* Continuous subtle vertical spine (draws top-to-bottom on first entrance) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-4 bottom-4 left-[15px] w-px bg-gradient-to-b from-white/15 via-[#5B2EE6]/45 to-white/10 ${
              isAnimatingEntrance ? 'animate-eog-spine-draw' : ''
            }`}
          />

          {items.map((item, idx) => {
            const isCurrent = currentIndex === idx;
            const isCompleted = currentIndex > idx;
            const itemDelayMs = idx * 60;
            const nowArrivalDelayMs = Math.min(idx, 6) * 60 + 260;

            return (
              <li
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                aria-current={isCurrent ? 'step' : undefined}
                style={
                  isAnimatingEntrance
                    ? { animationDelay: `${itemDelayMs}ms` }
                    : undefined
                }
                className={`relative pl-11 ${
                  isAnimatingEntrance ? 'animate-eog-item-rise' : ''
                }`}
              >
                {/* Timeline node */}
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 left-0 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border text-[12px] font-semibold transition-colors ${
                    isCurrent
                      ? 'border-[#FFD29A] bg-[#D20A0A] text-white shadow-[0_0_18px_rgba(255,140,10,0.7)]'
                      : isCompleted
                        ? 'border-white/18 bg-[#120B3A] text-white/55'
                        : 'border-white/25 bg-[#0B0630] text-[#E6E1F8]'
                  }`}
                >
                  {isCurrent && (
                    <span className="animate-eog-now-pulse absolute -inset-1.5 rounded-full border border-[#FFD29A]/60" />
                  )}
                  {isCompleted ? (
                    <Check strokeWidth={2} className="h-3.5 w-3.5 text-white/60" />
                  ) : (
                    <span>{item.publicNumber}</span>
                  )}
                </span>

                {/* Programme item row */}
                <div
                  style={
                    isAnimatingEntrance && isCurrent
                      ? { animationDelay: `${nowArrivalDelayMs}ms` }
                      : undefined
                  }
                  className={`rounded-2xl border px-4 py-3.5 transition-colors ${
                    isCurrent
                      ? `border-[#FFD29A]/55 bg-gradient-to-br from-[#2A1670]/90 via-[#1B0E54]/90 to-[#12083B]/95 shadow-[0_0_32px_rgba(201,81,79,0.28),0_0_18px_rgba(91,46,230,0.38)] ${
                          isAnimatingEntrance ? 'animate-eog-now-arrival' : ''
                        }`
                      : isCompleted
                        ? 'border-white/[0.06] bg-[#0B0630]/35 opacity-60'
                        : 'border-white/10 bg-[#0B0630]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <h3
                        className={`text-[15px] font-semibold leading-snug ${
                          isCurrent
                            ? 'text-white'
                            : isCompleted
                              ? 'text-white/80'
                              : 'text-white'
                        }`}
                      >
                        {item.title}
                      </h3>

                      {item.minister && (
                        <p
                          className={`mt-1 text-[13px] leading-snug ${
                            isCurrent
                              ? 'text-[#FFE9C9]'
                              : isCompleted
                                ? 'text-[#C6BFDF]/80'
                                : 'text-[#D3CCE9]'
                          }`}
                        >
                          {item.minister}
                        </p>
                      )}
                    </div>

                    {isCurrent && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D20A0A] px-2.5 py-1 text-[11px] font-bold tracking-[0.04em] text-white shadow-[0_0_14px_rgba(210,10,10,0.55)]">
                        <Radio aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
                        <span>Now</span>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

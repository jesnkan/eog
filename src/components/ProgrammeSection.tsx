import { useCallback, useMemo, useRef } from 'react';
import { ArrowDown, Check } from 'lucide-react';
import type { PublicProgrammeItem } from '../types/event';

export type ProgrammeEntrancePhase = 'idle' | 'playing' | 'done';

interface ProgrammeSectionProps {
  items: PublicProgrammeItem[];
  currentPublicItemId: number | null;
  entrancePhase: ProgrammeEntrancePhase;
}

const CHAPTERS: Array<{ title: string; itemIds: number[] }> = [
  { title: 'Gathering', itemIds: [1, 2] },
  { title: 'Praise & Worship', itemIds: [3, 4, 5] },
  { title: 'The Word', itemIds: [7] },
  { title: 'Ministrations', itemIds: [8, 9, 10, 11] },
  { title: 'Thanksgiving', itemIds: [12, 13] },
];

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

  const groupedChapters = useMemo(() => {
    const byId = new Map(items.map((item, index) => [item.id, { item, index }]));
    const assigned = new Set<number>();

    const groups = CHAPTERS.map((chapter) => {
      const entries = chapter.itemIds
        .map((id) => {
          const found = byId.get(id);
          if (found) assigned.add(id);
          return found;
        })
        .filter((entry): entry is { item: PublicProgrammeItem; index: number } => Boolean(entry));
      return { title: chapter.title, entries };
    }).filter((group) => group.entries.length > 0);

    const remaining = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !assigned.has(item.id));

    if (remaining.length > 0) {
      groups.push({ title: 'Service', entries: remaining });
    }

    return groups;
  }, [items]);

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
      className="scroll-section px-6 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-md">
        {/* Editorial section header + Jump to now */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-5">
          <h2
            id="programme-heading"
            className={`font-serif-display text-[2.15rem] font-semibold leading-none tracking-[-0.01em] text-white sm:text-[2.35rem] ${
              isAnimatingEntrance ? 'animate-eog-heading-sharpen' : ''
            }`}
          >
            Order of Service
          </h2>

          {currentItem && (
            <button
              type="button"
              onClick={handleJumpToNow}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E8C589]/40 bg-[#2A1670]/55 px-4 py-2 text-[12.5px] font-semibold tracking-[0.02em] text-[#FFF4E3] transition-colors hover:bg-[#5B2EE6]/55 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              <ArrowDown aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 text-[#FFD29A]" />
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

        {/* Chapters of open printed rows */}
        <div className="mt-9 space-y-10">
          {groupedChapters.map((chapter) => (
            <div key={chapter.title}>
              <h3 className="text-center text-[11px] font-semibold tracking-[0.22em] uppercase text-[#C9C1E3]/85">
                {chapter.title}
              </h3>

              <ol className="relative mt-4 divide-y divide-white/[0.09] border-t border-b border-white/[0.09]">
                {/* Vertical timeline spine connecting the circled numbers */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-4 bottom-4 left-[15px] w-px bg-gradient-to-b from-white/15 via-[#5B2EE6]/55 to-white/15 ${
                    isAnimatingEntrance ? 'animate-eog-spine-draw' : ''
                  }`}
                />

                {chapter.entries.map(({ item, index }) => {
                  const isCurrent = currentIndex === index;
                  const isCompleted = currentIndex > index;
                  const itemDelayMs = index * 60;
                  const nowArrivalDelayMs = Math.min(index, 6) * 60 + 260;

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
                      className={`relative py-4 transition-opacity ${
                        isAnimatingEntrance ? 'animate-eog-item-rise' : ''
                      } ${isCompleted ? 'opacity-45' : 'opacity-100'}`}
                    >
                      {/* Soft warm glow behind the active "Now" item */}
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          style={
                            isAnimatingEntrance
                              ? { animationDelay: `${nowArrivalDelayMs}ms` }
                              : undefined
                          }
                          className={`pointer-events-none absolute -inset-x-3 inset-y-0.5 rounded-2xl bg-[radial-gradient(ellipse_at_28%_50%,rgba(255,140,10,0.18)_0%,rgba(201,81,79,0.10)_45%,transparent_80%)] ${
                            isAnimatingEntrance ? 'animate-eog-now-arrival' : ''
                          }`}
                        />
                      )}

                      {/* Circled event number on the left (opaque fill so the spine passes cleanly behind) */}
                      <span
                        aria-hidden="true"
                        className={`absolute top-1/2 left-0 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border text-[12px] font-semibold tabular-nums transition-colors ${
                          isCurrent
                            ? 'border-[#FFD29A] bg-[#D20A0A] text-white shadow-[0_0_18px_rgba(255,140,10,0.75)]'
                            : isCompleted
                              ? 'border-white/18 bg-[#120B3A] text-white/55'
                              : 'border-white/25 bg-[#0B0630] text-[#E6E1F8]'
                        }`}
                      >
                        {isCurrent && (
                          <span className="animate-eog-now-pulse absolute -inset-1.5 rounded-full border border-[#FFD29A]/65" />
                        )}
                        {isCompleted ? (
                          <Check strokeWidth={2} className="h-3.5 w-3.5 text-white/65" />
                        ) : (
                          <span>{item.publicNumber}</span>
                        )}
                      </span>

                      <div className="relative px-10 text-center">
                        {isCurrent && (
                          <span className="mb-1 inline-block text-[10.5px] font-semibold tracking-[0.2em] uppercase text-[#FFD29A]">
                            Now
                          </span>
                        )}

                        <h4
                          className={`font-serif-display leading-snug transition-colors ${
                            isCurrent
                              ? 'text-[1.45rem] font-semibold text-white sm:text-[1.55rem]'
                              : 'text-[1.22rem] font-medium text-[#F7F4FC] sm:text-[1.3rem]'
                          }`}
                        >
                          {item.title}
                        </h4>

                        {item.minister && (
                          <p
                            className={`mt-1 text-[13.5px] leading-snug ${
                              isCurrent
                                ? 'font-medium text-[#FFD29A]'
                                : 'font-normal text-[#E5C68E]/85'
                            }`}
                          >
                            {item.minister}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

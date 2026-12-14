import { Gift } from 'lucide-react';

/**
 * Isolated Give section component.
 * Paystack checkout integration will be added here later.
 * Intentionally contains no bank account or mobile money numbers.
 */
export function GiveSection() {
  return (
    <section
      id="give"
      aria-labelledby="give-heading"
      className="scroll-section px-6 py-10 sm:py-14"
    >
      <div className="mx-auto max-w-md border-t border-white/12 pt-10 text-center">
        <Gift
          aria-hidden="true"
          strokeWidth={1.5}
          className="mx-auto h-6 w-6 text-[#E8C589]"
        />

        <h2
          id="give-heading"
          className="font-serif-display mt-3 text-[2.15rem] font-semibold leading-none text-white sm:text-[2.35rem]"
        >
          Give
        </h2>

        <p className="mx-auto mt-3 max-w-[32ch] text-[14px] leading-relaxed text-[#DDD6F0]">
          Offerings and donations in support of Echoes of Gratitude.
        </p>

        <p className="mt-6 inline-block border-y border-white/15 px-6 py-3 text-[13.5px] font-medium tracking-[0.03em] text-[#E8C589]">
          Online giving coming soon
        </p>
      </div>
    </section>
  );
}

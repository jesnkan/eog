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
      className="scroll-section px-5 pt-8 pb-12 sm:px-6 sm:pt-10 sm:pb-14"
    >
      <div className="mx-auto max-w-md">
        <div className="rounded-2xl border border-white/12 bg-[#0B0630]/60 px-5 py-7 text-center backdrop-blur-sm sm:px-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FFD29A]/30 bg-[#2A1670]/55">
            <Gift aria-hidden="true" strokeWidth={1.75} className="h-6 w-6 text-[#FFD29A]" />
          </div>

          <h2
            id="give-heading"
            className="font-serif-display mt-4 text-[2rem] font-semibold leading-none text-white"
          >
            Give
          </h2>

          <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#D8D2EE]">
            Offerings and donations in support of Echoes of Gratitude.
          </p>

          <div className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#05030F]/65 px-5 py-2.5 text-[13.5px] font-medium text-[#FFE6C2]">
            Online giving coming soon
          </div>
        </div>
      </div>
    </section>
  );
}

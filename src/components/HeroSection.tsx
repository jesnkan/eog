import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Gift, ListMusic } from 'lucide-react';
import { EchoesLogo } from './EchoesLogo';

interface HeroSectionProps {
  ctaReady: boolean;
  isTransitioningToProgramme: boolean;
  onViewProgramme: () => void;
}

export function HeroSection({
  ctaReady,
  isTransitioningToProgramme,
  onViewProgramme,
}: HeroSectionProps) {
  const [tapRippleCount, setTapRippleCount] = useState(0);

  const handleClick = () => {
    setTapRippleCount((prev) => prev + 1);
    onViewProgramme();
  };

  return (
    <header
      className={`relative px-5 pt-6 pb-8 text-center transition-[transform,opacity] duration-500 ease-in-out motion-reduce:transition-none sm:px-6 sm:pt-10 sm:pb-10 ${
        isTransitioningToProgramme
          ? 'scale-[0.965] opacity-65 motion-reduce:scale-100 motion-reduce:opacity-100'
          : 'scale-100 opacity-100'
      }`}
    >
      <div className="mx-auto max-w-md">
        {/* Partner logos: The Todah Collective & Goshen Prayer & Deliverance Ministry */}
        <div className="flex items-center justify-center gap-4">
          <img
            src="/assets/todah-logo.png"
            alt="The Todah Collective"
            width={1024}
            height={1024}
            decoding="async"
            className="h-12 w-12 object-contain sm:h-15 sm:w-15"
          />
          <span aria-hidden="true" className="h-7 w-px bg-white/18" />
          <img
            src="/assets/goshen-logo.png"
            alt="Goshen Prayer and Deliverance Ministry"
            width={1024}
            height={1024}
            decoding="async"
            className="h-12 w-12 object-contain sm:h-15 sm:w-15"
          />
        </div>

        {/* Attribution */}
        <p
          className={`mx-auto mt-3 max-w-[30ch] text-[11.5px] font-medium leading-relaxed tracking-[0.04em] text-[#E6E1F8]/90 transition-[filter,opacity] duration-300 motion-reduce:transition-none sm:text-[12px] ${
            isTransitioningToProgramme
              ? 'blur-[1.5px] opacity-75 motion-reduce:blur-none motion-reduce:opacity-100'
              : 'blur-none opacity-100'
          }`}
        >
          The Todah Collective in collaboration with Goshen Prayer &amp; Deliverance Ministry
        </p>

        {/* Main Echoes of Gratitude title mark */}
        <h1 className="sr-only">Echoes of Gratitude</h1>
        <div className="mx-auto mt-5 max-w-[290px] sm:mt-6 sm:max-w-[350px]">
          <EchoesLogo priority />
        </div>

        {/* Theme */}
        <p
          className={`font-serif-display mt-4 text-[1.55rem] font-semibold italic leading-snug tracking-[0.01em] text-[#FFF8EF] transition-[filter,opacity] duration-300 motion-reduce:transition-none sm:mt-5 sm:text-[1.875rem] ${
            isTransitioningToProgramme
              ? 'blur-[2px] opacity-70 motion-reduce:blur-none motion-reduce:opacity-100'
              : 'blur-none opacity-100'
          }`}
        >
          “I Came to Say Thank You Lord”
        </p>

        {/* Primary "View Programme" CTA — positioned cleanly above the fold on 360x640 */}
        <div
          className={`mt-6 flex justify-center sm:mt-7 ${
            ctaReady ? 'animate-eog-cta-enter' : 'opacity-0 motion-reduce:opacity-100'
          }`}
        >
          <div className="relative inline-flex items-center justify-center">
            {/* Two soft echo rings rippling outward every 3s */}
            {ctaReady && (
              <>
                <span
                  aria-hidden="true"
                  className="eog-echo-decorative animate-eog-cta-echo-1 pointer-events-none absolute inset-0 rounded-full border border-[#FFD29A]/55 opacity-0"
                />
                <span
                  aria-hidden="true"
                  className="eog-echo-decorative animate-eog-cta-echo-2 pointer-events-none absolute inset-0 rounded-full border border-[#FF8C0A]/45 opacity-0"
                />
              </>
            )}

            {/* Single bright ripple fired on tap */}
            {tapRippleCount > 0 && (
              <span
                key={tapRippleCount}
                aria-hidden="true"
                className="eog-echo-decorative animate-eog-cta-tap-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[#FFF3DF] shadow-[0_0_24px_rgba(255,210,154,0.85)]"
              />
            )}

            <button
              type="button"
              onClick={handleClick}
              className="group relative inline-flex min-h-[56px] items-center justify-center gap-3 overflow-hidden rounded-full px-7 py-3.5 text-[15px] font-bold tracking-[0.02em] text-[#05030F] shadow-[0_10px_30px_rgba(255,140,10,0.34),0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-150 ease-out active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#FFD29A]"
              style={{
                background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
              }}
            >
              {/* Gentle light shimmer sweeping across between ripples */}
              {ctaReady && (
                <span
                  aria-hidden="true"
                  className="eog-echo-decorative animate-eog-cta-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-0"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.58) 50%, transparent 100%)',
                  }}
                />
              )}

              <ListMusic
                aria-hidden="true"
                strokeWidth={1.75}
                className="relative z-10 h-5 w-5 shrink-0 text-[#05030F]"
              />
              <span className="relative z-10">View Programme</span>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.75}
                className={`relative z-10 h-5 w-5 shrink-0 text-[#05030F] ${
                  ctaReady ? 'animate-eog-arrow-bob' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Secondary Support / Offerings button leading to /support */}
        <div
          className={`mt-4 flex justify-center ${
            ctaReady ? 'animate-eog-cta-enter' : 'opacity-0 motion-reduce:opacity-100'
          }`}
        >
          <div className="relative inline-flex items-center justify-center">
            {ctaReady && (
              <span
                aria-hidden="true"
                className="eog-echo-decorative animate-eog-support-glow pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-[#FF8C0A]/35 via-[#C9514F]/30 to-[#5B2EE6]/40 blur-md"
              />
            )}

            <Link
              to="/support"
              className="relative inline-flex min-h-[48px] items-center justify-center gap-2 overflow-hidden rounded-full border border-[#FFD29A]/65 bg-gradient-to-r from-[#2A1670]/90 via-[#381C8C]/90 to-[#2A1670]/90 px-6 py-2.5 text-[14px] font-semibold tracking-[0.02em] text-[#FFF1DA] shadow-[0_0_26px_rgba(255,140,10,0.34),0_0_16px_rgba(91,46,230,0.4)] backdrop-blur-sm transition-transform duration-150 hover:border-[#FFD29A] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              {ctaReady && (
                <span
                  aria-hidden="true"
                  className="eog-echo-decorative animate-eog-support-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-0"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,210,154,0.38) 50%, transparent 100%)',
                  }}
                />
              )}
              <Gift aria-hidden="true" strokeWidth={1.75} className="relative z-10 h-4 w-4 text-[#FFD29A]" />
              <span className="relative z-10">Support &amp; Offerings</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

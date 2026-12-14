export function WelcomeSection() {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="px-6 py-10 text-center sm:py-14"
    >
      <div className="mx-auto max-w-md">
        <h2 id="welcome-heading" className="sr-only">
          Welcome
        </h2>

        <p className="text-[15px] font-medium tracking-[0.01em] text-[#E6E0F5] sm:text-[16px]">
          You came to say thank you. So did we.
        </p>

        <blockquote className="mt-8">
          <p className="font-serif-display text-[1.6rem] italic leading-[1.42] text-[#FFF6EA] sm:text-[1.95rem]">
            “Enter into his gates with thanksgiving, and into his courts with praise: be thankful
            unto him, and bless his name.”
          </p>
          <footer className="mt-3 text-[12px] font-medium tracking-[0.14em] uppercase text-[#E8C589]">
            Psalm 100:4 · KJV
          </footer>
        </blockquote>

        {/* Thin coral-to-violet swoosh echoing the Echoes of Gratitude logo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 16"
          fill="none"
          className="mx-auto mt-7 h-4 w-48 sm:w-56"
        >
          <defs>
            <linearGradient id="eog-welcome-swoosh" x1="0" y1="8" x2="240" y2="8" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C9514F" />
              <stop offset="52%" stopColor="#8E3EA8" />
              <stop offset="100%" stopColor="#5B2EE6" />
            </linearGradient>
          </defs>
          <path
            d="M4 12.5C68 3.5 162 2.2 236 9.8C164 5.2 70 6.5 4 14.2Z"
            fill="url(#eog-welcome-swoosh)"
          />
        </svg>
      </div>
    </section>
  );
}

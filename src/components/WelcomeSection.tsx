export function WelcomeSection() {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="px-5 py-6 sm:px-6 sm:py-8"
    >
      <div className="mx-auto max-w-md">
        <div className="rounded-2xl border border-white/10 bg-[#0B0630]/55 px-5 py-6 backdrop-blur-sm sm:px-6 sm:py-7">
          <h2
            id="welcome-heading"
            className="font-serif-display text-[1.75rem] font-semibold leading-tight text-white"
          >
            Welcome to Echoes of Gratitude
          </h2>

          <p className="mt-3 text-[14px] leading-[1.7] text-[#E3DEF5]">
            We are glad you are here. Tonight is set apart to lift our voices together in
            thanksgiving, worship, and joyful praise for all the Lord has done. Follow the
            evening’s order of service live below, or send a prayer request to our prayer team at
            any time.
          </p>

          <blockquote className="mt-5 border-l-2 border-[#FF8C0A]/80 pl-4">
            <p className="font-serif-display text-[1.25rem] italic leading-relaxed text-[#FFF3E0]">
              “Enter into his gates with thanksgiving, and into his courts with praise: be thankful
              unto him, and bless his name.”
            </p>
            <footer className="mt-1.5 text-[12px] font-medium tracking-[0.03em] text-[#FFD29A]">
              Psalm 100:4 (KJV)
            </footer>
          </blockquote>
        </div>
      </div>
    </section>
  );
}

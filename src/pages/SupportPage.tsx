import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EchoesLogo } from '../components/EchoesLogo';
import { GiveSection } from '../components/GiveSection';

export function SupportPage() {
  return (
    <div className="eog-atmosphere min-h-dvh pb-[calc(2rem+env(safe-area-inset-bottom))]">
      {/* Compact top bar back to the main programme */}
      <header className="px-6 pt-5 pb-2">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-[#0B0630]/65 px-4 py-2 text-[13px] font-medium text-[#EFEBF9] transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
          >
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} className="h-4 w-4 text-[#FFD29A]" />
            <span>Back to Programme</span>
          </Link>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-[200px] px-6 pt-4 pb-2">
          <EchoesLogo />
        </div>

        <GiveSection standalone />
      </main>

      <footer className="px-6 pt-4 pb-4 text-center text-[11.5px] leading-relaxed text-[#ACA4CC]">
        <p className="font-medium text-[#CEC7E6]">Echoes of Gratitude</p>
        <p className="mt-0.5">Saturday, 19th December 2026</p>
      </footer>
    </div>
  );
}

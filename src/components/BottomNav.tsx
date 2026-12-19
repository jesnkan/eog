import { Link } from 'react-router-dom';
import { Gift, HeartHandshake, ListMusic } from 'lucide-react';

export type PublicSectionId = 'programme' | 'prayer';

interface BottomNavProps {
  activeSection: PublicSectionId;
  onSelect: (section: PublicSectionId) => void;
}

export function BottomNav({ activeSection, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Page sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#060318]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2 px-3 py-1.5">
        <button
          type="button"
          onClick={() => onSelect('programme')}
          aria-current={activeSection === 'programme' ? 'location' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A] ${
            activeSection === 'programme'
              ? 'bg-[#2A1670]/70 text-[#FFD29A]'
              : 'text-[#CFC8E8] hover:text-white active:bg-white/10'
          }`}
        >
          <ListMusic
            aria-hidden="true"
            strokeWidth={1.75}
            className={`h-5 w-5 ${activeSection === 'programme' ? 'text-[#FFD29A]' : 'text-[#D6D0EC]'}`}
          />
          <span>Programme</span>
        </button>

        <Link
          to="/support"
          className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11.5px] font-semibold text-[#CFC8E8] transition-colors hover:text-white active:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
        >
          <Gift
            aria-hidden="true"
            strokeWidth={1.75}
            className="h-5 w-5 text-[#D6D0EC]"
          />
          <span>Support</span>
        </Link>

        <button
          type="button"
          onClick={() => onSelect('prayer')}
          aria-current={activeSection === 'prayer' ? 'location' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A] ${
            activeSection === 'prayer'
              ? 'bg-[#2A1670]/70 text-[#FFD29A]'
              : 'text-[#CFC8E8] hover:text-white active:bg-white/10'
          }`}
        >
          <HeartHandshake
            aria-hidden="true"
            strokeWidth={1.75}
            className={`h-5 w-5 ${activeSection === 'prayer' ? 'text-[#FFD29A]' : 'text-[#D6D0EC]'}`}
          />
          <span>Prayer</span>
        </button>
      </div>
    </nav>
  );
}

import { Gift, HeartHandshake, ListMusic } from 'lucide-react';

export type PublicSectionId = 'programme' | 'prayer' | 'give';

interface BottomNavProps {
  activeSection: PublicSectionId;
  onSelect: (section: PublicSectionId) => void;
}

const NAV_ITEMS: Array<{
  id: PublicSectionId;
  label: string;
  Icon: typeof ListMusic;
}> = [
  { id: 'programme', label: 'Programme', Icon: ListMusic },
  { id: 'give', label: 'Support', Icon: Gift },
  { id: 'prayer', label: 'Prayer', Icon: HeartHandshake },
];

export function BottomNav({ activeSection, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Page sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#060318]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2 px-3 py-1.5">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'location' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A] ${
                isActive
                  ? 'bg-[#2A1670]/70 text-[#FFD29A]'
                  : 'text-[#CFC8E8] hover:text-white active:bg-white/10'
              }`}
            >
              <Icon
                aria-hidden="true"
                strokeWidth={1.75}
                className={`h-5 w-5 ${isActive ? 'text-[#FFD29A]' : 'text-[#D6D0EC]'}`}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

import type { AdminProgrammeItem, PublicProgrammeItem } from '../types/event';

/**
 * Full 13-item event programme including admin-only times and hidden item #6.
 * Imported ONLY inside the lazy-loaded /admin route so public guests never
 * download admin times or hidden items in the main page bundle.
 */
export const FULL_ADMIN_PROGRAMME: AdminProgrammeItem[] = [
  {
    id: 1,
    sortOrder: 1,
    title: 'Opening Prayer',
    minister: 'Rev Dr David Obeng Nkansah',
    adminTime: '4:00–4:15',
    isHidden: false,
  },
  {
    id: 2,
    sortOrder: 2,
    title: 'Welcome',
    minister: 'MC: Mr Evans Asempah',
    adminTime: null,
    isHidden: false,
  },
  {
    id: 3,
    sortOrder: 3,
    title: 'Worship',
    minister: 'Justice Amoako Danso Jnr',
    adminTime: '4:20–4:40',
    isHidden: false,
  },
  {
    id: 4,
    sortOrder: 4,
    title: 'A Testimony of Gratitude',
    minister: 'Mr Kwabena Ameyaw Badu',
    adminTime: '4:40–4:45',
    isHidden: false,
  },
  {
    id: 5,
    sortOrder: 5,
    title: 'Praise',
    minister: 'Blessed Bismark',
    adminTime: '4:45–5:15',
    isHidden: false,
  },
  {
    id: 6,
    sortOrder: 6,
    title: 'A Word from the MC',
    minister: 'MC: Mr Evans Asempah',
    adminTime: '5:15–5:20',
    isHidden: true,
  },
  {
    id: 7,
    sortOrder: 7,
    title: 'Exhortation',
    minister: 'Mrs Francisca Ahwireng',
    adminTime: '5:20–5:30',
    isHidden: false,
  },
  {
    id: 8,
    sortOrder: 8,
    title: 'Guest Ministration I',
    minister: null,
    adminTime: '5:30–6:00',
    isHidden: false,
  },
  {
    id: 9,
    sortOrder: 9,
    title: 'Guest Ministration II',
    minister: null,
    adminTime: '6:00–6:30',
    isHidden: false,
  },
  {
    id: 10,
    sortOrder: 10,
    title: 'Guest Ministration III',
    minister: null,
    adminTime: '6:30–7:00',
    isHidden: false,
  },
  {
    id: 11,
    sortOrder: 11,
    title: 'Ministration',
    minister: 'The Todah Collective',
    adminTime: '7:00–8:00',
    isHidden: false,
  },
  {
    id: 12,
    sortOrder: 12,
    title: 'Vote of Thanks',
    minister: 'Mr Ebenezer Oppong',
    adminTime: '8:00–8:05',
    isHidden: false,
  },
  {
    id: 13,
    sortOrder: 13,
    title: 'Closing Prayer',
    minister: 'Rev Dr David Obeng Nkansah',
    adminTime: '8:05',
    isHidden: false,
  },
];

/**
 * Computes which public item ID should be highlighted for a given admin item ID.
 * If the admin item is hidden (e.g. #6 MC interlude), keeps the previous visible
 * public item (#5 Praise) highlighted so guests never see a gap or hidden item.
 */
export function computePublicItemId(
  items: AdminProgrammeItem[],
  adminItemId: number | null,
): number | null {
  if (adminItemId === null) return null;

  const sorted = [...items].sort((a, b) => a.sortOrder - b.sortOrder);
  const idx = sorted.findIndex((item) => item.id === adminItemId);
  if (idx === -1) return null;

  for (let i = idx; i >= 0; i -= 1) {
    if (!sorted[i].isHidden) {
      return sorted[i].id;
    }
  }
  return null;
}

/**
 * Strips all admin-only times and hidden items to build the clean public/programme payload.
 */
export function buildPublicProgrammePayload(
  items: AdminProgrammeItem[],
): PublicProgrammeItem[] {
  return [...items]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((item) => !item.isHidden)
    .map((item, idx) => ({
      id: item.id,
      publicNumber: idx + 1,
      title: item.title,
      minister: item.minister,
    }));
}

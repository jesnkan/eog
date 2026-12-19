import type { PublicProgrammeItem } from '../types/event';

/**
 * Public-only fallback programme (12 visible items, gap-free numbering 1..12).
 * Contains NO admin times and NO hidden items.
 * Exact titles and spellings preserved verbatim from the event brief.
 */
export const FALLBACK_PUBLIC_PROGRAMME: PublicProgrammeItem[] = [
  { id: 1, publicNumber: 1, title: 'Opening Prayer', minister: 'Rev Dr David Obeng Nkansah' },
  { id: 2, publicNumber: 2, title: 'Welcome', minister: 'MC: Mr Evans Asempah' },
  { id: 3, publicNumber: 3, title: 'Worship', minister: 'Justice Amoako Danso Jnr' },
  { id: 4, publicNumber: 4, title: 'A Testimony of Gratitude', minister: 'Mr Kwabena Ameyaw Badu' },
  { id: 5, publicNumber: 5, title: 'Praise', minister: 'Blessed Bismark' },
  // Item #6 (A Word from the MC) is intentionally absent from all public bundles and data
  { id: 7, publicNumber: 6, title: 'Exhortation', minister: 'Mrs Francisca Ahwireng' },
  { id: 8, publicNumber: 7, title: 'Guest Ministration I', minister: null },
  { id: 9, publicNumber: 8, title: 'Guest Ministration II', minister: null },
  { id: 10, publicNumber: 9, title: 'Guest Ministration III', minister: null },
  { id: 11, publicNumber: 10, title: 'Ministration', minister: 'The Todah Collective' },
  { id: 12, publicNumber: 11, title: 'Vote of Thanks', minister: 'Mr Ebenezer Oppong' },
  { id: 13, publicNumber: 12, title: 'Closing Prayer', minister: 'Rev Dr David Obeng Nkansah' },
];

/** Default active item before the operator starts the programme (none highlighted). */
export const SAMPLE_DEFAULT_PUBLIC_ITEM_ID: number | null = null;

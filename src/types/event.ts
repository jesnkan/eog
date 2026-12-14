export interface PublicProgrammeItem {
  /** Stable item ID (matches full programme ID 1..13, omitting hidden items) */
  id: number;
  /** Gap-free public display number (1..12) */
  publicNumber: number;
  title: string;
  minister: string | null;
}

export interface AdminProgrammeItem {
  id: number;
  sortOrder: number;
  title: string;
  minister: string | null;
  adminTime: string | null;
  isHidden: boolean;
}

export interface PublicEventState {
  currentPublicItemId: number | null;
  updatedAt: number | null;
}

export interface AdminEventState {
  currentItemId: number | null;
  updatedAt: number | null;
}

export type AdminRole = 'operator' | 'admin';

export interface PrayerRequestItem {
  id: string;
  name: string;
  request: string;
  isPrayed: boolean;
  createdAt: number;
}

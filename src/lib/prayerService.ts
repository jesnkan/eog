import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, getLazyAuth, isFirebaseConfigured } from './firebase';
import type { PrayerRequestItem } from '../types/event';

const COOLDOWN_KEY = 'eog_prayer_last_submit_v1';
const DEMO_PRAYERS_KEY = 'eog_demo_prayers_v1';
export const PRAYER_COOLDOWN_SECONDS = 60;

export function getRemainingCooldownSeconds(): number {
  try {
    const raw = localStorage.getItem(COOLDOWN_KEY);
    if (!raw) return 0;
    const lastTs = Number(raw);
    if (!Number.isFinite(lastTs)) return 0;
    const elapsedSec = Math.floor((Date.now() - lastTs) / 1000);
    return Math.max(0, PRAYER_COOLDOWN_SECONDS - elapsedSec);
  } catch {
    return 0;
  }
}

function recordLocalSubmission(): void {
  try {
    localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export interface SubmitPrayerInput {
  name: string;
  request: string;
}

/**
 * Submits a prayer request.
 * - Lazily loads Firebase Auth and signs in anonymously ONLY at submission time (never on page load).
 * - Writes both prayerRequests/{id} and prayerRateLimits/{uid} in a single atomic batch,
 *   enforcing rate limiting directly in Firestore Security Rules (Spark plan compatible).
 * - In sample/preview mode (before Firebase env vars exist), saves locally for testing.
 */
export async function submitPrayerRequest(input: SubmitPrayerInput): Promise<void> {
  const cleanedName = input.name.trim().slice(0, 100);
  const cleanedRequest = input.request.trim();

  if (cleanedRequest.length === 0) {
    throw new Error('Please write your prayer request before sending.');
  }
  if (cleanedRequest.length > 500) {
    throw new Error('Prayer requests can be up to 500 characters.');
  }

  const remaining = getRemainingCooldownSeconds();
  if (remaining > 0) {
    throw new Error(`Please wait ${remaining} seconds before sending another request.`);
  }

  if (!isFirebaseConfigured || !db) {
    // Sample mode (before Firebase project is connected)
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    try {
      const existingRaw = localStorage.getItem(DEMO_PRAYERS_KEY);
      const existing: PrayerRequestItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const next: PrayerRequestItem = {
        id: `sample-${Date.now()}`,
        name: cleanedName,
        request: cleanedRequest,
        isPrayed: false,
        createdAt: Date.now(),
      };
      localStorage.setItem(DEMO_PRAYERS_KEY, JSON.stringify([next, ...existing]));
    } catch {
      // Ignore storage errors in private browsing
    }
    recordLocalSubmission();
    return;
  }

  // Sign in anonymously ONLY when submitting a prayer request (never on page load)
  const auth = await getLazyAuth();
  if (!auth) {
    throw new Error('Could not connect right now. Please try again.');
  }

  let user = auth.currentUser;
  if (!user) {
    const { signInAnonymously } = await import('firebase/auth');
    const credential = await signInAnonymously(auth);
    user = credential.user;
  }

  const batch = writeBatch(db);
  const prayerRef = doc(collection(db, 'prayerRequests'));
  const rateLimitRef = doc(db, 'prayerRateLimits', user.uid);

  batch.set(prayerRef, {
    uid: user.uid,
    name: cleanedName,
    request: cleanedRequest,
    isPrayed: false,
    createdAt: serverTimestamp(),
  });

  batch.set(rateLimitRef, {
    lastSubmittedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    recordLocalSubmission();
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      throw new Error(
        'You recently sent a prayer request. Please wait a minute before sending another.',
      );
    }
    throw new Error('Could not send right now. Please check your connection and try again.');
  }
}

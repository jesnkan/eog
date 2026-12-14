import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, getLazyAuth, isFirebaseConfigured } from './firebase';
import {
  FULL_ADMIN_PROGRAMME,
  buildPublicProgrammePayload,
  computePublicItemId,
} from '../data/adminProgramme';
import type {
  AdminProgrammeItem,
  AdminRole,
  PrayerRequestItem,
} from '../types/event';

const DEMO_ADMIN_STATE_KEY = 'eog_demo_admin_state_v1';
const DEMO_PUBLIC_STATE_KEY = 'eog_demo_public_state_v1';
const DEMO_PRAYERS_KEY = 'eog_demo_prayers_v1';
const DEMO_SESSION_KEY = 'eog_demo_admin_session_v1';

export interface AdminSession {
  uid: string;
  email: string;
  role: AdminRole;
}

const SAMPLE_PRAYERS: PrayerRequestItem[] = [
  {
    id: 'sample-prayer-1',
    name: 'Abena Mensah',
    request:
      'Thanking God for bringing my family safely through this year, and praying for peace and guidance in 2027.',
    isPrayed: false,
    createdAt: Date.now() - 1000 * 60 * 8,
  },
  {
    id: 'sample-prayer-2',
    name: '',
    request: 'Please pray for healing and strength for my mother.',
    isPrayed: false,
    createdAt: Date.now() - 1000 * 60 * 24,
  },
  {
    id: 'sample-prayer-3',
    name: 'Kojo Boateng',
    request: 'Grateful for a new job opportunity after months of waiting. Praise the Lord!',
    isPrayed: true,
    createdAt: Date.now() - 1000 * 60 * 48,
  },
];

function parseMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export function readDemoSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (parsed?.role === 'operator' || parsed?.role === 'admin') {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveDemoSession(session: AdminSession | null): void {
  try {
    if (!session) {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
    } else {
      sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function readDemoAdminCurrentItemId(): number | null {
  try {
    const raw = localStorage.getItem(DEMO_ADMIN_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { currentItemId: number | null };
      if ('currentItemId' in parsed) return parsed.currentItemId;
    }
  } catch {
    // Ignore storage errors
  }
  return 3; // Matches SAMPLE_DEFAULT_PUBLIC_ITEM_ID
}

export function readDemoPrayers(): PrayerRequestItem[] {
  try {
    const raw = localStorage.getItem(DEMO_PRAYERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PrayerRequestItem[];
      if (Array.isArray(parsed)) return parsed;
    }
    localStorage.setItem(DEMO_PRAYERS_KEY, JSON.stringify(SAMPLE_PRAYERS));
  } catch {
    // Ignore storage errors
  }
  return SAMPLE_PRAYERS;
}

function saveDemoPrayers(next: PrayerRequestItem[]): void {
  try {
    localStorage.setItem(DEMO_PRAYERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Verifies that a Firebase user has an approved document in admins/{uid}
 * with role "operator" (main admin) or "admin".
 */
export async function fetchApprovedAdminRole(uid: string): Promise<AdminRole | null> {
  if (!db || !isFirebaseConfigured) return null;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (!snap.exists()) return null;
    const role = snap.data().role;
    if (role === 'operator' || role === 'admin') {
      return role;
    }
    return null;
  } catch {
    return null;
  }
}

export async function signInAdmin(email: string, password: string): Promise<AdminSession> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both your email and password.');
  }

  if (!isFirebaseConfigured || !db) {
    // Sample/demo mode login (before Firebase project is connected)
    const session: AdminSession = {
      uid: 'demo-operator',
      email: trimmedEmail,
      role: 'operator',
    };
    saveDemoSession(session);
    return session;
  }

  const auth = await getLazyAuth();
  if (!auth) {
    throw new Error('Firebase authentication is not ready.');
  }

  const { signInWithEmailAndPassword, signOut } = await import('firebase/auth');

  let credential;
  try {
    credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-email'
    ) {
      throw new Error('Incorrect email or password. Please try again.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many login attempts. Please wait a minute and try again.');
    }
    throw new Error('Could not sign in right now. Please check your internet connection.');
  }

  const role = await fetchApprovedAdminRole(credential.user.uid);
  if (!role) {
    await signOut(auth);
    throw new Error(
      'This account is not authorised for admin access. Ask an organiser to add your UID to the admins collection.',
    );
  }

  return {
    uid: credential.user.uid,
    email: credential.user.email || trimmedEmail,
    role,
  };
}

export async function signOutAdmin(): Promise<void> {
  if (!isFirebaseConfigured) {
    saveDemoSession(null);
    return;
  }
  const auth = await getLazyAuth();
  if (!auth) return;
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

/**
 * Checks whether Firestore has been initialised with admin/programme & public/programme.
 */
export async function loadAdminProgramme(): Promise<{
  items: AdminProgrammeItem[];
  needsInitialization: boolean;
}> {
  if (!isFirebaseConfigured || !db) {
    return { items: FULL_ADMIN_PROGRAMME, needsInitialization: false };
  }

  const [adminSnap, publicSnap] = await Promise.all([
    getDoc(doc(db, 'admin', 'programme')),
    getDoc(doc(db, 'public', 'programme')),
  ]);

  if (!adminSnap.exists() || !publicSnap.exists()) {
    return { items: FULL_ADMIN_PROGRAMME, needsInitialization: true };
  }

  const data = adminSnap.data();
  if (Array.isArray(data.items) && data.items.length > 0) {
    const items: AdminProgrammeItem[] = data.items.map(
      (item: {
        id: number;
        sortOrder?: number;
        title: string;
        minister?: string | null;
        adminTime?: string | null;
        isHidden?: boolean;
      }, index: number) => ({
        id: Number(item.id),
        sortOrder: Number(item.sortOrder ?? index + 1),
        title: String(item.title),
        minister: item.minister ? String(item.minister) : null,
        adminTime: item.adminTime ? String(item.adminTime) : null,
        isHidden: Boolean(item.isHidden),
      }),
    );
    return {
      items: items.sort((a, b) => a.sortOrder - b.sortOrder),
      needsInitialization: false,
    };
  }

  return { items: FULL_ADMIN_PROGRAMME, needsInitialization: true };
}

/**
 * One-click initializer that seeds public/programme, public/state,
 * admin/programme, and admin/state in a single atomic batch write.
 */
export async function initializeEventDocuments(): Promise<void> {
  if (!isFirebaseConfigured || !db) return;

  const batch = writeBatch(db);
  const publicItems = buildPublicProgrammePayload(FULL_ADMIN_PROGRAMME);

  batch.set(doc(db, 'admin', 'programme'), {
    items: FULL_ADMIN_PROGRAMME,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'public', 'programme'), {
    items: publicItems.map(({ id, title, minister }) => ({
      id,
      title,
      minister,
    })),
    updatedAt: serverTimestamp(),
  });

  batch.set(
    doc(db, 'admin', 'state'),
    {
      currentItemId: null,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  batch.set(
    doc(db, 'public', 'state'),
    {
      currentPublicItemId: null,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await batch.commit();
}

/**
 * Updates BOTH admin/state and public/state together in one atomic Firestore batch write.
 * Keeps the previous public item highlighted whenever a hidden item is selected.
 */
export async function updateLiveHighlight(
  items: AdminProgrammeItem[],
  nextAdminItemId: number | null,
): Promise<{ adminItemId: number | null; publicItemId: number | null }> {
  const nextPublicItemId = computePublicItemId(items, nextAdminItemId);

  if (!isFirebaseConfigured || !db) {
    const now = Date.now();
    try {
      localStorage.setItem(
        DEMO_ADMIN_STATE_KEY,
        JSON.stringify({ currentItemId: nextAdminItemId, updatedAt: now }),
      );
      localStorage.setItem(
        DEMO_PUBLIC_STATE_KEY,
        JSON.stringify({ currentPublicItemId: nextPublicItemId, updatedAt: now }),
      );
    } catch {
      // Ignore storage errors
    }
    return { adminItemId: nextAdminItemId, publicItemId: nextPublicItemId };
  }

  const batch = writeBatch(db);

  batch.set(doc(db, 'admin', 'state'), {
    currentItemId: nextAdminItemId,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'public', 'state'), {
    currentPublicItemId: nextPublicItemId,
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  return { adminItemId: nextAdminItemId, publicItemId: nextPublicItemId };
}

/**
 * Subscribes to admin/state in real time.
 */
export function subscribeAdminState(
  onChange: (currentItemId: number | null) => void,
  onError?: (message: string) => void,
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onChange(readDemoAdminCurrentItemId());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_ADMIN_STATE_KEY) {
        onChange(readDemoAdminCurrentItemId());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }

  return onSnapshot(
    doc(db, 'admin', 'state'),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      const id = snap.data().currentItemId;
      onChange(typeof id === 'number' ? id : null);
    },
    () => {
      onError?.('Connection to live state interrupted. Retrying...');
    },
  );
}

/**
 * Subscribes to prayerRequests newest-first (ONLY called for prayer_team role;
 * Firestore Security Rules also deny this query to operators and public guests).
 */
export function subscribePrayerRequests(
  onChange: (requests: PrayerRequestItem[]) => void,
  onError?: (message: string) => void,
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onChange(readDemoPrayers());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_PRAYERS_KEY) {
        onChange(readDemoPrayers());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }

  const q = query(collection(db, 'prayerRequests'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: PrayerRequestItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: typeof data.name === 'string' ? data.name : '',
          request: typeof data.request === 'string' ? data.request : '',
          isPrayed: Boolean(data.isPrayed),
          createdAt: parseMillis(data.createdAt),
        };
      });
      onChange(list);
    },
    () => {
      onError?.('Unable to load prayer requests. Check your permissions and connection.');
    },
  );
}

export async function togglePrayerRequestPrayed(
  id: string,
  nextIsPrayed: boolean,
): Promise<PrayerRequestItem[] | void> {
  if (!isFirebaseConfigured || !db) {
    const updated = readDemoPrayers().map((item) =>
      item.id === id ? { ...item, isPrayed: nextIsPrayed } : item,
    );
    saveDemoPrayers(updated);
    return updated;
  }

  await updateDoc(doc(db, 'prayerRequests', id), {
    isPrayed: nextIsPrayed,
  });
}

export async function deletePrayerRequest(id: string): Promise<PrayerRequestItem[] | void> {
  if (!isFirebaseConfigured || !db) {
    const updated = readDemoPrayers().filter((item) => item.id !== id);
    saveDemoPrayers(updated);
    return updated;
  }

  await deleteDoc(doc(db, 'prayerRequests', id));
}

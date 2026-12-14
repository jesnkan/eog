import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, getDoc, onSnapshot, type Timestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import {
  FALLBACK_PUBLIC_PROGRAMME,
  SAMPLE_DEFAULT_PUBLIC_ITEM_ID,
} from '../data/fallbackProgramme';
import type { PublicEventState, PublicProgrammeItem } from '../types/event';

const PROGRAMME_CACHE_KEY = 'eog_public_programme_v1';
const STATE_CACHE_KEY = 'eog_public_state_v1';
const DEMO_STATE_KEY = 'eog_demo_public_state_v1';
const FALLBACK_POLL_MS = 15_000;

function readCachedProgramme(): PublicProgrammeItem[] {
  try {
    const raw = localStorage.getItem(PROGRAMME_CACHE_KEY);
    if (!raw) return FALLBACK_PUBLIC_PROGRAMME;
    const parsed = JSON.parse(raw) as PublicProgrammeItem[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore corrupt/blocked storage
  }
  return FALLBACK_PUBLIC_PROGRAMME;
}

function readCachedState(): PublicEventState {
  try {
    const key = isFirebaseConfigured ? STATE_CACHE_KEY : DEMO_STATE_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as PublicEventState;
      if (parsed && ('currentPublicItemId' in parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }

  return {
    currentPublicItemId: isFirebaseConfigured ? null : SAMPLE_DEFAULT_PUBLIC_ITEM_ID,
    updatedAt: null,
  };
}

function parseTimestamp(value: unknown): number | null {
  if (!value) return null;
  if (typeof value === 'number') return value;
  if (typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return null;
}

export interface LiveProgrammeResult {
  items: PublicProgrammeItem[];
  currentPublicItemId: number | null;
  isLiveConnected: boolean;
  isSampleMode: boolean;
}

export function useLiveProgramme(): LiveProgrammeResult {
  const [items, setItems] = useState<PublicProgrammeItem[]>(readCachedProgramme);
  const [eventState, setEventState] = useState<PublicEventState>(readCachedState);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const pollTimerRef = useRef<number | null>(null);

  const persistProgramme = useCallback((nextItems: PublicProgrammeItem[]) => {
    setItems(nextItems);
    try {
      localStorage.setItem(PROGRAMME_CACHE_KEY, JSON.stringify(nextItems));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const persistState = useCallback((nextState: PublicEventState) => {
    setEventState(nextState);
    try {
      localStorage.setItem(STATE_CACHE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Re-fetch current public item on demand (used on focus, visibilitychange, online, and 15s fallback polling)
  const fetchCurrentStateOnce = useCallback(async () => {
    if (!db || !isFirebaseConfigured) return;
    try {
      const snap = await getDoc(doc(db, 'public', 'state'));
      if (snap.exists()) {
        const data = snap.data();
        const nextId =
          typeof data.currentPublicItemId === 'number' ? data.currentPublicItemId : null;
        persistState({
          currentPublicItemId: nextId,
          updatedAt: parseTimestamp(data.updatedAt),
        });
      }
    } catch {
      // Keep cached state quietly on weak mobile data
    }
  }, [persistState]);

  useEffect(() => {
    // Sample mode (before Firebase credentials are configured): listen to storage events
    // so two local tabs (/admin and /) can still sync live in preview mode.
    if (!db || !isFirebaseConfigured) {
      const handleStorage = (e: StorageEvent) => {
        if (e.key === DEMO_STATE_KEY && e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue) as PublicEventState;
            setEventState(parsed);
          } catch {
            // Ignore malformed data
          }
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }

    const stopPolling = () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };

    const startFallbackPolling = () => {
      if (pollTimerRef.current !== null) return;
      pollTimerRef.current = window.setInterval(() => {
        void fetchCurrentStateOnce();
      }, FALLBACK_POLL_MS);
    };

    // Fetch public programme once (cached in localStorage for weak mobile data)
    void getDoc(doc(db, 'public', 'programme'))
      .then((snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (Array.isArray(data.items) && data.items.length > 0) {
          const normalized: PublicProgrammeItem[] = data.items.map(
            (item: { id: number; title: string; minister?: string | null }, index: number) => ({
              id: Number(item.id),
              publicNumber: index + 1,
              title: String(item.title),
              minister: item.minister ? String(item.minister) : null,
            }),
          );
          persistProgramme(normalized);
        }
      })
      .catch(() => {
        // Fallback/cached programme remains rendered
      });

    // Real-time listener on public/state
    const unsubscribeState = onSnapshot(
      doc(db, 'public', 'state'),
      (snap) => {
        setIsLiveConnected(true);
        stopPolling();
        if (snap.exists()) {
          const data = snap.data();
          const nextId =
            typeof data.currentPublicItemId === 'number' ? data.currentPublicItemId : null;
          persistState({
            currentPublicItemId: nextId,
            updatedAt: parseTimestamp(data.updatedAt),
          });
        }
      },
      () => {
        setIsLiveConnected(false);
        startFallbackPolling();
      },
    );

    const handleRegainAttention = () => {
      if (document.visibilityState === 'visible') {
        void fetchCurrentStateOnce();
      }
    };

    const handleFocus = () => {
      void fetchCurrentStateOnce();
    };

    const handleOnline = () => {
      void fetchCurrentStateOnce();
    };

    const handleOffline = () => {
      setIsLiveConnected(false);
      startFallbackPolling();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleRegainAttention);

    return () => {
      unsubscribeState();
      stopPolling();
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleRegainAttention);
    };
  }, [fetchCurrentStateOnce, persistProgramme, persistState]);

  return {
    items,
    currentPublicItemId: eventState.currentPublicItemId,
    isLiveConnected,
    isSampleMode: !isFirebaseConfigured,
  };
}

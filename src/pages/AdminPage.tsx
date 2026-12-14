import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  EyeOff,
  HeartHandshake,
  ListMusic,
  Lock,
  LogOut,
  Radio,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/admin/ConfirmDialog';
import {
  FULL_ADMIN_PROGRAMME,
  computePublicItemId,
} from '../data/adminProgramme';
import {
  deletePrayerRequest,
  fetchApprovedAdminRole,
  initializeEventDocuments,
  loadAdminProgramme,
  readDemoSession,
  saveDemoSession,
  signInAdmin,
  signOutAdmin,
  subscribeAdminState,
  subscribePrayerRequests,
  togglePrayerRequestPrayed,
  updateLiveHighlight,
  type AdminSession,
} from '../lib/adminService';
import { getLazyAuth, isFirebaseConfigured } from '../lib/firebase';
import type { AdminProgrammeItem, PrayerRequestItem } from '../types/event';

type AdminTab = 'programme' | 'prayers';
type PrayerFilter = 'all' | 'unprayed' | 'prayed';

type PendingAction =
  | { type: 'jump'; targetItem: AdminProgrammeItem; stepDistance: number }
  | { type: 'reset' }
  | { type: 'delete-prayer'; prayer: PrayerRequestItem };

function formatGhanaTime(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Accra',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      day: 'numeric',
      month: 'short',
    }).format(new Date(timestampMs));
  } catch {
    return '';
  }
}

export default function AdminPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('programme');
  const [items, setItems] = useState<AdminProgrammeItem[]>(FULL_ADMIN_PROGRAMME);
  const [needsInit, setNeedsInit] = useState(false);
  const [initBusy, setInitBusy] = useState(false);
  const [currentItemId, setCurrentItemId] = useState<number | null>(null);
  const [savingHighlight, setSavingHighlight] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Prayer requests state (loaded ONLY for prayer_team)
  const [prayers, setPrayers] = useState<PrayerRequestItem[]>([]);
  const [prayerFilter, setPrayerFilter] = useState<PrayerFilter>('all');
  const [prayerError, setPrayerError] = useState<string | null>(null);
  const [prayerBusyId, setPrayerBusyId] = useState<string | null>(null);

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const canManagePrayers = Boolean(session);

  // Restore session on mount
  useEffect(() => {
    let active = true;

    if (!isFirebaseConfigured) {
      setSession(readDemoSession());
      setAuthChecking(false);
      return;
    }

    let unsubscribeAuth: (() => void) | null = null;

    void (async () => {
      const auth = await getLazyAuth();
      if (!auth || !active) {
        setAuthChecking(false);
        return;
      }
      const { onAuthStateChanged, signOut } = await import('firebase/auth');
      unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
        if (!active) return;
        if (!user || user.isAnonymous) {
          setSession(null);
          setAuthChecking(false);
          return;
        }
        const role = await fetchApprovedAdminRole(user.uid);
        if (!active) return;
        if (!role) {
          await signOut(auth);
          setSession(null);
          setLoginError('This account is not authorised for admin access.');
        } else {
          setSession({
            uid: user.uid,
            email: user.email || '',
            role,
          });
        }
        setAuthChecking(false);
      });
    })();

    return () => {
      active = false;
      unsubscribeAuth?.();
    };
  }, []);

  // Load programme + subscribe to live admin state once signed in
  useEffect(() => {
    if (!session) return;
    let active = true;
    setStatusError(null);

    void loadAdminProgramme()
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setNeedsInit(res.needsInitialization);
      })
      .catch(() => {
        if (!active) return;
        setStatusError('Could not load programme from Firestore. Showing local list.');
      });

    const unsubState = subscribeAdminState(
      (nextId) => {
        if (!active) return;
        setCurrentItemId(nextId);
      },
      (msg) => {
        if (!active) return;
        setStatusError(msg);
      },
    );

    return () => {
      active = false;
      unsubState();
    };
  }, [session]);

  // Subscribe to prayer requests for the signed-in operator/admin
  useEffect(() => {
    if (!session) {
      setPrayers([]);
      setActiveTab('programme');
      return;
    }

    setPrayerError(null);
    const unsub = subscribePrayerRequests(
      (list) => setPrayers(list),
      (msg) => setPrayerError(msg),
    );
    return () => unsub();
  }, [session]);

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.sortOrder - b.sortOrder),
    [items],
  );

  const currentIndex = useMemo(
    () =>
      currentItemId === null
        ? -1
        : sortedItems.findIndex((item) => item.id === currentItemId),
    [sortedItems, currentItemId],
  );

  const currentAdminItem = currentIndex >= 0 ? sortedItems[currentIndex] : null;

  const visiblePublicItem = useMemo(() => {
    const publicId = computePublicItemId(sortedItems, currentItemId);
    if (publicId === null) return null;
    const publicOnly = sortedItems.filter((item) => !item.isHidden);
    const idx = publicOnly.findIndex((item) => item.id === publicId);
    if (idx === -1) return null;
    return {
      publicNumber: idx + 1,
      title: publicOnly[idx].title,
    };
  }, [sortedItems, currentItemId]);

  const unprayedCount = useMemo(
    () => prayers.filter((p) => !p.isPrayed).length,
    [prayers],
  );

  const filteredPrayers = useMemo(() => {
    if (prayerFilter === 'unprayed') return prayers.filter((p) => !p.isPrayed);
    if (prayerFilter === 'prayed') return prayers.filter((p) => p.isPrayed);
    return prayers;
  }, [prayers, prayerFilter]);

  const applyHighlight = useCallback(
    async (nextAdminItemId: number | null) => {
      setSavingHighlight(true);
      setStatusError(null);
      try {
        const res = await updateLiveHighlight(sortedItems, nextAdminItemId);
        setCurrentItemId(res.adminItemId);
      } catch {
        setStatusError('Could not update the live highlight. Please check your connection.');
      } finally {
        setSavingHighlight(false);
      }
    },
    [sortedItems],
  );

  const handleNext = () => {
    if (savingHighlight || sortedItems.length === 0) return;
    if (currentIndex === -1) {
      void applyHighlight(sortedItems[0].id);
      return;
    }
    if (currentIndex < sortedItems.length - 1) {
      void applyHighlight(sortedItems[currentIndex + 1].id);
    }
  };

  const handleBack = () => {
    if (savingHighlight || currentIndex <= 0) return;
    void applyHighlight(sortedItems[currentIndex - 1].id);
  };

  const handleTapItem = (targetItem: AdminProgrammeItem, targetIndex: number) => {
    if (savingHighlight) return;
    if (targetItem.id === currentItemId) return;

    // Step distance from current position (moving from "Not started" (-1) to item #1 (0) is 1 step)
    const stepDistance = Math.abs(targetIndex - currentIndex);
    if (stepDistance > 1) {
      setPendingAction({ type: 'jump', targetItem, stepDistance });
      return;
    }
    void applyHighlight(targetItem.id);
  };

  const handleInitializeFirestore = async () => {
    setInitBusy(true);
    setStatusError(null);
    try {
      await initializeEventDocuments();
      setNeedsInit(false);
    } catch {
      setStatusError('Could not initialise programme documents. Check Firestore rules.');
    } finally {
      setInitBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      const nextSession = await signInAdmin(email, password);
      setSession(nextSession);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleDemoQuickLogin = () => {
    const demoSession: AdminSession = {
      uid: 'demo-operator',
      email: 'operator@demo.local',
      role: 'operator',
    };
    saveDemoSession(demoSession);
    setSession(demoSession);
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setSession(null);
    setEmail('');
    setPassword('');
    setPendingAction(null);
  };

  const handleConfirmPending = async () => {
    if (!pendingAction) return;

    if (pendingAction.type === 'jump') {
      const targetId = pendingAction.targetItem.id;
      setPendingAction(null);
      await applyHighlight(targetId);
      return;
    }

    if (pendingAction.type === 'reset') {
      setPendingAction(null);
      await applyHighlight(null);
      return;
    }

    if (pendingAction.type === 'delete-prayer') {
      const targetId = pendingAction.prayer.id;
      setPrayerBusyId(targetId);
      setPendingAction(null);
      try {
        const demoUpdated = await deletePrayerRequest(targetId);
        if (demoUpdated) setPrayers(demoUpdated);
      } catch {
        setPrayerError('Could not delete this prayer request. Please try again.');
      } finally {
        setPrayerBusyId(null);
      }
    }
  };

  const handleTogglePrayed = async (prayer: PrayerRequestItem) => {
    setPrayerBusyId(prayer.id);
    setPrayerError(null);
    try {
      const demoUpdated = await togglePrayerRequestPrayed(prayer.id, !prayer.isPrayed);
      if (demoUpdated) setPrayers(demoUpdated);
    } catch {
      setPrayerError('Could not update prayer status. Please try again.');
    } finally {
      setPrayerBusyId(null);
    }
  };

  // Loading auth state
  if (authChecking) {
    return (
      <div className="eog-atmosphere flex min-h-dvh items-center justify-center px-6">
        <p className="text-[14px] text-[#D8D2EE]">Checking admin session...</p>
      </div>
    );
  }

  // Login screen (no public sign-up)
  if (!session) {
    return (
      <div className="eog-atmosphere flex min-h-dvh flex-col justify-center px-5 py-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="text-center">
            <img
              src="/assets/todah-logo.png"
              alt="The Todah Collective"
              width={64}
              height={64}
              className="mx-auto h-14 w-14 object-contain"
            />
            <h1 className="font-serif-display mt-4 text-[2rem] font-semibold leading-tight text-white">
              Echoes Admin
            </h1>
            <p className="mt-1 text-[13px] text-[#CFC8E8]">
              Main operator sign-in only
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-white/12 bg-[#0B0630]/80 p-5 backdrop-blur-sm">
            {!isFirebaseConfigured && (
              <div className="mb-4 rounded-xl border border-[#FFD29A]/35 bg-[#2A1670]/55 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#FFF2DF]">
                <p className="font-semibold">Preview Mode (Sample Data)</p>
                <p className="mt-1 text-[#E6DEF8]">
                  Firebase is not connected yet. Sign in below to test live syncing with the public
                  page in a second browser window:
                </p>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleDemoQuickLogin}
                    className="min-h-[44px] w-full rounded-xl px-3 py-2 text-[13px] font-bold text-[#05030F]"
                    style={{
                      background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
                    }}
                  >
                    Enter Operator Demo
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-[13px] font-medium text-[#E8E3FA]"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="organiser@example.com"
                  className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-white/16 bg-[#05030F]/80 px-3.5 py-2.5 text-[15px] text-white placeholder:text-[#9D94C0] focus:border-[#FFD29A] focus:outline-none focus:ring-2 focus:ring-[#FFD29A]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[13px] font-medium text-[#E8E3FA]"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-white/16 bg-[#05030F]/80 px-3.5 py-2.5 text-[15px] text-white placeholder:text-[#9D94C0] focus:border-[#FFD29A] focus:outline-none focus:ring-2 focus:ring-[#FFD29A]/30"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#C9514F]/60 bg-[#D20A0A]/20 px-3.5 py-2.5 text-[13px] text-[#FFE4E4]"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px] font-bold text-[#05030F] shadow-[0_6px_24px_rgba(255,140,10,0.28)] hover:opacity-95 disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
                style={{
                  background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
                }}
              >
                <Lock aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                <span>{loginBusy ? 'Signing in...' : 'Sign in'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const canGoBack = currentIndex > 0 && !savingHighlight;
  const canGoNext =
    sortedItems.length > 0 && currentIndex < sortedItems.length - 1 && !savingHighlight;

  return (
    <div className="eog-atmosphere min-h-dvh pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/12 bg-[#07041A]/92 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-serif-display truncate text-[1.45rem] font-semibold leading-none text-white">
                Echoes Admin
              </h1>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FFD29A]/35 bg-[#2A1670]/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFE8C6]">
                <ShieldCheck aria-hidden="true" strokeWidth={1.75} className="h-3 w-3" />
                <span>Operator</span>
              </span>
            </div>
            {!isFirebaseConfigured && (
              <p className="mt-1 text-[11px] text-[#FFD29A]">
                Sample mode — changes sync locally across tabs
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeTab === 'programme' && (
              <button
                type="button"
                disabled={savingHighlight || currentItemId === null}
                onClick={() => setPendingAction({ type: 'reset' })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/16 bg-white/8 px-3 py-2 text-[12.5px] font-semibold text-white hover:bg-white/14 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
              >
                <RotateCcw aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/16 bg-white/8 px-2.5 text-[#DDD7F2] hover:bg-white/14 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              <LogOut aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Role-gated Tab Bar (shown only when prayer_team can access both tabs) */}
        {canManagePrayers && (
          <div className="mx-auto mt-3 grid max-w-lg grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('programme')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                activeTab === 'programme'
                  ? 'bg-[#2A1670] text-[#FFD29A] ring-1 ring-[#FFD29A]/40'
                  : 'bg-white/6 text-[#D5CFE9] hover:text-white'
              }`}
            >
              <ListMusic aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
              <span>Programme</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prayers')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                activeTab === 'prayers'
                  ? 'bg-[#2A1670] text-[#FFD29A] ring-1 ring-[#FFD29A]/40'
                  : 'bg-white/6 text-[#D5CFE9] hover:text-white'
              }`}
            >
              <HeartHandshake aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
              <span>Prayer Requests</span>
              {unprayedCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#D20A0A] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {unprayedCount}
                </span>
              )}
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-lg px-4 pt-4">
        {/* One-click Firestore setup banner for first-time Firebase setup */}
        {needsInit && isFirebaseConfigured && (
          <div className="mb-4 rounded-2xl border border-[#FFD29A]/45 bg-[#2A1670]/70 p-4">
            <div className="flex items-start gap-2.5">
              <Database
                aria-hidden="true"
                strokeWidth={1.75}
                className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD29A]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-white">
                  First-time Firestore setup needed
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#E3DEF5]">
                  Tap below once to create the public and admin programme documents in Cloud
                  Firestore.
                </p>
                <button
                  type="button"
                  disabled={initBusy}
                  onClick={handleInitializeFirestore}
                  className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-[13px] font-bold text-[#05030F] disabled:opacity-50"
                  style={{
                    background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
                  }}
                >
                  {initBusy ? 'Setting up programme...' : 'Set up event programme'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PROGRAMME TAB */}
        {activeTab === 'programme' && (
          <div>
            {/* Live status summary banner */}
            <div className="rounded-2xl border border-white/12 bg-[#0B0630]/80 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[#C8C0E4]">Currently active</span>
                {currentAdminItem && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#D20A0A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Radio aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
                    <span>Live</span>
                  </span>
                )}
              </div>

              {currentAdminItem ? (
                <>
                  <p className="mt-1.5 text-[16px] font-bold text-white">
                    {currentAdminItem.sortOrder}. {currentAdminItem.title}
                  </p>
                  {currentAdminItem.minister && (
                    <p className="mt-0.5 text-[13px] text-[#FFE8C6]">
                      {currentAdminItem.minister}
                    </p>
                  )}
                  {currentAdminItem.isHidden && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#FFD29A]/35 bg-[#2A1670]/70 px-2.5 py-1 text-[12px] text-[#FFE6C2]">
                      <EyeOff aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
                      <span>
                        Hidden from guests — public page stays on{' '}
                        <strong>
                          {visiblePublicItem
                            ? `#${visiblePublicItem.publicNumber} ${visiblePublicItem.title}`
                            : 'Not started'}
                        </strong>
                      </span>
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-1 text-[14.5px] text-[#DDD7F2]">
                  Not started yet — tap <strong>Next</strong> or any item below to begin.
                </p>
              )}
            </div>

            {statusError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-[#C9514F]/60 bg-[#D20A0A]/20 px-3.5 py-2.5 text-[13px] text-[#FFE4E4]"
              >
                {statusError}
              </p>
            )}

            {/* Full 13-item schedule with admin-only times and hidden badges */}
            <div className="mt-4 space-y-2.5">
              {sortedItems.map((item, idx) => {
                const isCurrent = item.id === currentItemId;
                const isCompleted = currentIndex > idx;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={savingHighlight}
                    onClick={() => handleTapItem(item, idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A] ${
                      isCurrent
                        ? 'border-[#FFD29A]/65 bg-gradient-to-br from-[#2A1670] via-[#1C0F56] to-[#12083B] shadow-[0_0_24px_rgba(255,140,10,0.22)]'
                        : isCompleted
                          ? 'border-white/[0.06] bg-[#0B0630]/40 opacity-60 hover:opacity-85'
                          : 'border-white/10 bg-[#0B0630]/65 hover:border-white/20'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                          isCurrent
                            ? 'bg-[#D20A0A] text-white'
                            : isCompleted
                              ? 'bg-white/10 text-white/60'
                              : 'bg-white/12 text-white'
                        }`}
                      >
                        {isCompleted ? (
                          <Check strokeWidth={2} className="h-3.5 w-3.5" />
                        ) : (
                          item.sortOrder
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14.5px] font-semibold leading-snug text-white">
                            {item.title}
                          </span>
                          {item.isHidden && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#C9514F]/60 bg-[#C9514F]/20 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#FFD6D5]">
                              <EyeOff aria-hidden="true" strokeWidth={1.75} className="h-3 w-3" />
                              <span>Hidden</span>
                            </span>
                          )}
                        </div>

                        {item.minister && (
                          <p className="mt-0.5 text-[12.5px] text-[#D7D0EC]">{item.minister}</p>
                        )}
                      </div>
                    </div>

                    {/* Admin-only time */}
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium tabular-nums text-[#FFD29A]">
                        <Clock aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
                        <span>{item.adminTime ?? '—'}</span>
                      </span>
                      {isCurrent && (
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#FFD29A]">
                          Now
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PRAYER REQUESTS TAB (prayer_team ONLY) */}
        {activeTab === 'prayers' && canManagePrayers && (
          <div>
            {/* Filter pills */}
            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${prayers.length})` },
                  { id: 'unprayed', label: `To pray (${unprayedCount})` },
                  { id: 'prayed', label: `Prayed (${prayers.length - unprayedCount})` },
                ] as const
              ).map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setPrayerFilter(filter.id)}
                  className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                    prayerFilter === filter.id
                      ? 'bg-[#2A1670] text-[#FFD29A] ring-1 ring-[#FFD29A]/45'
                      : 'border border-white/12 bg-[#0B0630]/60 text-[#D4CEE9] hover:text-white'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {prayerError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-[#C9514F]/60 bg-[#D20A0A]/20 px-3.5 py-2.5 text-[13px] text-[#FFE4E4]"
              >
                {prayerError}
              </p>
            )}

            {filteredPrayers.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#0B0630]/55 px-5 py-10 text-center">
                <HeartHandshake
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="mx-auto h-8 w-8 text-[#FFD29A]/75"
                />
                <p className="mt-3 text-[14.5px] font-medium text-white">
                  No prayer requests here yet
                </p>
                <p className="mt-1 text-[13px] text-[#C8C0E4]">
                  New requests from guests will appear automatically at the top.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {filteredPrayers.map((prayer) => {
                  const isBusy = prayerBusyId === prayer.id;
                  return (
                    <li
                      key={prayer.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        prayer.isPrayed
                          ? 'border-white/[0.08] bg-[#0B0630]/45 opacity-80'
                          : 'border-white/14 bg-[#0B0630]/75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[14px] font-semibold text-white">
                            {prayer.name || 'Anonymous'}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#BCB4DA]">
                            {formatGhanaTime(prayer.createdAt)}
                          </p>
                        </div>

                        {prayer.isPrayed && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                            <Check aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
                            <span>Prayed</span>
                          </span>
                        )}
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-[14px] leading-relaxed text-[#EFEBF9]">
                        {prayer.request}
                      </p>

                      <div className="mt-4 flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePrayed(prayer)}
                          className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors disabled:opacity-50 ${
                            prayer.isPrayed
                              ? 'border border-white/18 bg-white/8 text-[#E4DFF5] hover:bg-white/14'
                              : 'bg-[#2A1670] text-[#FFD29A] ring-1 ring-[#FFD29A]/35 hover:bg-[#3A2194]'
                          }`}
                        >
                          <Check aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                          <span>{prayer.isPrayed ? 'Mark as unprayed' : 'Mark as prayed'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setPendingAction({ type: 'delete-prayer', prayer })}
                          aria-label="Delete prayer request"
                          className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-[#C9514F]/45 bg-[#D20A0A]/15 px-3 text-[#FFD2D2] hover:bg-[#D20A0A]/30 disabled:opacity-50"
                        >
                          <Trash2 aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </main>

      {/* Sticky One-Handed Bottom Control Bar (Programme tab) */}
      {activeTab === 'programme' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-[#07041A]/94 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md">
          <div className="mx-auto grid max-w-lg grid-cols-[1fr_1.5fr] gap-3">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={handleBack}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-white/18 bg-white/10 px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-white/16 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              <ChevronLeft aria-hidden="true" strokeWidth={2} className="h-5 w-5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={handleNext}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-5 py-3 text-[16px] font-bold text-[#05030F] shadow-[0_8px_24px_rgba(255,140,10,0.3)] transition-opacity hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
              style={{
                background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
              }}
            >
              <span>{currentIndex === -1 ? 'Start Programme' : 'Next'}</span>
              <ChevronRight aria-hidden="true" strokeWidth={2} className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation modal for multi-step jumps, Reset, and Prayer deletion */}
      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction?.type === 'jump'
            ? `Move ${pendingAction.stepDistance} steps?`
            : pendingAction?.type === 'reset'
              ? 'Reset live programme?'
              : 'Delete prayer request?'
        }
        description={
          pendingAction?.type === 'jump'
            ? `You are moving more than one step to #${pendingAction.targetItem.sortOrder} ${pendingAction.targetItem.title}. This updates the live page for guests immediately.`
            : pendingAction?.type === 'reset'
              ? 'No programme item will be highlighted as "Now" on the guest page until you press Start Programme or tap an item.'
              : 'This prayer request will be permanently deleted and cannot be recovered.'
        }
        confirmLabel={
          pendingAction?.type === 'jump'
            ? 'Move here'
            : pendingAction?.type === 'reset'
              ? 'Reset now'
              : 'Delete'
        }
        destructive={pendingAction?.type === 'reset' || pendingAction?.type === 'delete-prayer'}
        busy={savingHighlight || prayerBusyId !== null}
        onConfirm={handleConfirmPending}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

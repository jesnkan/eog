import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Gift,
  Heart,
  HeartHandshake,
  ListMusic,
  Lock,
  ScanLine,
} from 'lucide-react';
import QRCode from 'qrcode';
import { EchoesLogo } from '../components/EchoesLogo';
import { PROMO_CONFIG } from '../data/promoConfig';

type SceneId = keyof typeof PROMO_CONFIG.timings;

const STAGE_W = 1920;
const STAGE_H = 1080;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/** Smooth 0..1 progress within [start, end] relative to current elapsed time */
function seg(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return easeOutCubic((t - start) / (end - start));
}

function linearSeg(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

function getActiveScene(t: number): SceneId {
  const { timings } = PROMO_CONFIG;
  if (t < timings.intro.end) return 'intro';
  if (t < timings.scan.end) return 'scan';
  if (t < timings.open.end) return 'open';
  if (t < timings.amount.end) return 'amount';
  if (t < timings.optional.end) return 'optional';
  if (t < timings.tap.end) return 'tap';
  return 'thanks';
}

function StepBadge({ label }: { label: string }) {
  return (
    <div className="absolute top-14 left-16 z-30 flex items-center gap-4">
      <span className="h-12 w-2 rounded-full bg-gradient-to-b from-[#FFD29A] via-[#FF8C0A] to-[#C9514F]" />
      <p className="text-[52px] font-bold tracking-[0.01em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
        {label}
      </p>
    </div>
  );
}

function EchoRipple({
  progress,
  size = 160,
  color = '#FFD29A',
}: {
  progress: number;
  size?: number;
  color?: string;
}) {
  if (progress <= 0 || progress >= 1) return null;
  const scale1 = 0.55 + progress * 1.65;
  const opacity1 = (1 - progress) * 0.85;
  const p2 = clamp01((progress - 0.16) / 0.84);
  const scale2 = 0.55 + p2 * 1.85;
  const opacity2 = p2 > 0 && p2 < 1 ? (1 - p2) * 0.6 : 0;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ width: size, height: size }}
    >
      <span
        className="absolute inset-0 rounded-full border-4"
        style={{
          borderColor: color,
          transform: `scale(${scale1})`,
          opacity: opacity1,
        }}
      />
      {opacity2 > 0 && (
        <span
          className="absolute inset-0 rounded-full border-[3px]"
          style={{
            borderColor: '#C9514F',
            transform: `scale(${scale2})`,
            opacity: opacity2,
          }}
        />
      )}
    </span>
  );
}

function Fingertip({
  visible,
  pressProgress,
  rippleProgress,
}: {
  visible: boolean;
  pressProgress: number;
  rippleProgress: number;
}) {
  if (!visible) return null;
  const scale = 1 - Math.sin(clamp01(pressProgress) * Math.PI) * 0.22;

  return (
    <div className="pointer-events-none relative flex items-center justify-center">
      <EchoRipple progress={rippleProgress} size={136} />
      <div
        className="h-14 w-14 rounded-full border-4 border-[#FFD29A] bg-white/90 shadow-[0_0_28px_rgba(255,210,154,0.85)]"
        style={{ transform: `scale(${scale})` }}
      />
    </div>
  );
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[860px] w-[460px] shrink-0 rounded-[58px] border-[7px] border-white/25 bg-[#07041A] p-4 shadow-[0_32px_90px_rgba(0,0,0,0.75),0_0_50px_rgba(91,46,230,0.28)]">
      {/* Generic speaker / camera pill — no brand marks */}
      <div className="mx-auto mb-3 h-4 w-28 rounded-full bg-white/15" />
      <div className="relative h-[786px] w-full overflow-hidden rounded-[40px] border border-white/12 bg-[#05030F]">
        {children}
      </div>
    </div>
  );
}

export default function PromoPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [qrSvgUrl, setQrSvgUrl] = useState<string>('');

  const rafRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);

  // Generate real scannable QR code once for PROMO_CONFIG.qrTargetUrl
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(PROMO_CONFIG.qrTargetUrl, {
      width: 520,
      margin: 2,
      color: {
        dark: '#05030F',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (active) setQrSvgUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  // Fit 1920x1080 stage cleanly into any viewport
  useEffect(() => {
    const updateScale = () => {
      const sw = window.innerWidth / STAGE_W;
      const sh = window.innerHeight / STAGE_H;
      setScale(Math.min(sw, sh));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Playback loop: auto-plays once and holds the final frame at totalDuration
  useEffect(() => {
    if (!playing) return;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= PROMO_CONFIG.totalDuration) {
          setPlaying(false);
          return PROMO_CONFIG.totalDuration;
        }
        return next;
      });

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const restart = useCallback(() => {
    setElapsed(0);
    setPlaying(true);
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((wasPlaying) => {
      if (!wasPlaying && elapsed >= PROMO_CONFIG.totalDuration) {
        setElapsed(0);
      }
      return !wasPlaying;
    });
  }, [elapsed]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current ?? document.documentElement;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }, []);

  // Keyboard shortcuts: Space = play/pause, R = restart, F = fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        restart();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, restart, toggleFullscreen]);

  const activeScene = useMemo(() => getActiveScene(elapsed), [elapsed]);
  const { timings } = PROMO_CONFIG;

  const sceneClass = (id: SceneId) => {
    const isActive = activeScene === id;
    return `absolute inset-0 transition-[opacity,filter] duration-[400ms] ease-out ${
      isActive ? 'opacity-100 blur-none z-10' : 'pointer-events-none opacity-0 blur-[10px] z-0'
    }`;
  };

  // Scene-specific animation timelines
  // 1. Intro (0..3s)
  const introP = seg(elapsed, 0, 1.5);
  const introTextP = seg(elapsed, 0.7, 1.9);

  // 2. Scan (3..8s)
  const scanT = elapsed - timings.scan.start;
  const phoneSlideP = seg(scanT, 0.3, 1.5);
  const cornersSnapP = seg(scanT, 1.2, 2.0);
  const scanLineP = linearSeg(scanT, 1.7, 3.1);
  const scanRippleP = linearSeg(scanT, 3.1, 4.1);
  const bannerSlideP = seg(scanT, 3.3, 4.1);

  // 3. Open (8..11s)
  const openT = elapsed - timings.open.start;
  const loaderFlashOpacity =
    openT < 0.85 ? 1 - linearSeg(openT, 0.45, 0.85) : 0;
  const tapSupportPressP = linearSeg(openT, 1.2, 1.65);
  const tapSupportRippleP = linearSeg(openT, 1.35, 2.25);
  const supportSlideUpP = seg(openT, 1.75, 2.55);

  // 4. Amount (11..16s)
  const amtT = elapsed - timings.amount.start;
  const tapOtherPressP = linearSeg(amtT, 0.9, 1.35);
  const tapOtherRippleP = linearSeg(amtT, 1.05, 1.9);
  const keypadSlideP = seg(amtT, 1.45, 2.2);
  const typedDigitsCount =
    amtT < 2.5 ? 0 : amtT < 3.0 ? 1 : amtT < 3.45 ? 2 : 3;
  const typedText = PROMO_CONFIG.amount.typedAmount.slice(0, typedDigitsCount);

  // 5. Optional details (16..21s)
  const optT = elapsed - timings.optional.start;
  const optFieldsP = seg(optT, 0.25, 1.1);
  const optCalloutP = seg(optT, 0.9, 1.8);

  // 6. Tap Support (21..25s)
  const tapT = elapsed - timings.tap.start;
  const tapBtnPressP = linearSeg(tapT, 0.95, 1.4);
  const tapBtnRippleP = linearSeg(tapT, 1.1, 2.0);
  const securePanelP = seg(tapT, 1.95, 2.75);

  // 7. Thank you (25..28s)
  const thxT = elapsed - timings.thanks.start;
  const checkDrawP = seg(thxT, 0.15, 1.05);
  const thxTextP = seg(thxT, 0.55, 1.45);
  const thxLogoP = seg(thxT, 1.15, 2.15);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 flex cursor-none items-center justify-center overflow-hidden bg-[#05030F] select-none"
    >
      <div
        className="eog-atmosphere relative overflow-hidden"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* ============================================================
            SCENE 1: INTRO (0 to 3s)
            ============================================================ */}
        <section className={sceneClass('intro')}>
          <div className="flex h-full flex-col items-center justify-center px-24 text-center">
            <div
              className="w-[620px]"
              style={{
                opacity: introP,
                filter: `blur(${(1 - introP) * 18}px)`,
                transform: `scale(${0.93 + introP * 0.07})`,
              }}
            >
              <EchoesLogo priority />
            </div>

            <div
              style={{
                opacity: introTextP,
                transform: `translateY(${(1 - introTextP) * 24}px)`,
              }}
            >
              <h1 className="font-serif-display mt-10 text-[92px] font-semibold leading-none text-white">
                {PROMO_CONFIG.intro.heading}
              </h1>
              <p className="mt-6 text-[46px] font-medium text-[#E8C589]">
                {PROMO_CONFIG.intro.subtext}
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 2: SCAN (3 to 8s)
            ============================================================ */}
        <section className={sceneClass('scan')}>
          <StepBadge label={PROMO_CONFIG.scan.stepLabel} />

          <div className="flex h-full items-center justify-center gap-28 px-24 pt-16">
            {/* White welcome board with real QR code on the left */}
            <div className="flex w-[640px] flex-col items-center rounded-[42px] bg-white px-12 py-12 text-center shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <p className="font-serif-display text-[56px] font-bold leading-tight text-[#05030F]">
                {PROMO_CONFIG.scan.boardTitle}
              </p>
              <p className="mt-2 text-[44px] font-semibold text-[#5B2EE6]">
                {PROMO_CONFIG.scan.boardPrompt}
              </p>

              <div className="mt-6 rounded-3xl border-4 border-[#0B0630]/12 bg-white p-4">
                {qrSvgUrl ? (
                  <img
                    src={qrSvgUrl}
                    alt="QR code to Echoes of Gratitude Support page"
                    className="h-[390px] w-[390px]"
                  />
                ) : (
                  <div className="h-[390px] w-[390px] bg-slate-100" />
                )}
              </div>
            </div>

            {/* Generic phone coming up from the right */}
            <div
              className="flex flex-col items-center gap-8"
              style={{
                opacity: phoneSlideP,
                transform: `translateX(${(1 - phoneSlideP) * 180}px)`,
              }}
            >
              <PhoneFrame>
                <div className="relative flex h-full flex-col items-center justify-center bg-[#070514] px-6">
                  {/* Simulated camera viewfinder */}
                  <div className="relative flex h-[340px] w-[340px] items-center justify-center rounded-3xl bg-white/95 p-4">
                    {qrSvgUrl && (
                      <img
                        src={qrSvgUrl}
                        alt=""
                        className="h-full w-full opacity-90"
                      />
                    )}

                    {/* Four scan corners snapping onto the code */}
                    {[
                      'top-2 left-2 border-t-[6px] border-l-[6px] rounded-tl-2xl',
                      'top-2 right-2 border-t-[6px] border-r-[6px] rounded-tr-2xl',
                      'bottom-2 left-2 border-b-[6px] border-l-[6px] rounded-bl-2xl',
                      'bottom-2 right-2 border-b-[6px] border-r-[6px] rounded-br-2xl',
                    ].map((cls, i) => (
                      <span
                        key={i}
                        className={`absolute h-12 w-12 border-[#FF8C0A] ${cls}`}
                        style={{
                          transform: `scale(${1.28 - cornersSnapP * 0.28})`,
                          opacity: cornersSnapP,
                        }}
                      />
                    ))}

                    {/* Sweeping light scan line */}
                    {scanLineP > 0 && scanLineP < 1 && (
                      <span
                        className="absolute inset-x-3 h-1.5 rounded-full bg-gradient-to-r from-transparent via-[#FF8C0A] to-transparent shadow-[0_0_20px_#FF8C0A]"
                        style={{
                          top: `${10 + scanLineP * 80}%`,
                        }}
                      />
                    )}

                    <EchoRipple progress={scanRippleP} size={220} color="#FF8C0A" />
                  </div>

                  <p className="mt-6 flex items-center gap-3 text-[44px] font-medium text-[#D8D0F0]">
                    <ScanLine strokeWidth={1.75} className="h-10 w-10 text-[#FFD29A]" />
                    <span>Scanning...</span>
                  </p>

                  {/* Banner sliding down inside phone */}
                  <div
                    className="absolute inset-x-5 top-8 rounded-3xl border-2 border-[#FFD29A]/60 bg-[#1B0F4D]/95 px-6 py-5 shadow-[0_16px_40px_rgba(0,0,0,0.65)]"
                    style={{
                      opacity: bannerSlideP,
                      transform: `translateY(${(1 - bannerSlideP) * -90}px)`,
                    }}
                  >
                    <p className="text-[44px] font-bold leading-tight text-white">
                      {PROMO_CONFIG.scan.bannerTitle}
                    </p>
                    <p className="mt-1 text-[44px] font-semibold text-[#FFD29A]">
                      {PROMO_CONFIG.scan.bannerSubtitle}
                    </p>
                  </div>
                </div>
              </PhoneFrame>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 3: OPEN THE SITE (8 to 11s)
            ============================================================ */}
        <section className={sceneClass('open')}>
          <StepBadge label={PROMO_CONFIG.open.stepLabel} />

          <div className="flex h-full items-center justify-center gap-24 px-24 pt-14">
            <PhoneFrame>
              <div className="relative h-full w-full overflow-hidden bg-[#05030F]">
                {/* Public landing page inside phone */}
                <div className="flex h-full flex-col justify-between px-5 pt-7 pb-5 text-center">
                  <div className="flex flex-col items-center">
                    <div className="mx-auto w-[240px]">
                      <EchoesLogo />
                    </div>
                    <p className="font-serif-display mt-3 text-[40px] italic leading-snug text-[#FFF8EF]">
                      “I Came to Say Thank You Lord”
                    </p>
                    <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FFD29A] to-[#FF8C0A] px-6 py-3 text-[34px] font-bold text-[#05030F]">
                      <ListMusic strokeWidth={1.75} className="h-7 w-7" />
                      <span>View Programme</span>
                    </div>

                    {/* Glowing Support & Offerings button under View Programme */}
                    <div className="mt-3.5 inline-flex items-center gap-2 rounded-full border-2 border-[#FFD29A]/70 bg-gradient-to-r from-[#2A1670] via-[#381C8C] to-[#2A1670] px-6 py-2.5 text-[28px] font-semibold text-[#FFF1DA] shadow-[0_0_24px_rgba(255,140,10,0.38),0_0_14px_rgba(91,46,230,0.45)]">
                      <Gift strokeWidth={1.75} className="h-6 w-6 text-[#FFD29A]" />
                      <span>Support &amp; Offerings</span>
                    </div>
                  </div>

                  {/* Bottom navigation inside phone */}
                  <div className="relative grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-[#0B0630]/90 p-2.5">
                    <div className="flex flex-col items-center py-2 text-[#CFC8E8]">
                      <ListMusic strokeWidth={1.75} className="h-9 w-9" />
                      <span className="mt-1 text-[20px] font-semibold">Programme</span>
                    </div>

                    <div className="relative flex flex-col items-center rounded-xl bg-[#2A1670] py-2 text-[#FFD29A]">
                      <Gift strokeWidth={1.75} className="h-9 w-9" />
                      <span className="mt-1 text-[20px] font-semibold">
                        {PROMO_CONFIG.open.bottomNavLabel}
                      </span>

                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <Fingertip
                          visible={openT >= 1.0 && openT <= 1.85}
                          pressProgress={tapSupportPressP}
                          rippleProgress={tapSupportRippleP}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col items-center py-2 text-[#CFC8E8]">
                      <HeartHandshake strokeWidth={1.75} className="h-9 w-9" />
                      <span className="mt-1 text-[20px] font-semibold">Prayer</span>
                    </div>
                  </div>
                </div>

                {/* Support page sliding up after tap */}
                <div
                  className="eog-atmosphere absolute inset-0 flex flex-col items-center justify-center px-7 text-center"
                  style={{
                    transform: `translateY(${(1 - supportSlideUpP) * 100}%)`,
                  }}
                >
                  <Gift strokeWidth={1.5} className="h-14 w-14 text-[#E8C589]" />
                  <h2 className="font-serif-display mt-3 text-[64px] font-semibold text-white">
                    Support
                  </h2>
                  <p className="mt-3 text-[44px] leading-snug text-[#DDD6F0]">
                    Offerings &amp; donations
                  </p>
                </div>

                {/* Brief loader flash at start of Scene 3 */}
                {loaderFlashOpacity > 0 && (
                  <div
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[#05030F]"
                    style={{ opacity: loaderFlashOpacity }}
                  >
                    <div className="w-[260px]">
                      <EchoesLogo />
                    </div>
                  </div>
                )}
              </div>
            </PhoneFrame>

            <div className="max-w-[780px]">
              <h2 className="font-serif-display text-[84px] font-semibold leading-[1.08] text-white">
                {PROMO_CONFIG.open.callout}
              </h2>
              <p className="mt-6 text-[46px] leading-relaxed text-[#E8C589]">
                One tap from the home screen or bottom bar
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 4: ENTER THE AMOUNT (11 to 16s)
            ============================================================ */}
        <section className={sceneClass('amount')}>
          <StepBadge label={PROMO_CONFIG.amount.stepLabel} />

          <div className="flex h-full items-center justify-center gap-24 px-24 pt-14">
            <PhoneFrame>
              <div className="eog-atmosphere relative flex h-full flex-col justify-between px-6 pt-8 pb-6">
                <div>
                  <h2 className="font-serif-display text-center text-[56px] font-semibold text-white">
                    Support
                  </h2>

                  {/* Amount chips matching GiveSection layout */}
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {PROMO_CONFIG.amount.chips.map((chip) => {
                      const isOther = chip === 'Other';
                      const active = isOther && amtT >= 1.2;
                      return (
                        <div
                          key={chip}
                          className={`relative flex min-h-[76px] items-center justify-center rounded-full border-2 text-[34px] font-bold transition-colors ${
                            active
                              ? 'border-[#FFD29A] bg-[#2A1670] text-[#FFD29A]'
                              : 'border-white/25 text-white'
                          }`}
                        >
                          <span>{chip}</span>
                          {isOther && (
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                              <Fingertip
                                visible={amtT >= 0.7 && amtT <= 1.55}
                                pressProgress={tapOtherPressP}
                                rippleProgress={tapOtherRippleP}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Typed amount input */}
                  <div className="mt-7 border-b-2 border-[#FFD29A] pb-3">
                    <div className="flex items-baseline gap-3">
                      <span className="text-[44px] font-semibold text-[#E8C589]">
                        {PROMO_CONFIG.amount.currency}
                      </span>
                      <span className="text-[58px] font-bold tabular-nums text-white">
                        {typedText}
                        <span className="ml-1 inline-block h-12 w-1 animate-pulse bg-[#FFD29A] align-middle" />
                      </span>
                    </div>
                  </div>
                </div>

                {/* Numeric keypad sliding up */}
                <div
                  className="grid grid-cols-3 gap-2.5 rounded-3xl border border-white/12 bg-[#0B0630]/95 p-3.5"
                  style={{
                    opacity: keypadSlideP,
                    transform: `translateY(${(1 - keypadSlideP) * 160}px)`,
                  }}
                >
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(
                    (k, idx) => (
                      <div
                        key={idx}
                        className={`flex h-16 items-center justify-center rounded-2xl text-[38px] font-semibold ${
                          k ? 'bg-white/10 text-white' : ''
                        }`}
                      >
                        {k}
                      </div>
                    ),
                  )}
                </div>
              </div>
            </PhoneFrame>

            <div className="max-w-[780px]">
              <h2 className="font-serif-display text-[84px] font-semibold leading-[1.08] text-white">
                {PROMO_CONFIG.amount.callout}
              </h2>
              <p className="mt-6 text-[46px] leading-relaxed text-[#E8C589]">
                Any offering in GH₵ — Mobile Money or Card
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 5: OPTIONAL DETAILS (16 to 21s)
            ============================================================ */}
        <section className={sceneClass('optional')}>
          <StepBadge label={PROMO_CONFIG.optional.stepLabel} />

          <div className="flex h-full items-center justify-center gap-24 px-24 pt-14">
            <PhoneFrame>
              <div
                className="eog-atmosphere flex h-full flex-col justify-center gap-10 px-7"
                style={{
                  opacity: optFieldsP,
                  transform: `translateY(${(1 - optFieldsP) * 28}px)`,
                }}
              >
                {/* Name field (empty + Optional badge) */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[36px] font-semibold text-white">
                      {PROMO_CONFIG.optional.nameLabel}
                    </span>
                    <span className="rounded-full border border-[#FFD29A]/50 bg-[#2A1670]/80 px-4 py-1 text-[26px] font-semibold text-[#FFD29A]">
                      {PROMO_CONFIG.optional.badge}
                    </span>
                  </div>
                  <div className="mt-3 h-16 border-b-2 border-white/30" />
                </div>

                {/* Email field (empty + Optional badge) */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[36px] font-semibold text-white">
                      {PROMO_CONFIG.optional.emailLabel}
                    </span>
                    <span className="rounded-full border border-[#FFD29A]/50 bg-[#2A1670]/80 px-4 py-1 text-[26px] font-semibold text-[#FFD29A]">
                      {PROMO_CONFIG.optional.badge}
                    </span>
                  </div>
                  <div className="mt-3 h-16 border-b-2 border-white/30" />
                </div>
              </div>
            </PhoneFrame>

            <div
              className="max-w-[780px]"
              style={{
                opacity: optCalloutP,
                transform: `translateY(${(1 - optCalloutP) * 24}px)`,
              }}
            >
              <h2 className="font-serif-display text-[84px] font-semibold leading-[1.08] text-white">
                {PROMO_CONFIG.optional.callout}
              </h2>
              <p className="mt-6 text-[46px] leading-relaxed text-[#E8C589]">
                {PROMO_CONFIG.optional.subCallout}
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 6: TAP SUPPORT -> SECURE PANEL (21 to 25s)
            ============================================================ */}
        <section className={sceneClass('tap')}>
          <StepBadge label={PROMO_CONFIG.tap.stepLabel} />

          <div className="flex h-full items-center justify-center gap-24 px-24 pt-14">
            <PhoneFrame>
              <div className="eog-atmosphere relative flex h-full flex-col justify-center px-7">
                {/* Support button */}
                <div className="relative">
                  <div
                    className="flex min-h-[104px] items-center justify-center gap-3 rounded-full px-6 text-[34px] font-bold text-[#05030F] shadow-[0_12px_36px_rgba(255,140,10,0.45)]"
                    style={{
                      background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
                      transform: `scale(${1 + Math.sin(tapT * 5) * 0.025})`,
                    }}
                  >
                    <Heart strokeWidth={2} className="h-9 w-9" />
                    <span>{PROMO_CONFIG.tap.buttonLabel}</span>
                  </div>

                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <Fingertip
                      visible={tapT >= 0.7 && tapT <= 1.85}
                      pressProgress={tapBtnPressP}
                      rippleProgress={tapBtnRippleP}
                    />
                  </div>
                </div>

                {/* Clean secure-payment overlay (no gateway/card/MoMo/PIN screens) */}
                <div
                  className="eog-atmosphere absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
                  style={{
                    opacity: securePanelP,
                    filter: `blur(${(1 - securePanelP) * 10}px)`,
                  }}
                >
                  <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#FFD29A]/50 bg-[#2A1670]/70 shadow-[0_0_40px_rgba(255,140,10,0.3)]">
                    <Lock strokeWidth={1.75} className="h-14 w-14 text-[#FFD29A]" />
                  </div>
                  <p className="font-serif-display mt-8 text-[48px] font-semibold leading-tight text-white">
                    {PROMO_CONFIG.tap.secureTitle}
                  </p>
                </div>
              </div>
            </PhoneFrame>

            <div className="max-w-[780px]">
              <h2 className="font-serif-display text-[84px] font-semibold leading-[1.08] text-white">
                {PROMO_CONFIG.tap.callout}
              </h2>
              <p className="mt-6 text-[46px] leading-relaxed text-[#E8C589]">
                {PROMO_CONFIG.tap.secureTitle}
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCENE 7: THANK YOU (25 to 28s, holds final frame)
            ============================================================ */}
        <section className={sceneClass('thanks')}>
          <div className="flex h-full flex-col items-center justify-center px-24 text-center">
            {/* Self-drawing check mark */}
            <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-2 border-[#FFD29A]/60 bg-[#2A1670]/60 shadow-[0_0_50px_rgba(255,140,10,0.35)]">
              <svg viewBox="0 0 80 80" className="h-24 w-24" fill="none">
                <path
                  d="M20 42 L34 56 L62 24"
                  stroke="#FFD29A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="68"
                  strokeDashoffset={68 * (1 - checkDrawP)}
                />
              </svg>
              <Check className="sr-only" />
            </div>

            <div
              style={{
                opacity: thxTextP,
                transform: `translateY(${(1 - thxTextP) * 20}px)`,
              }}
            >
              <h1 className="font-serif-display mt-8 text-[104px] font-semibold leading-none text-white">
                {PROMO_CONFIG.thanks.heading}
              </h1>
              <p className="mt-5 text-[48px] font-medium text-[#E8C589]">
                {PROMO_CONFIG.thanks.subtext}
              </p>
            </div>

            {/* Echoes logo & soft rings underneath */}
            <div
              className="relative mt-14 flex items-center justify-center"
              style={{ opacity: thxLogoP }}
            >
              <span className="pointer-events-none absolute h-72 w-72 rounded-full border border-[#FFD29A]/25" />
              <span className="pointer-events-none absolute h-96 w-96 rounded-full border border-[#5B2EE6]/30" />
              <div className="w-[380px]">
                <EchoesLogo />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export interface PromoSceneTiming {
  id: 'intro' | 'scan' | 'open' | 'amount' | 'optional' | 'tap' | 'thanks';
  start: number;
  end: number;
}

/**
 * Single editable configuration object for /promo.
 * Adjust any scene timing (seconds), text, sample amount, or QR URL here.
 */
export const PROMO_CONFIG = {
  totalDuration: 28,
  transitionMs: 400,
  qrTargetUrl: 'https://eog-xi.vercel.app/support',

  timings: {
    intro: { id: 'intro', start: 0, end: 3 },
    scan: { id: 'scan', start: 3, end: 8 },
    open: { id: 'open', start: 8, end: 11 },
    amount: { id: 'amount', start: 11, end: 16 },
    optional: { id: 'optional', start: 16, end: 21 },
    tap: { id: 'tap', start: 21, end: 25 },
    thanks: { id: 'thanks', start: 25, end: 28 },
  } satisfies Record<string, PromoSceneTiming>,

  intro: {
    heading: 'Giving made simple',
    subtext: 'Offerings and donations, from your phone',
  },

  scan: {
    stepLabel: '1  Scan',
    boardTitle: 'Echoes of Gratitude',
    boardPrompt: 'Scan to give & support',
    bannerTitle: 'Echoes of Gratitude',
    bannerSubtitle: 'Tap to open',
    callout: 'Point your phone camera at the QR code',
  },

  open: {
    stepLabel: '2  Tap Support',
    callout: 'Open the Support section',
    bottomNavLabel: 'Support',
  },

  amount: {
    stepLabel: '3  Enter an amount',
    callout: 'Pick an amount or type your own',
    chips: ['GH₵ 50', 'GH₵ 100', 'GH₵ 200', 'Other'] as const,
    typedAmount: '100',
    currency: 'GH₵',
  },

  optional: {
    stepLabel: '4  Name and email, if you like',
    callout: 'Name and email are optional',
    subCallout: 'Leave both blank to give anonymously',
    nameLabel: 'Your name',
    emailLabel: 'Email for receipt',
    badge: 'Optional',
  },

  tap: {
    stepLabel: '5  Tap Support',
    buttonLabel: 'Support with GH₵ 100',
    callout: 'Tap once to continue',
    secureTitle: 'Secure payment opens on your phone',
  },

  thanks: {
    heading: 'Thank you',
    subtext: 'Every gift is an echo of gratitude.',
  },
} as const;

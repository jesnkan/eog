import { useState, type FormEvent } from 'react';
import { CheckCircle2, Gift, Heart, Smartphone } from 'lucide-react';

const PRESET_AMOUNTS = [20, 50, 100, 200, 500];
const FALLBACK_RECEIPT_EMAIL = 'giving@eog-xi.vercel.app';

interface GiveSectionProps {
  standalone?: boolean;
}

/**
 * Isolated Give/Support section powered by Paystack InlineJS v2.
 * Configured for Ghana (GHS) with Mobile Money & Card only (no USSD,
 * matching non-registered / Starter business accounts).
 * Lazy-loads @paystack/inline-js only when the guest taps Support.
 */
export function GiveSection({ standalone = false }: GiveSectionProps) {
  const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY?.trim() || '';

  const [amountInput, setAmountInput] = useState<string>('50');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [opening, setOpening] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptRef, setReceiptRef] = useState<string | null>(null);

  const parsedAmount = Number(amountInput);
  const isValidAmount = Number.isFinite(parsedAmount) && parsedAmount >= 1;

  const handleSelectPreset = (amount: number) => {
    setAmountInput(String(amount));
    if (error) setError(null);
  };

  const handleGive = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!publicKey) {
      setError('Online giving is not configured yet. Please add your Paystack public key.');
      return;
    }

    if (!isValidAmount) {
      setError('Please enter an amount of at least GH₵ 1.');
      return;
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address, or leave it blank.');
      return;
    }

    setOpening(true);
    try {
      const { default: PaystackPop } = await import('@paystack/inline-js');
      const popup = new PaystackPop();
      const reference = `EOG-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      popup.newTransaction({
        key: publicKey,
        email: trimmedEmail || FALLBACK_RECEIPT_EMAIL,
        amount: Math.round(parsedAmount * 100), // pesewas
        currency: 'GHS',
        channels: ['mobile_money', 'card'],
        reference,
        metadata: {
          custom_fields: [
            {
              display_name: 'Donor Name',
              variable_name: 'donor_name',
              value: name.trim() || 'Anonymous',
            },
            {
              display_name: 'Programme',
              variable_name: 'programme',
              value: 'Echoes of Gratitude 2026',
            },
          ],
        },
        onSuccess: (transaction: { reference?: string }) => {
          setOpening(false);
          setReceiptRef(transaction?.reference || reference);
          setName('');
          setEmail('');
        },
        onCancel: () => {
          setOpening(false);
        },
        onError: (err: { message?: string }) => {
          setOpening(false);
          setError(err?.message || 'Could not start payment. Please try again.');
        },
      });
    } catch {
      setOpening(false);
      setError('Could not load payment window. Please check your connection and try again.');
    }
  };

  return (
    <section
      id="give"
      aria-labelledby="give-heading"
      className={`scroll-section px-6 ${standalone ? 'pt-4 pb-10' : 'py-10 sm:py-14'}`}
    >
      <div
        className={`mx-auto max-w-md ${
          standalone ? 'pt-2' : 'border-t border-white/12 pt-10'
        }`}
      >
        <div className="text-center">
          <Gift
            aria-hidden="true"
            strokeWidth={1.5}
            className="mx-auto h-6 w-6 text-[#E8C589]"
          />

          <h2
            id="give-heading"
            className="font-serif-display mt-3 text-[2.15rem] font-semibold leading-none text-white sm:text-[2.35rem]"
          >
            Support
          </h2>

          <p className="mx-auto mt-3 max-w-[34ch] text-[14px] leading-relaxed text-[#DDD6F0]">
            Offerings and donations in support of Echoes of Gratitude.
          </p>

          <p className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-[12px] text-[#E5C68E]/90">
            <Smartphone aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
            <span>Mobile Money &amp; Card accepted (GH₵)</span>
          </p>
        </div>

        {receiptRef ? (
          <div role="status" className="mt-8 border-y border-white/12 py-8 text-center">
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={1.5}
              className="mx-auto h-8 w-8 text-[#FFD29A]"
            />
            <h3 className="font-serif-display mt-3 text-[1.75rem] font-semibold text-white">
              Thank you for your support
            </h3>
            <p className="mx-auto mt-2 max-w-[34ch] text-[14px] leading-relaxed text-[#E3DEF5]">
              Your seed in support of Echoes of Gratitude has been received. God bless you richly.
            </p>
            <p className="mt-3 text-[12px] tabular-nums text-[#E5C68E]/85">
              Reference: {receiptRef}
            </p>

            <button
              type="button"
              onClick={() => {
                setReceiptRef(null);
                setError(null);
              }}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/20 px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              Support again
            </button>
          </div>
        ) : (
          <form onSubmit={handleGive} noValidate className="mt-7 space-y-5">
            {/* Quick amount presets */}
            <div>
              <span className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]">
                Choose an amount <span className="text-[#B9B0D9]">(GH₵)</span>
              </span>
              <div className="mt-2.5 grid grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map((preset) => {
                  const selected = Number(amountInput) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`min-h-[44px] rounded-full border text-[13px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A] ${
                        selected
                          ? 'border-[#FFD29A] bg-[#2A1670]/85 text-[#FFD29A]'
                          : 'border-white/16 bg-transparent text-[#E6E0F5] hover:border-white/30'
                      }`}
                    >
                      ₵{preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom amount input */}
            <div>
              <label
                htmlFor="give-amount"
                className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]"
              >
                Or enter any amount <span className="text-[#FFD29A]">*</span>
              </label>
              <div className="mt-1.5 flex items-center border-b border-white/22 focus-within:border-[#FFD29A]">
                <span className="pr-2 text-[15px] font-semibold text-[#E8C589]">GH₵</span>
                <input
                  id="give-amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  required
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="0.00"
                  className="block min-h-[48px] w-full bg-transparent py-2.5 text-[16px] font-semibold tabular-nums text-white placeholder:text-[#9F96C2] focus:outline-none"
                />
              </div>
            </div>

            {/* Optional Name */}
            <div>
              <label
                htmlFor="give-name"
                className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]"
              >
                Your name <span className="font-normal text-[#B9B0D9]">(optional)</span>
              </label>
              <input
                id="give-name"
                name="name"
                type="text"
                maxLength={80}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Leave blank to remain anonymous"
                className="mt-1.5 block min-h-[48px] w-full rounded-none border-b border-white/22 bg-transparent px-1 py-2.5 text-[15px] text-white placeholder:text-[#9F96C2] focus:border-[#FFD29A] focus:outline-none"
              />
            </div>

            {/* Optional Email for receipt */}
            <div>
              <label
                htmlFor="give-email"
                className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]"
              >
                Email for receipt <span className="font-normal text-[#B9B0D9]">(optional)</span>
              </label>
              <input
                id="give-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                className="mt-1.5 block min-h-[48px] w-full rounded-none border-b border-white/22 bg-transparent px-1 py-2.5 text-[15px] text-white placeholder:text-[#9F96C2] focus:border-[#FFD29A] focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border-l-2 border-[#C9514F] bg-[#D20A0A]/15 px-3.5 py-2.5 text-[13px] text-[#FFE4E4]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={opening || !publicKey}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-[#05030F] shadow-[0_6px_24px_rgba(255,140,10,0.24)] transition-opacity hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
              style={{
                background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
              }}
            >
              <Heart aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
              <span>
                {!publicKey
                  ? 'Online support coming soon'
                  : opening
                    ? 'Opening Paystack...'
                    : isValidAmount
                      ? `Support with GH₵ ${parsedAmount.toLocaleString('en-GH')}`
                      : 'Support now'}
              </span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, HeartHandshake, Lock, Send } from 'lucide-react';
import {
  getRemainingCooldownSeconds,
  submitPrayerRequest,
} from '../lib/prayerService';

const MAX_REQUEST_LENGTH = 500;

export function PrayerSection() {
  const [name, setName] = useState('');
  const [request, setRequest] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number>(getRemainingCooldownSeconds);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown(getRemainingCooldownSeconds());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // Quietly ignore bot submissions that fill the hidden honeypot field
    if (honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const trimmedRequest = request.trim();
    if (!trimmedRequest) {
      setError('Please enter your prayer request before sending.');
      return;
    }
    if (trimmedRequest.length > MAX_REQUEST_LENGTH) {
      setError(`Please keep your prayer request within ${MAX_REQUEST_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await submitPrayerRequest({ name, request: trimmedRequest });
      setName('');
      setRequest('');
      setSubmitted(true);
      setCooldown(getRemainingCooldownSeconds());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send your request right now. Please try again.',
      );
      setCooldown(getRemainingCooldownSeconds());
    } finally {
      setSubmitting(false);
    }
  };

  const remainingChars = MAX_REQUEST_LENGTH - request.length;

  return (
    <section
      id="prayer"
      aria-labelledby="prayer-heading"
      className="scroll-section px-6 pt-10 pb-14 sm:pt-14 sm:pb-16"
    >
      <div className="mx-auto max-w-md border-t border-white/12 pt-10">
        <div className="text-center">
          <HeartHandshake
            aria-hidden="true"
            strokeWidth={1.5}
            className="mx-auto h-6 w-6 text-[#E8C589]"
          />
          <h2
            id="prayer-heading"
            className="font-serif-display mt-3 text-[2.15rem] font-semibold leading-none text-white sm:text-[2.35rem]"
          >
            Prayer Request
          </h2>
          <p className="mx-auto mt-3 max-w-[34ch] text-[14px] leading-relaxed text-[#DDD6F0]">
            Let us stand with you in prayer tonight.
          </p>
        </div>

        {/* Privacy assurance */}
        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[12px] leading-snug text-[#E5C68E]/90">
          <Lock aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5 shrink-0" />
          <span>Seen only by the organisers and prayer team.</span>
        </p>

        {submitted ? (
          <div
            role="status"
            className="mt-8 border-y border-white/12 py-8 text-center"
          >
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={1.5}
              className="mx-auto h-8 w-8 text-[#FFD29A]"
            />
            <h3 className="font-serif-display mt-3 text-[1.75rem] font-semibold text-white">
              Thank you for sharing
            </h3>
            <p className="mx-auto mt-2 max-w-[34ch] text-[14px] leading-relaxed text-[#E3DEF5]">
              Your prayer request has been received. Our prayer team will lift it up before the
              Lord.
            </p>

            <button
              type="button"
              disabled={cooldown > 0}
              onClick={() => {
                setSubmitted(false);
                setError(null);
              }}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/20 px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
            >
              {cooldown > 0
                ? `Send another request in ${cooldown}s`
                : 'Send another prayer request'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {/* Honeypot field to reduce automated spam */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="prayer-website">Leave this field empty</label>
              <input
                id="prayer-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="prayer-name"
                className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]"
              >
                Your name <span className="font-normal text-[#B9B0D9]">(optional)</span>
              </label>
              <input
                id="prayer-name"
                name="name"
                type="text"
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Leave blank to remain anonymous"
                className="mt-1.5 block min-h-[48px] w-full rounded-none border-b border-white/22 bg-transparent px-1 py-2.5 text-[15px] text-white placeholder:text-[#9F96C2] focus:border-[#FFD29A] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="prayer-request"
                  className="block text-[12.5px] font-medium tracking-[0.03em] text-[#E6E0F5]"
                >
                  Prayer request <span className="text-[#FFD29A]">*</span>
                </label>
                <span
                  aria-live="polite"
                  className={`text-[12px] tabular-nums ${
                    remainingChars <= 40 ? 'text-[#FFD29A]' : 'text-[#B9B0D9]'
                  }`}
                >
                  {request.length} / {MAX_REQUEST_LENGTH}
                </span>
              </div>
              <textarea
                id="prayer-request"
                name="request"
                rows={4}
                required
                maxLength={MAX_REQUEST_LENGTH}
                value={request}
                onChange={(e) => {
                  setRequest(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Write what you would like us to pray with you about..."
                className="mt-1.5 block w-full resize-y rounded-none border-b border-white/22 bg-transparent px-1 py-2.5 text-[15px] leading-relaxed text-white placeholder:text-[#9F96C2] focus:border-[#FFD29A] focus:outline-none"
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
              disabled={submitting || cooldown > 0}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[14px] font-bold text-[#05030F] shadow-[0_6px_24px_rgba(255,140,10,0.24)] transition-opacity hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD29A]"
              style={{
                background: 'linear-gradient(95deg, #FFD29A 0%, #FF8C0A 100%)',
              }}
            >
              <Send aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
              <span>
                {submitting
                  ? 'Sending request...'
                  : cooldown > 0
                    ? `Please wait ${cooldown}s`
                    : 'Send prayer request'}
              </span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

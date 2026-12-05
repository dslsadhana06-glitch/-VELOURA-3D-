import { useEffect, useRef, useState } from 'react';
import { Mail, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const STUDIO_OWNER_NAME = 'SADHANA SHREE';
const STUDIO_FIRST_NAME = 'Sadhana';
const STUDIO_EMAIL = 'dslsadhana06@gmail.com';

const WHATSAPP_MESSAGE = encodeURIComponent(
  `Hi ${STUDIO_FIRST_NAME}, I just tested VELOURA 3D and would love to discuss a custom edition for our cinema.`,
);
const WHATSAPP_URL = `https://wa.me/?text=${WHATSAPP_MESSAGE}`;
const EMAIL_URL = `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(
  'Custom 3D Cinema Booking Inquiry',
)}`;

export function CommissionEditionWidget() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-8 left-2.5 z-50 md:bottom-1.5 md:left-4"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Request Custom Theater Edition"
            className="mb-2.5 w-[min(calc(100vw-1.25rem),320px)] rounded-2xl border border-amber-300/25 bg-[#0C0C10]/95 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.92)] backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300/90">
                  VELOURA 3D STUDIO
                </p>
                <h2 className="mt-0.5 font-display text-sm font-semibold text-white">
                  Request Custom Theater Edition
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close inquiry popover"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-900 text-zinc-400 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Tailored 3D auditoriums, branding, and showtime integrations for your cinema chain.
            </p>

            <div className="mt-3.5 flex flex-col gap-2">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full bg-emerald-500/90 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Message on WhatsApp</span>
              </a>

              <a
                href={EMAIL_URL}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-zinc-900/90 px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-amber-300/45 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Mail className="h-3.5 w-3.5 text-amber-300" />
                <span>Email Directly</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex max-w-[calc(100vw-1.25rem)] items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0B10]/85 px-3 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-zinc-200 shadow-[0_8px_28px_rgba(0,0,0,0.75)] backdrop-blur-md transition-colors hover:border-amber-300/45 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:text-[10px] sm:tracking-[0.14em]"
      >
        <span className="truncate">
          BY {STUDIO_OWNER_NAME} · COMMISSION CUSTOM EDITION →
        </span>
      </button>
    </div>
  );
}

import { useMemo } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import {
  formatRowSeatReadout,
  MOVIE_INFO,
  ROWS,
  SeatSelection,
} from '../data/auditorium';
import { generateBookingId, generateQrMatrix, PromoCoupon } from '../data/coupons';
import { SNACK_ITEMS } from '../data/snacks';

import { SHOW_DATES } from '../data/showtimes';

interface DigitalTicketPassProps {
  selection: SeatSelection;
  quantities: Record<string, number>;
  skippedSnacks: boolean;
  appliedCoupon: PromoCoupon | null;
  finalTotal: number;
  savings: number;
  movieTitle?: string;
  subtitle?: string;
  languageFormat?: string;
  showDateText?: string;
  showTime?: string;
  hall?: string;
  tierLabel?: string;
  onStartOver: () => void;
}

export function DigitalTicketPass({
  selection,
  quantities,
  skippedSnacks,
  appliedCoupon,
  finalTotal,
  savings,
  movieTitle = MOVIE_INFO.title,
  subtitle = MOVIE_INFO.subtitle,
  languageFormat = 'TAMIL · IMAX 3D',
  showDateText = SHOW_DATES[0].shortLabel,
  showTime = '07:30 PM',
  hall = 'IMAX Hall 3',
  tierLabel = 'Prime',
  onStartOver,
}: DigitalTicketPassProps) {
  const rowLabel = ROWS[selection.rowIndex] ?? 'E';
  const seatReadout = formatRowSeatReadout(selection.rowIndex, selection.seats);
  const ticketCount = selection.seats.length;

  const addedSnacks = useMemo(
    () =>
      skippedSnacks
        ? []
        : SNACK_ITEMS.filter((s) => (quantities[s.id] ?? 0) > 0).map((s) => ({
            ...s,
            qty: quantities[s.id] ?? 0,
          })),
    [quantities, skippedSnacks],
  );

  const bookingId = useMemo(
    () => generateBookingId(rowLabel, selection.seats),
    [rowLabel, selection.seats],
  );

  const qrMatrix = useMemo(
    () =>
      generateQrMatrix(
        `${bookingId}|${movieTitle}|${languageFormat}|${showDateText}|${showTime}|${seatReadout}|${finalTotal}|${appliedCoupon?.code ?? 'STD'}`,
      ),
    [bookingId, movieTitle, languageFormat, showDateText, showTime, seatReadout, finalTotal, appliedCoupon],
  );

  const qrSize = qrMatrix.length;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex h-full w-full flex-col items-center justify-center overflow-y-auto bg-[#09090B] px-4 pb-6 pt-10 text-zinc-100 select-none sm:px-6 sm:py-8"
    >
      <div className="w-full max-w-md">
        {/* Digital Cinema Pass Card */}
        <div className="relative overflow-hidden rounded-3xl border border-[#D9F99D]/25 bg-[#111115] shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
          {/* Top Lime-Gold Header Accent */}
          <div className="border-b border-white/[0.08] bg-gradient-to-b from-[#D9F99D]/[0.08] to-transparent px-6 pt-6 pb-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    delay: 0.15,
                    type: 'spring',
                    stiffness: 420,
                    damping: 22,
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9F99D] text-zinc-950 shadow-[0_0_24px_rgba(217,249,157,0.45)]"
                >
                  <Check className="h-5 w-5 stroke-[2.5]" />
                </motion.div>
                <div>
                  <p className="text-xs font-semibold text-[#D9F99D]">
                    Booking Confirmed
                  </p>
                  <p className="text-xs text-zinc-400">
                    Digital Cinema Pass
                  </p>
                </div>
              </div>

              <span className="font-mono text-xs font-medium tracking-wider text-zinc-400">
                {MOVIE_INFO.brand}
              </span>
            </div>

            <div className="mt-5">
              <div className="mb-2 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-amber-200 tabular-nums sm:text-[11px]">
                <span>
                  {languageFormat} · {showDateText} · {showTime}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                {movieTitle}
              </h1>
              <p className="mt-1 text-xs text-zinc-400 sm:text-[13px]">
                {movieTitle} · {languageFormat} · {showDateText} · {showTime} · {hall}
              </p>
              <p className="sr-only">{subtitle}</p>
            </div>
          </div>

          {/* Ticket Details */}
          <div className="space-y-4 px-6 py-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-medium text-zinc-500">Seats</p>
                <p className="mt-0.5 text-sm font-semibold text-white tabular-nums">
                  {seatReadout}
                </p>
                <p className="text-xs text-zinc-400 tabular-nums">
                  {ticketCount} × {tierLabel} ({hall})
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-zinc-500">
                  Amount Paid
                </p>
                <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  ₹{finalTotal.toLocaleString('en-IN')}
                </p>
                {appliedCoupon && savings > 0 ? (
                  <p className="text-xs font-medium text-emerald-400 tabular-nums">
                    {appliedCoupon.code} · Saved ₹{savings.toLocaleString('en-IN')}
                  </p>
                ) : (
                  <p className="text-xs text-zinc-500">Standard Fare</p>
                )}
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-3.5">
              <p className="text-[11px] font-medium text-zinc-500">
                Snack Add-ons
              </p>
              {addedSnacks.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {addedSnacks.map((snack) => (
                    <li
                      key={snack.id}
                      className="flex items-center justify-between text-xs text-zinc-200"
                    >
                      <span>
                        {snack.qty} × {snack.name}
                      </span>
                      <span className="font-mono text-zinc-400 tabular-nums">
                        ₹{(snack.qty * snack.price).toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-zinc-400">No snack add-ons</p>
              )}
            </div>
          </div>

          {/* Perforated Tear Line */}
          <div className="relative flex items-center py-1">
            <span
              className="-ml-3 h-6 w-6 shrink-0 rounded-full border border-white/10 bg-[#09090B]"
              aria-hidden="true"
            />
            <div className="mx-2 flex-1 border-t border-dashed border-white/15" />
            <span
              className="-mr-3 h-6 w-6 shrink-0 rounded-full border border-white/10 bg-[#09090B]"
              aria-hidden="true"
            />
          </div>

          {/* Booking ID & Scannable SVG QR Code */}
          <div className="flex items-center justify-between gap-4 px-6 pt-4 pb-6">
            <div className="min-w-0 space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500">
                Booking ID
              </p>
              <p className="font-mono text-sm font-semibold tracking-wider text-white tabular-nums">
                {bookingId}
              </p>
              <p className="text-[11px] text-zinc-400">
                Scan at {hall} entry gate
              </p>
            </div>

            <div
              className="shrink-0 rounded-xl bg-white p-2 shadow-md"
              aria-label={`QR code for booking ${bookingId}`}
            >
              <svg
                viewBox={`0 0 ${qrSize} ${qrSize}`}
                className="h-20 w-20 sm:h-24 sm:w-24"
                shapeRendering="crispEdges"
                role="img"
                aria-label={`Scannable ticket QR code ${bookingId}`}
              >
                <rect width={qrSize} height={qrSize} fill="#FFFFFF" />
                {qrMatrix.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill="#09090B"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* Clean Action to start another booking */}
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/12 bg-zinc-900/90 px-5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Book Another Show</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

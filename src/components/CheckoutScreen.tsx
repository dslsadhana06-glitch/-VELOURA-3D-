import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Ticket } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  formatTooltipPill,
  MOVIE_INFO,
  SeatSelection,
  TICKET_PRICE,
} from '../data/auditorium';
import {
  calculateCouponDiscount,
  getCouponIneligibleReason,
  PROMO_COUPONS,
  PromoCoupon,
} from '../data/coupons';
import { SNACK_ITEMS } from '../data/snacks';
import {
  CouponParticleCanvas,
  CouponParticleCanvasHandle,
} from './CouponParticleCanvas';

interface CheckoutScreenProps {
  selection: SeatSelection;
  quantities: Record<string, number>;
  skippedSnacks: boolean;
  movieTitle?: string;
  subtitle?: string;
  hall?: string;
  tierLabel?: string;
  ticketPrice?: number;
  onBack: () => void;
  onTriggerPixelWipe: (result: {
    appliedCoupon: PromoCoupon | null;
    finalTotal: number;
    savings: number;
  }) => void;
}

export function CheckoutScreen({
  selection,
  quantities,
  skippedSnacks,
  movieTitle = MOVIE_INFO.title,
  subtitle = MOVIE_INFO.subtitle,
  hall = 'IMAX Hall 3',
  tierLabel = 'Prime',
  ticketPrice = TICKET_PRICE,
  onBack,
  onTriggerPixelWipe,
}: CheckoutScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const particleCanvasRef = useRef<CouponParticleCanvasHandle>(null);
  const totalRef = useRef<HTMLDivElement>(null);
  const couponRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileCouponRef = useRef<HTMLButtonElement | null>(null);

  const ticketCount = selection.seats.length;
  const ticketsTotal = ticketCount * ticketPrice;

  const addedSnacks = useMemo(
    () =>
      skippedSnacks
        ? []
        : SNACK_ITEMS.filter((item) => (quantities[item.id] ?? 0) > 0).map(
            (item) => ({
              ...item,
              qty: quantities[item.id] ?? 0,
            }),
          ),
    [quantities, skippedSnacks],
  );

  const snacksTotal = useMemo(
    () => addedSnacks.reduce((sum, item) => sum + item.qty * item.price, 0),
    [addedSnacks],
  );

  const subtotal = ticketsTotal + snacksTotal;
  const hasSnacks = addedSnacks.length > 0;

  const [appliedCoupon, setAppliedCoupon] = useState<PromoCoupon | null>(null);
  const [dissolvingCode, setDissolvingCode] = useState<string | null>(null);
  const [displayedTotal, setDisplayedTotal] = useState<number>(subtotal);
  const [totalPulse, setTotalPulse] = useState<boolean>(false);
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [activeCouponIndex, setActiveCouponIndex] = useState<number>(0);
  const [couponDirection, setCouponDirection] = useState<1 | -1>(1);

  const savings = appliedCoupon
    ? calculateCouponDiscount(appliedCoupon, subtotal, hasSnacks)
    : 0;
  const targetTotal = Math.max(0, subtotal - savings);

  // Smoothly roll the displayed Total price whenever targetTotal changes
  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayedTotal(targetTotal);
      return;
    }

    const startVal = displayedTotal;
    const endVal = targetTotal;
    if (startVal === endVal) return;

    let rafId = 0;
    const duration = 640;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayedTotal(current);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetTotal, prefersReducedMotion]);

  const handlePrevCoupon = useCallback(() => {
    setCouponDirection(-1);
    setActiveCouponIndex(
      (prev) => (prev - 1 + PROMO_COUPONS.length) % PROMO_COUPONS.length,
    );
  }, []);

  const handleNextCoupon = useCallback(() => {
    setCouponDirection(1);
    setActiveCouponIndex((prev) => (prev + 1) % PROMO_COUPONS.length);
  }, []);

  const handleSelectCouponDot = useCallback(
    (idx: number) => {
      if (idx === activeCouponIndex) return;
      setCouponDirection(idx > activeCouponIndex ? 1 : -1);
      setActiveCouponIndex(idx);
    },
    [activeCouponIndex],
  );

  const handleApplyCoupon = useCallback(
    (coupon: PromoCoupon, clickedEl?: HTMLElement | null) => {
      if (
        isPaying ||
        dissolvingCode === coupon.code ||
        appliedCoupon?.code === coupon.code ||
        getCouponIneligibleReason(coupon, subtotal, hasSnacks)
      ) {
        return;
      }

      const candidateEls = [
        clickedEl,
        mobileCouponRef.current,
        couponRefs.current[coupon.code],
      ];
      const sourceEl = candidateEls.find(
        (el) => el && el.getBoundingClientRect().width > 0,
      );
      const targetEl = totalRef.current;

      if (!sourceEl || !targetEl || prefersReducedMotion) {
        setAppliedCoupon(coupon);
        return;
      }

      const sourceRect = sourceEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      setDissolvingCode(coupon.code);

      particleCanvasRef.current?.triggerBurst({
        sourceRect,
        targetRect,
        onArrive: () => {
          setAppliedCoupon(coupon);
          setDissolvingCode(null);
          setTotalPulse(true);
          window.setTimeout(() => setTotalPulse(false), 500);
        },
      });
    },
    [
      appliedCoupon?.code,
      dissolvingCode,
      hasSnacks,
      isPaying,
      prefersReducedMotion,
      subtotal,
    ],
  );

  const handlePayNow = useCallback(() => {
    if (isPaying) return;
    setIsPaying(true);

    window.setTimeout(() => {
      onTriggerPixelWipe({
        appliedCoupon,
        finalTotal: targetTotal,
        savings,
      });
    }, 800);
  }, [appliedCoupon, isPaying, onTriggerPixelWipe, savings, targetTotal]);

  const seatSummary = formatTooltipPill(selection.rowIndex, selection.seats);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="flex h-full w-full flex-col overflow-hidden bg-[#09090B] text-zinc-100 select-none"
    >
      <CouponParticleCanvas ref={particleCanvasRef} />

      {/* Header */}
      <header className="shrink-0 border-b border-white/[0.07] bg-[#09090B]/95 px-4 pb-3 pt-8 sm:px-6 sm:pb-3 sm:pt-7 md:py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isPaying}
            aria-label="Back to snacks"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 text-zinc-200 transition-colors hover:border-white/25 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
              Checkout
            </h1>
            <p className="truncate text-xs text-zinc-400 sm:text-[13px]">
              {movieTitle} · {subtitle}
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-8">
        <div className="mx-auto my-auto w-full max-w-3xl space-y-4 sm:space-y-5">
          {/* Dark Summary Card */}
          <section
            aria-label="Booking summary"
            className="rounded-2xl border border-white/[0.09] bg-[#111115] p-4 shadow-2xl sm:rounded-3xl sm:p-6"
          >
            {/* Selected Seats */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] pb-3.5 sm:pb-4">
              <div>
                <p className="text-xs font-medium text-zinc-400">
                  Selected Seats
                </p>
                <p className="mt-1 font-display text-base font-semibold text-white tabular-nums sm:text-lg">
                  {seatSummary}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                  {ticketCount} × ₹{ticketPrice} · {tierLabel} · {hall}
                </p>
              </div>
              <span className="font-mono text-sm font-medium text-zinc-100 tabular-nums sm:text-base">
                ₹{ticketsTotal.toLocaleString('en-IN')}
              </span>
            </div>

            {/* Added Snacks */}
            <div className="border-b border-white/[0.07] py-3.5 sm:py-4">
              <p className="text-xs font-medium text-zinc-400">
                Intermission Dining
              </p>
              {addedSnacks.length > 0 ? (
                <ul className="mt-2 space-y-1.5 sm:mt-2.5 sm:space-y-2">
                  {addedSnacks.map((snack) => (
                    <li
                      key={snack.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-zinc-200">
                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                          {snack.qty}×
                        </span>{' '}
                        {snack.name}
                      </span>
                      <span className="font-mono text-sm text-zinc-200 tabular-nums">
                        ₹{(snack.qty * snack.price).toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-zinc-500">
                  No snacks added
                </p>
              )}
            </div>

            {/* Subtotal */}
            <div className="flex items-center justify-between pt-3.5 text-sm sm:pt-4">
              <span className="text-zinc-400">Subtotal</span>
              <span className="font-mono font-medium text-zinc-200 tabular-nums">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
          </section>

          {/* Promo Coupons: Focused Switcher on Mobile (< 768px) + 3-Col Row on Desktop */}
          <section aria-label="Promo coupons" className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-medium text-zinc-400">
                Promo Coupons
              </h2>
              {appliedCoupon ? (
                <span className="text-xs font-medium text-emerald-400">
                  {appliedCoupon.code} active
                </span>
              ) : (
                <span className="text-[11px] text-zinc-500 md:hidden">
                  Tap card to apply
                </span>
              )}
            </div>

            {/* Mobile (< 768px): Focused Perforated Coupon Switcher (Zero Horizontal Scroll) */}
            {(() => {
              const activeCoupon =
                PROMO_COUPONS[activeCouponIndex] ?? PROMO_COUPONS[0];
              const isDissolving = dissolvingCode === activeCoupon.code;
              const isApplied = appliedCoupon?.code === activeCoupon.code;
              const hiddenByBurst = isDissolving || isApplied;
              const ineligibleReason = getCouponIneligibleReason(
                activeCoupon,
                subtotal,
                hasSnacks,
              );

              return (
                <div className="space-y-2.5 md:hidden">
                  <div className="overflow-hidden">
                    <AnimatePresence mode="wait" custom={couponDirection}>
                      <motion.div
                        key={activeCoupon.code}
                        custom={couponDirection}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { x: couponDirection > 0 ? 26 : -26, opacity: 0 }
                        }
                        animate={{ x: 0, opacity: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { x: couponDirection > 0 ? -26 : 26, opacity: 0 }
                        }
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <AnimatePresence mode="wait">
                          {!hiddenByBurst ? (
                            <motion.button
                              key={`mobile-ticket-${activeCoupon.code}`}
                              ref={mobileCouponRef}
                              type="button"
                              onClick={(e) =>
                                handleApplyCoupon(activeCoupon, e.currentTarget)
                              }
                              disabled={isPaying || Boolean(ineligibleReason)}
                              initial={{ opacity: 0, scale: 0.97 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{
                                opacity: 0,
                                scale: 0.88,
                                transition: { duration: 0.14 },
                              }}
                              whileTap={ineligibleReason ? undefined : { scale: 0.985 }}
                              className={`group relative flex min-h-[72px] w-full items-stretch overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                ineligibleReason
                                  ? 'cursor-not-allowed border-white/10 bg-[#121216]/80 opacity-65'
                                  : 'border-amber-400/30 bg-gradient-to-br from-[#17151C] via-[#131319] to-[#101420] hover:border-amber-400/60'
                              }`}
                            >
                              {/* Left semicircular perforation notch */}
                              <span
                                className={`absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border bg-[#09090B] ${
                                  ineligibleReason ? 'border-white/10' : 'border-amber-400/30'
                                }`}
                                aria-hidden="true"
                              />
                              {/* Right semicircular perforation notch */}
                              <span
                                className={`absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border bg-[#09090B] ${
                                  ineligibleReason ? 'border-white/10' : 'border-amber-400/30'
                                }`}
                                aria-hidden="true"
                              />

                              <div className="flex flex-1 flex-col justify-center py-3 pl-5 pr-3">
                                <span
                                  className={`font-mono text-sm font-semibold tracking-wider ${
                                    ineligibleReason ? 'text-zinc-300' : 'text-amber-300'
                                  }`}
                                >
                                  {activeCoupon.code}
                                </span>
                                <span className="mt-0.5 text-xs text-zinc-400">
                                  {activeCoupon.subtitle}
                                </span>
                              </div>

                              {/* Vertical dashed perforation seam */}
                              <div
                                className="my-2.5 border-l border-dashed border-white/15"
                                aria-hidden="true"
                              />

                              <div className="flex shrink-0 flex-col items-end justify-center gap-1 py-3 pl-3.5 pr-5">
                                <span className="font-display text-base font-bold text-white whitespace-nowrap">
                                  {activeCoupon.label}
                                </span>
                                {ineligibleReason ? (
                                  <span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap">
                                    {ineligibleReason}
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-[#2563EB]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#60A5FA] whitespace-nowrap">
                                    Apply Coupon
                                  </span>
                                )}
                              </div>
                            </motion.button>
                          ) : (
                            <motion.div
                              key={`mobile-applied-${activeCoupon.code}`}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 0.25, duration: 0.25 }}
                              className="flex h-[72px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/35 bg-emerald-500/[0.05] px-4 text-xs font-medium text-emerald-400"
                            >
                              <Ticket className="h-4 w-4" />
                              <span>
                                {isDissolving
                                  ? `Applying ${activeCoupon.code}...`
                                  : `${activeCoupon.code} Applied (${activeCoupon.label})`}
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* 1 / 3 Indicator Dots + [ ← ] & [ Next Promo → ] Controls */}
                  <div className="flex items-center justify-center gap-2.5">
                    <div
                      className="flex items-center gap-1.5"
                      role="tablist"
                      aria-label="Promo coupons"
                    >
                      {PROMO_COUPONS.map((c, idx) => {
                        const isCurrent = idx === activeCouponIndex;
                        const isUsed = appliedCoupon?.code === c.code;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            role="tab"
                            aria-selected={isCurrent}
                            aria-label={`View coupon ${c.code}`}
                            onClick={() => handleSelectCouponDot(idx)}
                            className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                              isCurrent
                                ? 'w-6 bg-amber-300'
                                : isUsed
                                  ? 'w-2 bg-emerald-400'
                                  : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono text-[11px] font-medium text-zinc-400 tabular-nums">
                      {activeCouponIndex + 1} / {PROMO_COUPONS.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handlePrevCoupon}
                      disabled={isPaying}
                      aria-label="Previous promo"
                      className="inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-900/95 text-zinc-200 transition-colors hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-40"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNextCoupon}
                      disabled={isPaying}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-zinc-900/95 px-4 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-40 whitespace-nowrap"
                    >
                      <span>Next Promo</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Desktop / Tablet (>= 768px): 3-Column Perforated Promo Tickets */}
            <div className="hidden md:grid md:grid-cols-3 md:gap-3">
              {PROMO_COUPONS.map((coupon) => {
                const isDissolving = dissolvingCode === coupon.code;
                const isApplied = appliedCoupon?.code === coupon.code;
                const hiddenByBurst = isDissolving || isApplied;
                const ineligibleReason = getCouponIneligibleReason(
                  coupon,
                  subtotal,
                  hasSnacks,
                );

                return (
                  <div key={coupon.code} className="relative min-w-0">
                    <AnimatePresence mode="wait">
                      {!hiddenByBurst ? (
                        <motion.button
                          key={`ticket-${coupon.code}`}
                          ref={(el) => {
                            couponRefs.current[coupon.code] = el;
                          }}
                          type="button"
                          onClick={(e) =>
                            handleApplyCoupon(coupon, e.currentTarget)
                          }
                          disabled={isPaying || Boolean(ineligibleReason)}
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{
                            opacity: 0,
                            scale: 0.88,
                            transition: { duration: 0.14 },
                          }}
                          whileHover={ineligibleReason ? undefined : { y: -2 }}
                          whileTap={ineligibleReason ? undefined : { scale: 0.98 }}
                          className={`group relative flex w-full items-stretch overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            ineligibleReason
                              ? 'cursor-not-allowed border-white/10 bg-[#121216]/80 opacity-65'
                              : 'border-amber-400/25 bg-gradient-to-br from-[#17151C] via-[#131319] to-[#101420] hover:border-amber-400/55'
                          }`}
                        >
                          {/* Left semicircular perforation notch */}
                          <span
                            className={`absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border bg-[#09090B] transition-colors ${
                              ineligibleReason
                                ? 'border-white/10'
                                : 'border-amber-400/25 group-hover:border-amber-400/55'
                            }`}
                            aria-hidden="true"
                          />
                          {/* Right semicircular perforation notch */}
                          <span
                            className={`absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border bg-[#09090B] transition-colors ${
                              ineligibleReason
                                ? 'border-white/10'
                                : 'border-amber-400/25 group-hover:border-amber-400/55'
                            }`}
                            aria-hidden="true"
                          />

                          <div className="flex flex-1 flex-col justify-center py-3.5 pl-4 pr-3">
                            <span
                              className={`font-mono text-xs font-semibold tracking-wider ${
                                ineligibleReason ? 'text-zinc-300' : 'text-amber-300'
                              }`}
                            >
                              {coupon.code}
                            </span>
                            <span className="mt-0.5 text-[11px] text-zinc-400">
                              {coupon.subtitle}
                            </span>
                          </div>

                          {/* Vertical dashed perforation seam */}
                          <div
                            className="my-2 border-l border-dashed border-white/15"
                            aria-hidden="true"
                          />

                          <div className="flex shrink-0 flex-col items-end justify-center py-3.5 pl-3 pr-4">
                            <span className="font-display text-sm font-bold text-white whitespace-nowrap">
                              {coupon.label}
                            </span>
                            <span
                              className={`text-[10px] font-medium ${
                                ineligibleReason ? 'text-zinc-400' : 'text-[#60A5FA]'
                              }`}
                            >
                              {ineligibleReason ?? 'Apply Coupon'}
                            </span>
                          </div>
                        </motion.button>
                      ) : (
                        <motion.div
                          key={`applied-slot-${coupon.code}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.25, duration: 0.25 }}
                          className="flex h-[64px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/[0.04] px-3 text-xs font-medium text-emerald-400"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          <span>
                            {isDissolving
                              ? `Applying ${coupon.code}...`
                              : `${coupon.code} Applied (${coupon.label})`}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="shrink-0 border-t border-white/[0.07] bg-[#09090B]/95 px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          {/* Bottom-Left Total Target */}
          <div ref={totalRef} className="min-w-0">
            <span className="block text-[11px] font-medium text-zinc-400">
              Total
            </span>
            <div className="flex items-baseline gap-2">
              <motion.span
                animate={
                  totalPulse
                    ? { scale: [1, 1.09, 1], color: ['#ffffff', '#fde68a', '#ffffff'] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45 }}
                className="font-mono text-xl font-bold tracking-tight text-white tabular-nums sm:text-2xl"
              >
                ₹{displayedTotal.toLocaleString('en-IN')}
              </motion.span>
              {savings > 0 && (
                <span className="font-mono text-xs text-zinc-500 line-through tabular-nums">
                  ₹{subtotal.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>

          {/* Right: Green "You save ₹..." badge + White Pay Now pill */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <AnimatePresence>
              {savings > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, x: 8 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400 tabular-nums whitespace-nowrap"
                >
                  You save ₹{savings.toLocaleString('en-IN')}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={handlePayNow}
              disabled={isPaying}
              className="inline-flex min-h-[44px] min-w-[126px] shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-2 text-xs font-semibold text-zinc-950 shadow-sm transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:cursor-wait disabled:opacity-90 whitespace-nowrap sm:min-h-[44px] sm:min-w-[140px] sm:text-[13px]"
            >
              {isPaying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />
                  <span>Processing</span>
                </>
              ) : (
                <span>Pay Now</span>
              )}
            </button>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}

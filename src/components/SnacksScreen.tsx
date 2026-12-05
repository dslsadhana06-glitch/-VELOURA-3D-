import { useCallback, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, UtensilsCrossed } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  formatRowSeatReadout,
  SeatSelection,
  TICKET_PRICE,
} from '../data/auditorium';
import { SNACK_ITEMS, SnackItem } from '../data/snacks';

interface SnacksScreenProps {
  selection: SeatSelection;
  ticketPrice?: number;
  movieTitle?: string;
  subtitle?: string;
  quantities: Record<string, number>;
  onChangeQuantity: (id: string, nextQty: number) => void;
  onBack: () => void;
  onSkip: () => void;
  onCheckout: () => void;
}

function SnackCard({
  item,
  quantity,
  onChangeQuantity,
  variant = 'grid',
}: {
  item: SnackItem;
  quantity: number;
  onChangeQuantity: (nextQty: number) => void;
  variant?: 'carousel' | 'grid';
}) {
  const [imgError, setImgError] = useState(false);
  const isAdded = quantity > 0;
  const isCarousel = variant === 'carousel';

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border transition-all duration-200 ${
        isCarousel ? 'mx-auto w-full max-w-[272px]' : 'w-auto'
      } ${
        isAdded
          ? 'border-[#2563EB]/70 bg-[#121218] shadow-[0_12px_36px_rgba(37,99,235,0.12)]'
          : 'border-white/[0.08] bg-[#111114] hover:border-white/18 hover:-translate-y-0.5'
      }`}
    >
      {/* 1:1 Dark Studio Product Photo */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#0B0B0E]">
        {!imgError ? (
          <img
            src={item.imageUrl}
            alt={item.imageAlt}
            referrerPolicy="no-referrer"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 text-center text-zinc-500">
            <UtensilsCrossed className="h-7 w-7 text-zinc-600" />
            <span className="text-xs font-medium text-zinc-400">
              {item.name}
            </span>
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111114]/70 to-transparent"
          aria-hidden="true"
        />
      </div>

      {/* Card Content & Prominent Quantity Stepper */}
      <div
        className={`flex flex-1 flex-col justify-between ${
          isCarousel ? 'gap-3 p-3.5' : 'gap-4 p-4 sm:p-5'
        }`}
      >
        <div className="space-y-1">
          <h2 className="font-display text-[15px] font-semibold leading-snug text-zinc-100 sm:text-base">
            {item.name}
          </h2>
          <p className="font-mono text-sm font-medium tabular-nums text-zinc-400">
            ₹{item.price}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span className="text-xs text-zinc-500 tabular-nums">
            {isAdded ? `₹${item.price * quantity}` : 'Add to tray'}
          </span>

          <div
            className={`flex items-center rounded-full border p-0.5 transition-colors ${
              isAdded
                ? 'border-[#2563EB]/60 bg-[#2563EB]/15'
                : 'border-white/10 bg-zinc-900/90'
            }`}
            role="group"
            aria-label={`${item.name} quantity`}
          >
            <button
              type="button"
              onClick={() => onChangeQuantity(Math.max(0, quantity - 1))}
              disabled={quantity === 0}
              aria-label={`Remove one ${item.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-30 md:h-8 md:w-8"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <span
              className={`min-w-[1.85rem] text-center font-mono text-xs font-semibold tabular-nums sm:text-[13px] ${
                isAdded ? 'text-white' : 'text-zinc-400'
              }`}
            >
              {quantity}
            </span>

            <button
              type="button"
              onClick={() => onChangeQuantity(Math.min(10, quantity + 1))}
              disabled={quantity >= 10}
              aria-label={`Add one ${item.name}`}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-30 md:h-8 md:w-8 ${
                isAdded
                  ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                  : 'text-zinc-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

const carouselVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -28 : 28,
    opacity: 0,
  }),
};

export function SnacksScreen({
  selection,
  ticketPrice = TICKET_PRICE,
  movieTitle,
  subtitle,
  quantities,
  onChangeQuantity,
  onBack,
  onSkip,
  onCheckout,
}: SnacksScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const ticketCount = selection.seats.length;
  const ticketsTotal = ticketCount * ticketPrice;

  const snacksCount = SNACK_ITEMS.reduce(
    (sum, item) => sum + (quantities[item.id] ?? 0),
    0,
  );
  const snacksTotal = SNACK_ITEMS.reduce(
    (sum, item) => sum + (quantities[item.id] ?? 0) * item.price,
    0,
  );
  const grandTotal = ticketsTotal + snacksTotal;
  const seatReadout = formatRowSeatReadout(selection.rowIndex, selection.seats);

  const activeSnack = SNACK_ITEMS[activeIndex] ?? SNACK_ITEMS[0];

  const handlePrevSnack = useCallback(() => {
    setDirection(-1);
    setActiveIndex(
      (prev) => (prev - 1 + SNACK_ITEMS.length) % SNACK_ITEMS.length,
    );
  }, []);

  const handleNextSnack = useCallback(() => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % SNACK_ITEMS.length);
  }, []);

  const handleSelectDot = useCallback(
    (idx: number) => {
      if (idx === activeIndex) return;
      setDirection(idx > activeIndex ? 1 : -1);
      setActiveIndex(idx);
    },
    [activeIndex],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="flex h-full w-full flex-col overflow-hidden bg-[#09090B] text-zinc-100 select-none"
    >
      {/* Header */}
      <header className="shrink-0 border-b border-white/[0.07] bg-[#09090B]/95 px-4 pb-3 pt-8 sm:px-6 sm:pb-3 sm:pt-7 md:py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to seat selection"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 text-zinc-200 transition-colors hover:border-white/25 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                Intermission Dining
              </h1>
              <p className="truncate text-xs text-zinc-400 sm:text-[13px]">
                {movieTitle && subtitle
                  ? `${movieTitle} · ${subtitle}`
                  : 'Delivered directly to your selected seats'}
              </p>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 text-xs text-zinc-400 sm:flex">
            <span className="font-medium text-zinc-200 tabular-nums">
              {seatReadout}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}
            </span>
          </div>
        </div>
      </header>

      {/* Concession Area: Focused Mobile Carousel (< 768px) + Desktop Grid (>= 768px) */}
      <main className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-4 py-3 md:overflow-y-auto md:px-6 md:py-10">
        <div className="mx-auto w-full max-w-6xl">
          {/* Mobile (< 768px) Focused Single-Card Carousel */}
          <div className="flex flex-col items-center md:hidden">
            <div className="w-full overflow-hidden">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={activeSnack.id}
                  custom={direction}
                  variants={prefersReducedMotion ? undefined : carouselVariants}
                  initial={prefersReducedMotion ? { opacity: 0 } : 'enter'}
                  animate={prefersReducedMotion ? { opacity: 1 } : 'center'}
                  exit={prefersReducedMotion ? { opacity: 0 } : 'exit'}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full will-change-transform"
                >
                  <SnackCard
                    item={activeSnack}
                    quantity={quantities[activeSnack.id] ?? 0}
                    onChangeQuantity={(next) =>
                      onChangeQuantity(activeSnack.id, next)
                    }
                    variant="carousel"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Progress Dots + Explicit Prev / Next Snack Controls */}
            <div className="mt-3.5 w-full max-w-[272px] space-y-2.5">
              <div className="flex items-center justify-center gap-2.5">
                <div
                  className="flex items-center gap-1.5"
                  role="tablist"
                  aria-label="Snack items"
                >
                  {SNACK_ITEMS.map((item, idx) => {
                    const isCurrent = idx === activeIndex;
                    const hasQty = (quantities[item.id] ?? 0) > 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`View ${item.name}`}
                        onClick={() => handleSelectDot(idx)}
                        className={`h-2 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                          isCurrent
                            ? 'w-6 bg-white'
                            : hasQty
                              ? 'w-2 bg-[#2563EB]'
                              : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] font-medium text-zinc-400 tabular-nums">
                  {activeIndex + 1} / {SNACK_ITEMS.length}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrevSnack}
                  aria-label="Previous snack"
                  className="inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-900/95 text-zinc-200 transition-colors hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleNextSnack}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-zinc-900/95 px-4 text-xs font-semibold text-zinc-100 transition-colors hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap"
                >
                  <span>Next Snack</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Tablet / Desktop (>= 768px) Responsive Grid */}
          <div className="hidden md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-4">
            {SNACK_ITEMS.map((item) => (
              <SnackCard
                key={item.id}
                item={item}
                quantity={quantities[item.id] ?? 0}
                onChangeQuantity={(next) => onChangeQuantity(item.id, next)}
                variant="grid"
              />
            ))}
          </div>
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="shrink-0 border-t border-white/[0.07] bg-[#09090B]/95 px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-transparent px-5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:bg-zinc-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap sm:min-h-[42px] sm:text-[13px]"
          >
            Skip
          </button>

          <div className="hidden items-center gap-2.5 text-xs text-zinc-400 md:flex">
            <span className="tabular-nums text-zinc-200">
              Tickets ₹{ticketsTotal}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {snacksCount > 0
                ? `${snacksCount} ${snacksCount === 1 ? 'item' : 'items'} ₹${snacksTotal}`
                : 'No snacks added'}
            </span>
          </div>

          <button
            type="button"
            onClick={onCheckout}
            className="inline-flex min-h-[44px] flex-1 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-2 text-xs font-semibold text-zinc-950 shadow-sm transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] whitespace-nowrap sm:flex-initial sm:min-h-[42px] sm:text-[13px]"
          >
            <span className="tabular-nums">Checkout · ₹{grandTotal}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </motion.div>
  );
}

import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Auditorium3D } from './components/Auditorium3D';
import { BottomBar, ViewMode } from './components/BottomBar';
import { CheckoutScreen } from './components/CheckoutScreen';
import { CommissionEditionWidget } from './components/CommissionEditionWidget';
import { DigitalTicketPass } from './components/DigitalTicketPass';
import {
  EntranceLobbyScreen,
  SelectedShowtimePayload,
} from './components/EntranceLobbyScreen';
import { PixelWipeOverlay } from './components/PixelWipeOverlay';
import { PreviewControls } from './components/PreviewControls';
import { SeatMap2D } from './components/SeatMap2D';
import { SnacksScreen } from './components/SnacksScreen';
import { TopBar } from './components/TopBar';
import {
  findBestAvailableBlock,
  findBestBlockInTier,
  findContiguousBlockInRow,
  getSeatTierForRow,
  MAX_TICKETS,
  MIN_TICKETS,
  MOVIE_INFO,
  ROWS,
  SeatSelection,
  SeatTierId,
  selectBlockAtSeat,
} from './data/auditorium';
import type { PromoCoupon } from './data/coupons';
import { SHOW_DATES } from './data/showtimes';

type BookingStep = 'entrance' | 'seats' | 'snacks' | 'checkout' | 'ticket';

export default function App() {
  const [step, setStep] = useState<BookingStep>('entrance');
  const [showTitle, setShowTitle] = useState<string>(MOVIE_INFO.title);
  const [showSubtitle, setShowSubtitle] = useState<string>(MOVIE_INFO.subtitle);
  const [showLanguageFormat, setShowLanguageFormat] = useState<string>('TAMIL · IMAX 3D');
  const [showDateText, setShowDateText] = useState<string>(SHOW_DATES[0].shortLabel);
  const [showTime, setShowTime] = useState<string>('07:30 PM');
  const [showHall, setShowHall] = useState<string>('IMAX Hall 3');
  const [ticketCount, setTicketCount] = useState<number>(2);
  const [selection, setSelection] = useState<SeatSelection>({
    rowIndex: 4, // Row E (PRIME tier ₹220)
    seats: [5, 6],
  });
  const [mode, setMode] = useState<ViewMode>('seats');
  const [hasLooked, setHasLooked] = useState<boolean>(false);
  const [snackQuantities, setSnackQuantities] = useState<Record<string, number>>({});
  const [skippedSnacks, setSkippedSnacks] = useState<boolean>(false);
  const [wipeActive, setWipeActive] = useState<boolean>(false);
  const [paymentResult, setPaymentResult] = useState<{
    appliedCoupon: PromoCoupon | null;
    finalTotal: number;
    savings: number;
  }>({
    appliedCoupon: null,
    finalTotal: 440,
    savings: 0,
  });

  const activeTier = getSeatTierForRow(selection.rowIndex);
  const activeSeatPrice = activeTier.price;

  const handleChooseShowtime = useCallback((payload: SelectedShowtimePayload) => {
    setShowTitle(payload.movieTitle);
    setShowSubtitle(payload.subtitle);
    setShowLanguageFormat(payload.languageFormat);
    setShowDateText(payload.shortLabel);
    setShowTime(payload.slot.time);
    setShowHall(payload.slot.hall);
    setStep('seats');
  }, []);

  const handleChangeTicketCount = useCallback((nextCount: number) => {
    const clamped = Math.max(MIN_TICKETS, Math.min(MAX_TICKETS, nextCount));
    setTicketCount(clamped);
    setSelection((prev) =>
      findBestAvailableBlock(prev.rowIndex, prev.seats[0] ?? 5, clamped),
    );
  }, []);

  const handleSelectSeat = useCallback(
    (rowIndex: number, seatNumber: number) => {
      const next = selectBlockAtSeat(rowIndex, seatNumber, ticketCount);
      if (next) {
        setSelection(next);
      }
    },
    [ticketCount],
  );

  const handleSelectTier = useCallback(
    (tierId: SeatTierId) => {
      setSelection((prev) =>
        findBestBlockInTier(tierId, prev.seats[0] ?? 5, ticketCount),
      );
    },
    [ticketCount],
  );

  const handleStepRow = useCallback(
    (delta: -1 | 1) => {
      const targetRow = selection.rowIndex + delta;
      if (targetRow < 0 || targetRow >= ROWS.length) return;
      const anchorSeat = selection.seats[0] ?? 5;
      const seatsInRow = findContiguousBlockInRow(
        targetRow,
        anchorSeat,
        ticketCount,
      );
      if (seatsInRow) {
        setSelection({ rowIndex: targetRow, seats: seatsInRow });
      }
    },
    [selection.rowIndex, selection.seats, ticketCount],
  );

  const handleToggleMode = useCallback(() => {
    setMode((prev) => (prev === 'seats' ? 'preview' : 'seats'));
  }, []);

  const handleUserLooked = useCallback(() => {
    setHasLooked(true);
  }, []);

  const handleChangeSnackQuantity = useCallback((id: string, nextQty: number) => {
    setSnackQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(10, nextQty)),
    }));
  }, []);

  const handleTriggerPixelWipe = useCallback(
    (result: {
      appliedCoupon: PromoCoupon | null;
      finalTotal: number;
      savings: number;
    }) => {
      setPaymentResult(result);
      setWipeActive(true);
    },
    [],
  );

  const handleWipeMidpointSwap = useCallback(() => {
    setStep('ticket');
  }, []);

  const handleWipeComplete = useCallback(() => {
    setWipeActive(false);
  }, []);

  const handleStartOver = useCallback(() => {
    setSnackQuantities({});
    setSkippedSnacks(false);
    setMode('seats');
    setStep('entrance');
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#09090B] text-zinc-100 select-none">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Discreet Corner Demo Badge (non-intrusive, never blocks interactions) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-2 z-40 -translate-x-1/2 rounded-full border border-white/10 bg-[#09090B]/65 px-2.5 py-0.5 backdrop-blur-md"
        >
          <span className="block font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-zinc-300/75 whitespace-nowrap sm:text-[10px]">
            CONCEPT DEMO · © 2026 SADHANA SHREE
          </span>
        </div>

        <AnimatePresence mode="wait">
          {step === 'entrance' && (
            <motion.div
              key="step-entrance"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="h-full w-full"
            >
              <EntranceLobbyScreen onChooseSeats={handleChooseShowtime} />
            </motion.div>
          )}

          {step === 'seats' && (
            <motion.div
              key="step-seats"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex h-full w-full flex-col overflow-hidden bg-[#09090B]"
            >
            <TopBar
              ticketCount={ticketCount}
              onChangeTicketCount={handleChangeTicketCount}
              title={showTitle}
              subtitle={showSubtitle}
              languageFormat={showLanguageFormat}
            />

            <main className="relative min-h-0 flex-1 overflow-hidden">
              {/* Persistent 3D Auditorium Canvas for seamless 2D-to-3D eye-level camera dive */}
              <Auditorium3D
                mode={mode}
                selection={selection}
                onUserLooked={handleUserLooked}
              />

              {/* 2D Interactive Seat Map (dissolves cleanly in Preview mode) */}
              <SeatMap2D
                visible={mode === 'seats'}
                selection={selection}
                onSelectSeat={handleSelectSeat}
                onSelectTier={handleSelectTier}
              />

              {/* Floating Mini-Row Seat Bar & Drag-to-Look Hint in 3D Preview mode */}
              <PreviewControls
                visible={mode === 'preview'}
                selection={selection}
                hasLooked={hasLooked}
                onSelectSeat={handleSelectSeat}
                onStepRow={handleStepRow}
              />
            </main>

            <BottomBar
              mode={mode}
              onToggleMode={handleToggleMode}
              selection={selection}
              ticketPrice={activeSeatPrice}
              onContinueToSnacks={() => setStep('snacks')}
            />
          </motion.div>
        )}

        {step === 'snacks' && (
          <SnacksScreen
            key="step-snacks"
            selection={selection}
            ticketPrice={activeSeatPrice}
            movieTitle={showTitle}
            subtitle={showSubtitle}
            quantities={snackQuantities}
            onChangeQuantity={handleChangeSnackQuantity}
            onBack={() => setStep('seats')}
            onSkip={() => {
              setSkippedSnacks(true);
              setStep('checkout');
            }}
            onCheckout={() => {
              setSkippedSnacks(false);
              setStep('checkout');
            }}
          />
        )}
      </AnimatePresence>

      {step === 'checkout' && (
        <CheckoutScreen
          selection={selection}
          quantities={snackQuantities}
          skippedSnacks={skippedSnacks}
          movieTitle={showTitle}
          subtitle={showSubtitle}
          hall={showHall}
          tierLabel={activeTier.shortLabel}
          ticketPrice={activeSeatPrice}
          onBack={() => setStep('snacks')}
          onTriggerPixelWipe={handleTriggerPixelWipe}
        />
      )}

      {step === 'ticket' && (
        <DigitalTicketPass
          selection={selection}
          quantities={snackQuantities}
          skippedSnacks={skippedSnacks}
          appliedCoupon={paymentResult.appliedCoupon}
          finalTotal={paymentResult.finalTotal}
          savings={paymentResult.savings}
          movieTitle={showTitle}
          subtitle={showSubtitle}
          languageFormat={showLanguageFormat}
          showDateText={showDateText}
          showTime={showTime}
          hall={showHall}
          tierLabel={activeTier.shortLabel}
          onStartOver={handleStartOver}
        />
      )}

        <PixelWipeOverlay
          active={wipeActive}
          onMidpointSwap={handleWipeMidpointSwap}
          onComplete={handleWipeComplete}
        />
      </div>

      {/* Clickable Bottom-Left Commission Custom Edition Pill & Popover */}
      <CommissionEditionWidget />

      {/* Subtle Bottom-Edge Copyright Bar */}
      <footer
        aria-label="Copyright notice"
        className="shrink-0 border-t border-white/[0.06] bg-[#070709] px-3 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-9 text-center md:py-2 md:pl-[340px] md:pr-6 md:text-right"
      >
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-400 opacity-55 sm:text-[10px] sm:tracking-[0.16em]">
          © 2026 SADHANA SHREE. PROPRIETARY 3D INTERACTIVE ARCHITECTURE — ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
}

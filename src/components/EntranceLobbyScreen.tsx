import {
  KeyboardEvent,
  TouchEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  WheelEvent,
} from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  animate,
  AnimatePresence,
  AnimationPlaybackControls,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import {
  buildShowDates,
  DateIndex,
  ENTRANCE_ASSETS,
  MOVIE_LISTINGS,
  ShowDateOption,
  ShowtimeSlot,
  ShowtimeStatus,
} from '../data/showtimes';

export interface SelectedShowtimePayload {
  movieTitle: string;
  format: string;
  languageFormat: string;
  ticketPrice: number;
  shortLabel: string;
  slot: ShowtimeSlot;
  subtitle: string;
}

interface EntranceLobbyScreenProps {
  onChooseSeats: (payload: SelectedShowtimePayload) => void;
}

const STATUS_STYLES: Record<
  ShowtimeStatus,
  { dot: string; text: string }
> = {
  'filling-fast': {
    dot: 'bg-amber-400',
    text: 'text-amber-300',
  },
  available: {
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
  },
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function EntranceLobbyScreen({
  onChooseSeats,
}: EntranceLobbyScreenProps) {
  const prefersReducedMotion = useReducedMotion();

  const entranceProgress = useMotionValue(prefersReducedMotion ? 1 : 0);
  const targetProgressRef = useRef<number>(prefersReducedMotion ? 1 : 0);
  const lockedRef = useRef<boolean>(Boolean(prefersReducedMotion));
  const animControlsRef = useRef<AnimationPlaybackControls | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartProgressRef = useRef<number>(0);

  const [dates] = useState<ShowDateOption[]>(() => buildShowDates());
  const [selectedMovieId, setSelectedMovieId] = useState<string>(
    MOVIE_LISTINGS[0].id,
  );
  const [selectedLang, setSelectedLang] = useState<string>(
    MOVIE_LISTINGS[0].languageOptions[0].id,
  );
  const [selectedDateIndex, setSelectedDateIndex] = useState<DateIndex>(0);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const [isLocked, setIsLocked] = useState<boolean>(
    Boolean(prefersReducedMotion),
  );
  const [doorsHidden, setDoorsHidden] = useState<boolean>(
    Boolean(prefersReducedMotion),
  );
  const [isBoardInteractive, setIsBoardInteractive] = useState<boolean>(
    Boolean(prefersReducedMotion),
  );
  const [isDoorCueInteractive, setIsDoorCueInteractive] = useState<boolean>(
    !prefersReducedMotion,
  );

  useEffect(() => {
    return () => {
      animControlsRef.current?.stop();
    };
  }, []);

  // Threshold listeners to toggle clickability & hard-lock at 1.0 (zero per-frame React re-renders)
  useMotionValueEvent(entranceProgress, 'change', (latest) => {
    if (latest >= 0.54 && !doorsHidden) {
      setDoorsHidden(true);
    } else if (latest < 0.5 && doorsHidden && !lockedRef.current) {
      setDoorsHidden(false);
    }

    if (latest >= 0.72 && !isBoardInteractive) {
      setIsBoardInteractive(true);
    } else if (latest < 0.65 && isBoardInteractive && !lockedRef.current) {
      setIsBoardInteractive(false);
    }

    if (latest >= 0.16 && isDoorCueInteractive) {
      setIsDoorCueInteractive(false);
    } else if (latest < 0.12 && !isDoorCueInteractive && !lockedRef.current) {
      setIsDoorCueInteractive(true);
    }

    if (latest >= 0.995 && !lockedRef.current) {
      lockedRef.current = true;
      targetProgressRef.current = 1;
      entranceProgress.set(1);
      setIsLocked(true);
      setDoorsHidden(true);
      setIsBoardInteractive(true);
      setIsDoorCueInteractive(false);
    }
  });

  // Phase 1 (0.0 -> 0.5): Grand Theater Doors swing open in 3D (-85deg / 85deg) + zoom forward
  const doorStageScale = useTransform(entranceProgress, [0, 0.5], [1, 1.16]);
  const doorStageOpacity = useTransform(entranceProgress, [0.42, 0.54], [1, 0]);
  const leftDoorRotateY = useTransform(entranceProgress, [0, 0.5], [0, -85]);
  const rightDoorRotateY = useTransform(entranceProgress, [0, 0.5], [0, 85]);
  const centerGapGlowOpacity = useTransform(
    entranceProgress,
    [0, 0.1, 0.36, 0.5],
    [0.55, 1, 0.85, 0],
  );
  const crestOpacity = useTransform(entranceProgress, [0, 0.2], [1, 0]);
  const titleOpacity = useTransform(entranceProgress, [0, 0.22], [1, 0]);
  const titleY = useTransform(entranceProgress, [0, 0.22], [0, -24]);
  const doorCueOpacity = useTransform(entranceProgress, [0, 0.14], [1, 0]);

  // Lobby Backdrop (behind doors -> sharp focus at arrival)
  const lobbyScale = useTransform(entranceProgress, [0.05, 0.85], [1.02, 1.1]);
  const lobbyOpacity = useTransform(entranceProgress, [0.02, 0.4], [0.25, 1]);
  const lobbyBlur = useTransform(
    entranceProgress,
    [0.2, 0.7],
    ['blur(6px)', 'blur(0px)'],
  );

  // Phase 2 (0.4 -> 1.0): Box Office Ticket Counter card fades & rises into center of lobby
  const frameOpacity = useTransform(entranceProgress, [0.4, 0.88], [0, 1]);
  const frameScale = useTransform(entranceProgress, [0.4, 1.0], [0.94, 1]);
  const frameY = useTransform(entranceProgress, [0.4, 1.0], [26, 0]);
  const frameBlur = useTransform(
    entranceProgress,
    [0.4, 0.82],
    ['blur(6px)', 'blur(0px)'],
  );
  const boardOpacity = useTransform(entranceProgress, [0.48, 0.94], [0, 1]);
  const boardY = useTransform(entranceProgress, [0.48, 1.0], [16, 0]);

  const animateToTarget = useCallback(
    (target: number, duration = 1.2) => {
      animControlsRef.current?.stop();
      targetProgressRef.current = target;
      animControlsRef.current = animate(entranceProgress, target, {
        duration: prefersReducedMotion ? 0 : duration,
        ease: [0.22, 1, 0.36, 1],
      });
    },
    [entranceProgress, prefersReducedMotion],
  );

  const handleEnterLobby = useCallback(() => {
    if (lockedRef.current) return;
    animateToTarget(1, 1.2);
  }, [animateToTarget]);

  const handleReplayEntrance = useCallback(() => {
    animControlsRef.current?.stop();
    lockedRef.current = false;
    targetProgressRef.current = 0;
    setIsLocked(false);
    setDoorsHidden(false);
    setIsBoardInteractive(false);
    setIsDoorCueInteractive(true);
    entranceProgress.set(0);
  }, [entranceProgress]);

  const handleWheel = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      if (lockedRef.current) return;

      const deltaPx = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (Math.abs(deltaPx) < 0.5) return;

      animControlsRef.current?.stop();
      const next = clamp01(targetProgressRef.current + deltaPx * 0.00135);
      targetProgressRef.current = next;
      animControlsRef.current = animate(entranceProgress, next, {
        duration: 0.16,
        ease: 'easeOut',
      });
    },
    [entranceProgress],
  );

  const handleTouchStart = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      if (lockedRef.current || e.touches.length === 0) return;
      animControlsRef.current?.stop();
      touchStartYRef.current = e.touches[0].clientY;
      touchStartProgressRef.current = entranceProgress.get();
    },
    [entranceProgress],
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      if (
        lockedRef.current ||
        touchStartYRef.current === null ||
        e.touches.length === 0
      ) {
        return;
      }
      const deltaY = touchStartYRef.current - e.touches[0].clientY;
      const next = clamp01(touchStartProgressRef.current + deltaY / 260);
      targetProgressRef.current = next;
      entranceProgress.set(next);
    },
    [entranceProgress],
  );

  const handleTouchEnd = useCallback(() => {
    if (lockedRef.current) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = null;
    const current = entranceProgress.get();
    if (current >= 0.65) {
      animateToTarget(1, Math.max(0.25, (1 - current) * 0.9));
    }
  }, [animateToTarget, entranceProgress]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (lockedRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        animateToTarget(1, 1.2);
      }
    },
    [animateToTarget],
  );

  const activeMovie =
    MOVIE_LISTINGS.find((m) => m.id === selectedMovieId) ?? MOVIE_LISTINGS[0];
  const activeLangOption =
    activeMovie.languageOptions.find((l) => l.id === selectedLang) ??
    activeMovie.languageOptions[0];
  const activeDate = dates[selectedDateIndex] ?? dates[0];
  const slots =
    activeLangOption.showsByDate[selectedDateIndex] ??
    activeLangOption.showsByDate[0];
  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  const handleMovieSelect = useCallback((movieId: string) => {
    setSelectedMovieId(movieId);
    const nextMovie =
      MOVIE_LISTINGS.find((m) => m.id === movieId) ?? MOVIE_LISTINGS[0];
    setSelectedLang(nextMovie.languageOptions[0].id);
    setSelectedSlotId(null);
  }, []);

  const handleLanguageSelect = useCallback((langId: string) => {
    setSelectedLang(langId);
    setSelectedSlotId(null);
  }, []);

  const handleDateChange = useCallback((dateIdx: DateIndex) => {
    setSelectedDateIndex(dateIdx);
    setSelectedSlotId(null);
  }, []);

  const handleConfirmShowtime = useCallback(() => {
    if (!selectedSlot) return;
    const chosenShortLabel = dates[selectedDateIndex].shortLabel;
    onChooseSeats({
      movieTitle: activeMovie.title,
      format: selectedSlot.format,
      languageFormat: activeLangOption.label,
      ticketPrice: activeMovie.ticketPrice,
      shortLabel: chosenShortLabel,
      slot: selectedSlot,
      subtitle: `${chosenShortLabel} · ${selectedSlot.time} · ${activeLangOption.label} · ${selectedSlot.hall}`,
    });
  }, [
    activeLangOption.label,
    activeMovie.ticketPrice,
    activeMovie.title,
    dates,
    onChooseSeats,
    selectedDateIndex,
    selectedSlot,
  ]);

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      tabIndex={isLocked ? undefined : 0}
      className={`relative h-full w-full overflow-hidden bg-[#09090B] text-zinc-100 select-none focus:outline-none ${
        isLocked ? '' : 'touch-none'
      }`}
      aria-label="VELOURA 3D entrance stage"
    >
      {/* ============================================================== */}
      {/* LAYER 1: LOBBY BACKDROP (Reveals seamlessly behind open doors) */}
      {/* ============================================================== */}
      <motion.div
        style={{
          scale: lobbyScale,
          opacity: lobbyOpacity,
          filter: lobbyBlur,
        }}
        className="absolute inset-0 z-0 will-change-transform"
      >
        <img
          src={ENTRANCE_ASSETS.lobbyImageUrl}
          alt="VELOURA 3D dark marble and brass lobby with cinema concierge at the ticket counter"
          referrerPolicy="no-referrer"
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="h-full w-full object-cover object-[50%_22%]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#09090B]/35 via-[#09090B]/30 to-[#09090B]/92"
          aria-hidden="true"
        />
      </motion.div>

      {/* Top-left [ ↺ Replay Entrance ] button once locked at 1.0 */}
      {isLocked && !prefersReducedMotion && (
        <motion.button
          type="button"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleReplayEntrance}
          className="absolute left-3 top-9 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#09090B]/75 px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-amber-300/45 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:left-6 sm:top-5"
        >
          <RotateCcw className="h-3 w-3 text-amber-300" />
          <span>Replay Entrance</span>
        </motion.button>
      )}

      {/* ============================================================== */}
      {/* LAYER 2: BOX OFFICE COUNTER BOARD (0.4 -> 1.0 inside same view)*/}
      {/* ============================================================== */}
      <motion.div
        style={{
          opacity: frameOpacity,
          scale: frameScale,
          y: frameY,
          filter: frameBlur,
        }}
        className={`absolute inset-0 z-10 flex items-end justify-center px-3 pb-3 pt-16 sm:px-6 sm:pb-6 sm:pt-20 ${
          isBoardInteractive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div className="relative max-h-[calc(100%-4.5rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-amber-300/25 bg-[#0A0A0E]/88 p-3 shadow-[0_28px_90px_rgba(0,0,0,0.92)] backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-[calc(100%-5.5rem)] sm:rounded-3xl sm:p-5">
          {/* Subtle Art-Deco brushed brass corner accents */}
          <span
            className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l border-t border-amber-300/45 sm:left-3 sm:top-3"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r border-t border-amber-300/45 sm:right-3 sm:top-3"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b border-l border-amber-300/45 sm:bottom-3 sm:left-3"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b border-r border-amber-300/45 sm:bottom-3 sm:right-3"
            aria-hidden="true"
          />

          <motion.div
            style={{ opacity: boardOpacity, y: boardY }}
            className="flex flex-col gap-2.5 sm:gap-3.5"
          >
            {/* Lobby Concierge Brand Sign + Dynamic Active Date Heading */}
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-300/90">
                VELOURA 3D · BOX OFFICE
              </span>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200/85 tabular-nums">
                {activeDate.fullLabel} SHOWTIMES
              </span>
            </div>

            {/* 1. Multi-Movie Selector Strip */}
            <div
              className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible sm:pb-0"
              role="tablist"
              aria-label={`Select movie playing on ${activeDate.fullLabel}`}
            >
              {MOVIE_LISTINGS.map((movie) => {
                const active = movie.id === activeMovie.id;
                return (
                  <button
                    key={movie.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleMovieSelect(movie.id)}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:px-3 sm:py-2 ${
                      active
                        ? 'border-amber-300/75 bg-gradient-to-r from-amber-300/18 to-amber-400/10 text-white shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                        : 'border-white/10 bg-zinc-900/75 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                    }`}
                  >
                    <span className="block truncate text-[11px] font-semibold tracking-wide sm:text-xs">
                      {movie.title}
                    </span>
                    <span
                      className={`mt-0.5 block truncate text-[10px] ${
                        active ? 'text-amber-200/85' : 'text-zinc-500'
                      }`}
                    >
                      {movie.languageFormatTag}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 2. Active Movie Header with Social Proof Rating + Interactive Language/Format Switcher */}
            <div className="border-y border-white/[0.08] py-2 sm:py-2.5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMovie.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-[var(--font-editorial)] text-xl font-semibold tracking-wide text-white sm:text-2xl">
                          {activeMovie.title}
                        </h2>
                        <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums whitespace-nowrap">
                          {activeMovie.ratingBadge}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-zinc-400">
                        {activeMovie.genre} · {activeMovie.duration} · {activeMovie.rating}
                      </span>
                    </div>

                    {/* Clickable Language & Format Pills */}
                    <div
                      className="mt-2 flex flex-wrap items-center gap-1.5"
                      role="tablist"
                      aria-label={`Select language and format for ${activeMovie.title}`}
                    >
                      {activeMovie.languageOptions.map((langOpt) => {
                        const isLangActive = langOpt.id === activeLangOption.id;
                        return (
                          <button
                            key={langOpt.id}
                            type="button"
                            role="tab"
                            aria-selected={isLangActive}
                            onClick={() => handleLanguageSelect(langOpt.id)}
                            className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                              isLangActive
                                ? 'border-amber-300 bg-amber-400 text-black shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                                : 'border-white/15 bg-zinc-900/80 text-zinc-300 hover:border-amber-300/45 hover:text-white'
                            }`}
                          >
                            {langOpt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 3. Sleek 3-Day Dynamic Date Selector Strip + Showtime Dot Key */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-zinc-900/90 p-1 sm:flex-nowrap sm:rounded-full sm:p-0.5"
                role="tablist"
                aria-label="Select show date"
              >
                {dates.map((d) => {
                  const active = d.index === selectedDateIndex;
                  return (
                    <button
                      key={d.isoDate}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleDateChange(d.index)}
                      className={`min-h-[28px] rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[30px] sm:px-3 sm:text-[11px] ${
                        active
                          ? 'bg-amber-400 text-black shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                          : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100'
                      }`}
                    >
                      {d.pillLabel}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex items-center gap-3 text-[10px] font-medium text-zinc-400"
                aria-label="Showtime availability legend"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Available</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                  <span>Filling Fast</span>
                </span>
              </div>
            </div>

            {/* 4. Dynamic Showtimes Grid Bound to selectedLang & selectedDateIndex */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeMovie.id}-${activeLangOption.id}-${selectedDateIndex}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-2.5"
                role="radiogroup"
                aria-label={`Available ${activeLangOption.label} showtimes for ${activeMovie.title} on ${activeDate.fullLabel}`}
              >
                {slots.map((slot) => {
                  const isSelected = slot.id === selectedSlotId;
                  const statusStyle = STATUS_STYLES[slot.status];

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`group flex flex-col justify-between gap-1 rounded-xl border px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        isSelected
                          ? 'border-amber-300/85 bg-gradient-to-br from-amber-400/18 via-[#17151C] to-[#111116] shadow-[0_0_20px_rgba(251,191,36,0.18)]'
                          : 'border-white/10 bg-[#121216]/90 hover:border-white/25 hover:bg-[#17171D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[13px] font-bold tracking-tight text-white tabular-nums sm:text-sm">
                          {slot.time}
                        </span>
                        {isSelected && (
                          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-300 text-zinc-950">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 truncate text-[10px] font-medium text-zinc-400">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusStyle.dot}`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{slot.periodLabel}</span>
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[10px] font-medium tabular-nums ${
                            slot.status === 'filling-fast'
                              ? 'text-amber-300'
                              : isSelected
                                ? 'text-amber-100'
                                : 'text-zinc-300'
                          }`}
                        >
                          {slot.seatsLeft} Left
                        </span>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {/* 4. Primary Action Bar */}
            <div className="flex flex-col items-center justify-between gap-2.5 pt-0.5 sm:flex-row">
              <p className="truncate text-center text-[11px] text-zinc-400 sm:text-left sm:text-xs">
                {selectedSlot
                  ? `${activeMovie.title} · ${activeLangOption.label} · ${activeDate.shortLabel} · ${selectedSlot.time}`
                  : `${activeMovie.title} · ${activeLangOption.label} · ${activeDate.shortLabel} — Select a showtime`}
              </p>

              <button
                type="button"
                disabled={!selectedSlot}
                onClick={handleConfirmShowtime}
                className={`inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:w-auto sm:text-[13px] ${
                  selectedSlot
                    ? 'bg-gradient-to-r from-white via-[#FEF3C7] to-[#FDE68A] text-zinc-950 shadow-[0_0_28px_rgba(253,230,138,0.35)] hover:brightness-105'
                    : 'cursor-not-allowed border border-white/10 bg-zinc-900/80 text-zinc-500'
                }`}
              >
                <span>CHOOSE YOUR SEATS</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* ============================================================== */}
      {/* LAYER 3: GRAND 3D SWINGING CINEMA DOORS (0.0 -> 0.5)           */}
      {/* ============================================================== */}
      {!doorsHidden && (
        <motion.div
          style={{
            scale: doorStageScale,
            opacity: doorStageOpacity,
            perspective: 1600,
            transformStyle: 'preserve-3d',
          }}
          onClick={isDoorCueInteractive ? handleEnterLobby : undefined}
          className={`absolute inset-0 z-20 will-change-transform ${
            isDoorCueInteractive
              ? 'pointer-events-auto cursor-pointer'
              : 'pointer-events-none'
          }`}
        >
          {/* Warm golden light glowing down the center doorway seam */}
          <motion.div
            style={{ opacity: centerGapGlowOpacity }}
            className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-16 -translate-x-1/2 bg-gradient-to-r from-transparent via-amber-300/45 to-transparent blur-md"
            aria-hidden="true"
          />

          {/* Left 3D Swinging Door Panel (splits cinema-doors.jpg cleanly at 50%) */}
          <motion.div
            style={{
              rotateY: leftDoorRotateY,
              transformOrigin: 'left center',
              backfaceVisibility: 'hidden',
            }}
            className="absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-[#09090B] shadow-[inset_-12px_0_32px_rgba(0,0,0,0.75)] will-change-transform"
            aria-hidden="true"
          >
            <img
              src={ENTRANCE_ASSETS.doorsImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute left-0 top-0 h-full w-[200%] max-w-none object-cover object-center"
            />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_2px,rgba(0,0,0,0.12)_2px,rgba(0,0,0,0.12)_10px)] mix-blend-overlay" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-[#09090B]/20 to-[#09090B]/65" />
            <div className="absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b from-amber-200/10 via-amber-300/70 to-amber-200/10" />
          </motion.div>

          {/* Right 3D Swinging Door Panel (splits cinema-doors.jpg cleanly at 50%) */}
          <motion.div
            style={{
              rotateY: rightDoorRotateY,
              transformOrigin: 'right center',
              backfaceVisibility: 'hidden',
            }}
            className="absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-[#09090B] shadow-[inset_12px_0_32px_rgba(0,0,0,0.75)] will-change-transform"
            aria-hidden="true"
          >
            <img
              src={ENTRANCE_ASSETS.doorsImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute right-0 top-0 h-full w-[200%] max-w-none object-cover object-center"
            />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_2px,rgba(0,0,0,0.12)_2px,rgba(0,0,0,0.12)_10px)] mix-blend-overlay" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-[#09090B]/20 to-[#09090B]/65" />
            <div className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-amber-200/10 via-amber-300/70 to-amber-200/10" />
          </motion.div>

          {/* Embossed Brass Crest, Editorial Title & Interactive Enter Lobby CTA */}
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-between px-4 pb-10 pt-12 sm:py-14">
            <motion.div
              style={{ opacity: crestOpacity }}
              className="rounded-full border border-amber-300/40 bg-[#09090B]/80 px-5 py-1.5 shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
            >
              <span className="text-[11px] font-semibold tracking-[0.34em] text-amber-200">
                VELOURA 3D
              </span>
            </motion.div>

            <motion.div
              style={{ opacity: titleOpacity, y: titleY }}
              className="flex flex-col items-center text-center"
            >
              <h1 className="font-[var(--font-editorial)] text-4xl font-semibold tracking-[0.06em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)] sm:text-6xl md:text-7xl">
                ECLIPSE: HORIZON
              </h1>
              <p className="mt-2 text-xs font-medium tracking-[0.26em] text-amber-200/85 drop-shadow">
                AN IMAX LASER PRESENTATION
              </p>

              {/* Pulsing glassmorphic hint pill right over the closed theater doors */}
              <motion.div
                style={{ opacity: doorCueOpacity }}
                className="mt-6"
              >
                <span className="inline-flex animate-pulse items-center gap-2 rounded-full border border-amber-300/40 bg-[#09090B]/70 px-4 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.2)] backdrop-blur-md sm:text-[11px]">
                  SCROLL OR TAP DOORS TO ENTER ✦
                </span>
              </motion.div>
            </motion.div>

            <motion.div
              style={{ opacity: doorCueOpacity }}
              className={`flex flex-col items-center gap-2.5 ${
                isDoorCueInteractive ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnterLobby();
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-amber-300/60 bg-gradient-to-r from-[#FEF3C7] via-[#FDE68A] to-[#FCD34D] px-6 py-2 text-xs font-semibold tracking-[0.18em] text-zinc-950 shadow-[0_0_32px_rgba(253,230,138,0.4)] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <span>ENTER LOBBY ✦</span>
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* Subtle bottom entrance-progress hairline (fades out once locked at 1.0) */}
      {!isLocked && (
        <motion.div
          style={{ scaleX: entranceProgress, transformOrigin: 'left' }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] bg-gradient-to-r from-amber-400/70 via-amber-200 to-white/80"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AISLE_AFTER_SEAT,
  formatTooltipPill,
  getSeatDemandLabel,
  getSeatHeatTier,
  getSeatTierForRow,
  HeatTier,
  isSeatTaken,
  ROWS,
  SEAT_TIERS,
  SEATS_PER_ROW,
  SeatSelection,
  SeatTierId,
} from '../data/auditorium';

const HEAT_TIER_CLASSES: Record<HeatTier, string> = {
  0: 'border-white/10 bg-[#141418] text-zinc-400 hover:border-white/30 hover:bg-zinc-800/80 hover:text-zinc-100',
  1: 'border-amber-500/20 bg-[#1B1714] text-zinc-300 hover:border-amber-400/45 hover:bg-[#241D18] hover:text-amber-50',
  2: 'border-amber-500/32 bg-[#231B13] text-amber-100/90 hover:border-amber-400/55 hover:bg-[#2C2117] hover:text-white',
  3: 'border-orange-500/42 bg-[#2D1D13] text-orange-100 hover:border-orange-400/70 hover:bg-[#382316] hover:text-white',
  4: 'border-orange-400/55 bg-[#382114] text-orange-50 shadow-[0_0_12px_rgba(249,115,22,0.16)] hover:border-orange-300/80 hover:bg-[#442717] hover:text-white',
};

interface SeatMap2DProps {
  visible: boolean;
  selection: SeatSelection;
  onSelectSeat: (rowIndex: number, seatNumber: number) => void;
  onSelectTier?: (tierId: SeatTierId) => void;
}

interface TooltipCoords {
  x: number;
  y: number;
  ready: boolean;
}

export function SeatMap2D({
  visible,
  selection,
  onSelectSeat,
  onSelectTier,
}: SeatMap2DProps) {
  const activeTier = getSeatTierForRow(selection.rowIndex);
  const prefersReducedMotion = useReducedMotion();
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const lastTargetRef = useRef<string>('');
  const [tooltip, setTooltip] = useState<TooltipCoords>({
    x: 0,
    y: 0,
    ready: false,
  });

  const updateTooltipPosition = useCallback(() => {
    const grid = gridRef.current;
    if (!grid || selection.seats.length === 0) return;

    const firstSeat = selection.seats[0];
    const lastSeat = selection.seats[selection.seats.length - 1];
    const row = ROWS[selection.rowIndex];
    const firstEl = grid.querySelector<HTMLElement>(
      `[data-seat-key="${row}-${firstSeat}"]`,
    );
    const lastEl = grid.querySelector<HTMLElement>(
      `[data-seat-key="${row}-${lastSeat}"]`,
    );

    if (!firstEl || !lastEl) return;

    const gridRect = grid.getBoundingClientRect();
    const firstRect = firstEl.getBoundingClientRect();
    const lastRect = lastEl.getBoundingClientRect();

    const centerX = (firstRect.left + lastRect.right) / 2 - gridRect.left;
    const topY = firstRect.top - gridRect.top;

    setTooltip({
      x: centerX,
      y: topY,
      ready: true,
    });
  }, [selection.rowIndex, selection.seats]);

  useLayoutEffect(() => {
    updateTooltipPosition();
  }, [updateTooltipPosition, visible]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const observer = new ResizeObserver(() => {
      updateTooltipPosition();
    });
    observer.observe(grid);
    window.addEventListener('resize', updateTooltipPosition);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateTooltipPosition);
    };
  }, [updateTooltipPosition]);

  const handleSeatHitFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY);
      const seatButton = el?.closest<HTMLElement>('[data-seat-row][data-seat-num]');
      if (!seatButton) return;

      const rowIdx = Number(seatButton.dataset.seatRow);
      const seatNum = Number(seatButton.dataset.seatNum);
      if (Number.isNaN(rowIdx) || Number.isNaN(seatNum)) return;

      const key = `${rowIdx}-${seatNum}`;
      if (key === lastTargetRef.current) return;
      lastTargetRef.current = key;
      onSelectSeat(rowIdx, seatNum);
    },
    [onSelectSeat],
  );

  useEffect(() => {
    const handlePointerUp = () => {
      isDraggingRef.current = false;
      lastTargetRef.current = '';
    };
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const tooltipText = formatTooltipPill(selection.rowIndex, selection.seats);

  return (
    <motion.div
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.96,
      }}
      transition={{
        duration: 0.45,
        ease: [0.16, 1, 0.3, 1],
      }}
      aria-hidden={!visible}
      className={`absolute inset-0 z-10 flex flex-col items-center justify-center px-3 py-4 sm:px-6 ${
        visible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Subtle dark atmospheric scrim so 2D seat map remains razor sharp above 3D backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-[#09090B]/85"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        {/* Crisp Interactive 3-Tier Pricing Legend Bar */}
        <div
          className="mb-3 flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/10 bg-zinc-950/90 p-1 shadow-lg sm:mb-5 sm:rounded-full"
          role="group"
          aria-label="Auditorium seat pricing tiers"
        >
          {SEAT_TIERS.map((tier) => {
            const isTierActive = activeTier.id === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onSelectTier?.(tier.id)}
                aria-pressed={isTierActive}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:px-3 sm:text-[11px] ${
                  isTierActive
                    ? 'bg-[#2563EB] text-white shadow-[0_0_14px_rgba(37,99,235,0.45)]'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <span aria-hidden="true">{tier.icon}</span>
                <span>
                  {tier.label} · ₹{tier.price}
                </span>
              </button>
            );
          })}
        </div>

        {/* Curved SCREEN indicator */}
        <div className="mb-4 flex w-full max-w-[340px] flex-col items-center sm:mb-7 sm:max-w-[440px]">
          <div className="relative h-8 w-full overflow-hidden">
            <svg
              viewBox="0 0 440 36"
              fill="none"
              className="h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="screenArcGrad" x1="0" y1="0" x2="440" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
                  <stop offset="50%" stopColor="rgba(255,255,255,0.85)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
                </linearGradient>
                <linearGradient id="screenGlowGrad" x1="220" y1="6" x2="220" y2="36" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="rgba(217,164,65,0.22)" />
                  <stop offset="100%" stopColor="rgba(217,164,65,0)" />
                </linearGradient>
              </defs>
              <path
                d="M16 18 Q220 2 424 18 L434 36 L6 36 Z"
                fill="url(#screenGlowGrad)"
              />
              <path
                d="M16 18 Q220 2 424 18"
                stroke="url(#screenArcGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="-mt-1 text-[10px] font-semibold tracking-[0.34em] text-zinc-400">
            SCREEN
          </span>
        </div>

        {/* Interactive Seat Grid */}
        <div
          ref={gridRef}
          onPointerMove={(e) => {
            if (!isDraggingRef.current || !visible) return;
            handleSeatHitFromPoint(e.clientX, e.clientY);
          }}
          className="relative flex touch-none flex-col items-center gap-1.5 sm:gap-2"
          role="grid"
          aria-label="Cinema seat map, rows A to H, seats 1 to 10"
        >
          {/* Floating White Tooltip Pill above selected seats */}
          {tooltip.ready && (
            <motion.div
              initial={false}
              animate={{
                x: tooltip.x,
                y: tooltip.y - 10,
              }}
              transition={{
                type: 'spring',
                stiffness: 440,
                damping: 32,
                mass: 0.7,
              }}
              className="pointer-events-none absolute left-0 top-0 z-30"
              style={{ willChange: 'transform' }}
            >
              <div className="-translate-x-1/2 -translate-y-full">
                <div className="relative rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-zinc-950 shadow-[0_8px_24px_rgba(0,0,0,0.55)] whitespace-nowrap tabular-nums sm:px-3.5 sm:text-xs">
                  {tooltipText}
                  <span
                    className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {ROWS.map((rowLabel, rowIndex) => {
            const isSelectedRow = selection.rowIndex === rowIndex;
            return (
              <div
                key={rowLabel}
                role="row"
                className="flex items-center gap-2 sm:gap-3"
              >
                <span
                  className={`w-4 text-right font-mono text-[11px] font-medium transition-colors ${
                    isSelectedRow ? 'text-white' : 'text-zinc-500'
                  }`}
                >
                  {rowLabel}
                </span>

                <div className="flex items-center gap-1 sm:gap-1.5">
                  {Array.from({ length: SEATS_PER_ROW }, (_, idx) => {
                    const seatNumber = idx + 1;
                    const taken = isSeatTaken(rowIndex, seatNumber);
                    const selected =
                      isSelectedRow && selection.seats.includes(seatNumber);
                    const hasAisleAfter = seatNumber === AISLE_AFTER_SEAT;
                    const heatTier = getSeatHeatTier(rowIndex, seatNumber);
                    const freeClass = heatmapEnabled
                      ? HEAT_TIER_CLASSES[heatTier]
                      : HEAT_TIER_CLASSES[0];

                    return (
                      <div
                        key={seatNumber}
                        className={`flex items-center ${
                          hasAisleAfter ? 'mr-3 sm:mr-5' : ''
                        }`}
                      >
                        <button
                          type="button"
                          data-seat-key={`${rowLabel}-${seatNumber}`}
                          data-seat-row={rowIndex}
                          data-seat-num={seatNumber}
                          disabled={taken}
                          aria-label={`Row ${rowLabel} Seat ${seatNumber}${
                            taken
                              ? ', taken'
                              : selected
                                ? ', selected'
                                : heatmapEnabled
                                  ? `, available, ${getSeatDemandLabel(heatTier)}`
                                  : ', available'
                          }`}
                          aria-pressed={selected}
                          onPointerDown={(e) => {
                            if (taken) return;
                            e.preventDefault();
                            isDraggingRef.current = true;
                            lastTargetRef.current = `${rowIndex}-${seatNumber}`;
                            onSelectSeat(rowIndex, seatNumber);
                          }}
                          onClick={() => {
                            if (!taken) {
                              onSelectSeat(rowIndex, seatNumber);
                            }
                          }}
                          className={`relative flex h-7 w-7 items-center justify-center rounded-md border font-mono text-[11px] font-medium tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1 focus-visible:ring-offset-[#09090B] sm:h-9 sm:w-9 sm:rounded-lg sm:text-xs ${
                            selected
                              ? 'scale-[1.04] border-[#60A5FA] bg-[#2563EB] text-white shadow-[0_0_18px_rgba(37,99,235,0.55)]'
                              : taken
                                ? 'cursor-not-allowed border-white/[0.04] bg-zinc-800/50 text-zinc-600'
                                : `cursor-pointer ${freeClass}`
                          }`}
                        >
                          {selected && !prefersReducedMotion && (
                            <motion.span
                              key={`pulse-${selection.rowIndex}-${selection.seats.join('-')}`}
                              aria-hidden="true"
                              initial={{ scale: 1, opacity: 0.55 }}
                              animate={{
                                scale: [1, 1.24, 1],
                                opacity: [0.55, 0.08, 0.55],
                              }}
                              transition={{
                                duration: 2.2,
                                ease: 'easeInOut',
                                repeat: Infinity,
                              }}
                              className="pointer-events-none absolute -inset-0.5 rounded-[inherit] border border-[#93C5FD]/80"
                              style={{ willChange: 'transform, opacity' }}
                            />
                          )}
                          {taken ? (
                            <span className="relative flex items-center justify-center">
                              <span className="opacity-45">{seatNumber}</span>
                              <span
                                className="pointer-events-none absolute h-[1px] w-3.5 -rotate-45 bg-zinc-500/70"
                                aria-hidden="true"
                              />
                            </span>
                          ) : (
                            <span className="relative z-10">{seatNumber}</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <span
                  className={`w-4 text-left font-mono text-[11px] font-medium transition-colors ${
                    isSelectedRow ? 'text-white' : 'text-zinc-500'
                  }`}
                >
                  {rowLabel}
                </span>
              </div>
            );
          })}
        </div>

        {/* Clean Unboxed Legend & Heatmap Scale */}
        <div className="mt-5 flex flex-col items-center gap-3 sm:mt-7">
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-zinc-400 sm:gap-6">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-[4px] border border-white/15 bg-[#141418]"
                aria-hidden="true"
              />
              <span>Free</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="relative inline-flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border border-white/[0.04] bg-zinc-800/60"
                aria-hidden="true"
              >
                <span className="h-[1px] w-2.5 -rotate-45 bg-zinc-500" />
              </span>
              <span>Taken</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-[4px] border border-[#60A5FA] bg-[#2563EB] shadow-[0_0_10px_rgba(37,99,235,0.5)]"
                aria-hidden="true"
              />
              <span className="font-medium text-zinc-200">Yours</span>
            </div>
          </div>

          {/* Heatmap Toggle & Section Fill Scale */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-400">
            <button
              type="button"
              onClick={() => setHeatmapEnabled((prev) => !prev)}
              aria-pressed={heatmapEnabled}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                heatmapEnabled
                  ? 'border-orange-400/40 bg-orange-500/15 text-orange-200'
                  : 'border-white/10 bg-zinc-900/80 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
              }`}
            >
              <Flame
                className={`h-3 w-3 ${
                  heatmapEnabled ? 'text-orange-400' : 'text-zinc-500'
                }`}
              />
              <span>Heatmap {heatmapEnabled ? 'On' : 'Off'}</span>
            </button>

            {heatmapEnabled && (
              <div
                className="flex items-center gap-1.5"
                aria-label="Heatmap demand scale from quiet to filling fast"
              >
                <span className="text-zinc-500">Quiet</span>
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  <span className="h-2.5 w-3 rounded-[2px] border border-white/10 bg-[#141418]" />
                  <span className="h-2.5 w-3 rounded-[2px] border border-amber-500/20 bg-[#1B1714]" />
                  <span className="h-2.5 w-3 rounded-[2px] border border-amber-500/32 bg-[#231B13]" />
                  <span className="h-2.5 w-3 rounded-[2px] border border-orange-500/42 bg-[#2D1D13]" />
                  <span className="h-2.5 w-3 rounded-[2px] border border-orange-400/55 bg-[#382114]" />
                </div>
                <span className="text-orange-300/90">Filling fast</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

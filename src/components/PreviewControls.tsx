import { ChevronDown, ChevronUp, MoveHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AISLE_AFTER_SEAT,
  formatTooltipPill,
  getSeatTierForRow,
  isSeatTaken,
  ROWS,
  SEATS_PER_ROW,
  SeatSelection,
} from '../data/auditorium';

interface PreviewControlsProps {
  visible: boolean;
  selection: SeatSelection;
  hasLooked: boolean;
  onSelectSeat: (rowIndex: number, seatNumber: number) => void;
  onStepRow: (delta: -1 | 1) => void;
}

export function PreviewControls({
  visible,
  selection,
  hasLooked,
  onSelectSeat,
  onStepRow,
}: PreviewControlsProps) {
  const rowLabel = ROWS[selection.rowIndex] ?? 'E';
  const activeTier = getSeatTierForRow(selection.rowIndex);
  const canMoveFront = selection.rowIndex > 0;
  const canMoveBack = selection.rowIndex < ROWS.length - 1;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between px-3 py-3 sm:px-6 sm:py-5"
        >
          {/* Top view indicator & subtle drag-to-look cue */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-full border border-white/12 bg-[#111115]/92 px-3.5 py-1 text-xs font-medium text-zinc-100 tabular-nums shadow-lg">
              {formatTooltipPill(selection.rowIndex, selection.seats)} · {activeTier.icon} {activeTier.label} · ₹{activeTier.price}
            </div>
            <AnimatePresence>
              {!hasLooked && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300/90 drop-shadow"
                >
                  <MoveHorizontal className="h-3.5 w-3.5 text-amber-400" />
                  <span>Drag left or right to look around</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Floating Mini-Row Seat Bar at bottom of 3D viewport */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl border border-white/12 bg-[#111115]/95 px-2.5 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.65)] sm:gap-3 sm:rounded-full sm:px-4 sm:py-2"
            role="region"
            aria-label="Slide to neighboring seats in 3D"
          >
            {/* Row Stepper (A..H) */}
            <div className="flex items-center gap-1 border-r border-white/10 pr-2 sm:pr-3">
              <button
                type="button"
                onClick={() => onStepRow(-1)}
                disabled={!canMoveFront}
                aria-label="Move one row closer to screen"
                className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[2.6rem] text-center font-mono text-[11px] font-semibold text-zinc-100 whitespace-nowrap">
                Row {rowLabel}
              </span>
              <button
                type="button"
                onClick={() => onStepRow(1)}
                disabled={!canMoveBack}
                aria-label="Move one row further from screen"
                className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 10-Seat Mini Strip */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              {Array.from({ length: SEATS_PER_ROW }, (_, idx) => {
                const seatNum = idx + 1;
                const taken = isSeatTaken(selection.rowIndex, seatNum);
                const selected = selection.seats.includes(seatNum);
                const hasAisle = seatNum === AISLE_AFTER_SEAT;

                return (
                  <div
                    key={seatNum}
                    className={hasAisle ? 'mr-1.5 sm:mr-2.5' : ''}
                  >
                    <button
                      type="button"
                      disabled={taken}
                      onClick={() =>
                        !taken && onSelectSeat(selection.rowIndex, seatNum)
                      }
                      aria-label={`Row ${rowLabel} Seat ${seatNum}${
                        taken ? ', taken' : selected ? ', selected' : ''
                      }`}
                      aria-pressed={selected}
                      className={`flex h-7 w-6 items-center justify-center rounded-md border font-mono text-[10px] font-medium tabular-nums transition-all duration-150 sm:h-8 sm:w-8 sm:rounded-lg sm:text-xs ${
                        selected
                          ? 'border-[#60A5FA] bg-[#2563EB] text-white shadow-[0_0_12px_rgba(37,99,235,0.55)]'
                          : taken
                            ? 'cursor-not-allowed border-white/[0.04] bg-zinc-800/50 text-zinc-600'
                            : 'cursor-pointer border-white/10 bg-[#18181E] text-zinc-400 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {seatNum}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

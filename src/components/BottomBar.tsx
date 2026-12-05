import { ArrowRight, Eye, LayoutGrid } from 'lucide-react';
import {
  formatRowSeatReadout,
  SeatSelection,
  TICKET_PRICE,
} from '../data/auditorium';

export type ViewMode = 'seats' | 'preview';

interface BottomBarProps {
  mode: ViewMode;
  onToggleMode: () => void;
  selection: SeatSelection;
  ticketPrice?: number;
  onContinueToSnacks: () => void;
}

export function BottomBar({
  mode,
  onToggleMode,
  selection,
  ticketPrice = TICKET_PRICE,
  onContinueToSnacks,
}: BottomBarProps) {
  const count = selection.seats.length;
  const total = count * ticketPrice;
  const readout = formatRowSeatReadout(selection.rowIndex, selection.seats);

  return (
    <footer className="relative z-20 shrink-0 border-t border-white/[0.07] bg-[#09090B]/95 px-4 py-3 sm:px-6 sm:py-3.5">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Live readout row on mobile, integrated left/center on desktop */}
        <div className="flex items-center justify-between gap-3 sm:order-2 sm:flex-1 sm:justify-center">
          <span className="text-xs font-medium text-zinc-100 tabular-nums sm:text-sm">
            {readout}
          </span>
          <span className="hidden text-zinc-600 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-xs text-zinc-400 tabular-nums sm:text-[13px]">
            {count} × ₹{ticketPrice} = ₹{total}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-between gap-3 sm:contents">
          <button
            type="button"
            onClick={onToggleMode}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-white/12 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-white/25 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] whitespace-nowrap sm:order-1 sm:min-h-[42px] sm:text-[13px]"
          >
            {mode === 'seats' ? (
              <>
                <Eye className="h-4 w-4 text-zinc-300" />
                <span>Preview</span>
              </>
            ) : (
              <>
                <LayoutGrid className="h-4 w-4 text-zinc-300" />
                <span>Seats</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onContinueToSnacks}
            className="inline-flex min-h-[44px] flex-1 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-zinc-950 shadow-sm transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] whitespace-nowrap sm:order-3 sm:flex-initial sm:min-h-[42px] sm:px-6 sm:text-[13px]"
          >
            <span className="tabular-nums">Continue to Snacks · ₹{total}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}

import { Minus, Plus } from 'lucide-react';
import { MAX_TICKETS, MIN_TICKETS, MOVIE_INFO } from '../data/auditorium';

interface TopBarProps {
  ticketCount: number;
  onChangeTicketCount: (nextCount: number) => void;
  title?: string;
  subtitle?: string;
  languageFormat?: string;
}

export function TopBar({
  ticketCount,
  onChangeTicketCount,
  title = MOVIE_INFO.title,
  subtitle = MOVIE_INFO.subtitle,
  languageFormat = 'TAMIL · IMAX 3D',
}: TopBarProps) {
  const canDecrease = ticketCount > MIN_TICKETS;
  const canIncrease = ticketCount < MAX_TICKETS;

  return (
    <header className="relative z-20 shrink-0 border-b border-white/[0.07] bg-[#09090B]/90 px-4 pb-2.5 pt-8 sm:px-6 sm:pb-3 sm:pt-7 md:py-3.5">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-display text-base font-semibold tracking-tight text-white sm:text-lg">
              {title}
            </h1>
            <span className="rounded-md border border-amber-300/35 bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-amber-200 whitespace-nowrap">
              {languageFormat}
            </span>
            <span className="hidden text-xs font-medium tracking-widest text-zinc-500 sm:inline">
              · {MOVIE_INFO.brand}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-zinc-400 sm:text-[13px]">
            {subtitle}
          </p>
        </div>

        <div
          className="flex shrink-0 items-center rounded-full border border-white/10 bg-zinc-900/95 p-0.5 shadow-sm"
          role="group"
          aria-label="Ticket quantity"
        >
          <button
            type="button"
            onClick={() => canDecrease && onChangeTicketCount(ticketCount - 1)}
            disabled={!canDecrease}
            aria-label="Decrease tickets"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <span className="min-w-[4.75rem] px-1 text-center text-xs font-medium tabular-nums text-zinc-100 whitespace-nowrap sm:min-w-[5.25rem] sm:text-[13px]">
            {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}
          </span>

          <button
            type="button"
            onClick={() => canIncrease && onChangeTicketCount(ticketCount + 1)}
            disabled={!canIncrease}
            aria-label="Increase tickets"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

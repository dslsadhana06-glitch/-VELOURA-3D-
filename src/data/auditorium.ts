import { SHOW_DATES } from './showtimes';

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export type RowId = (typeof ROWS)[number];

export const SEATS_PER_ROW = 10;
export const AISLE_AFTER_SEAT = 5;
export const TICKET_PRICE = 220;
export const MIN_TICKETS = 1;
export const MAX_TICKETS = 6;

export const MOVIE_INFO = {
  brand: 'VELOURA 3D',
  title: 'RAMAYANA',
  subtitle: `${SHOW_DATES[0].shortLabel} · 07:30 PM · TAMIL · IMAX 3D · IMAX Hall 3`,
  screenTextureUrl:
    '/assets/aistudio/Cinematic_widescreen_sci-fi_blockbuster_movie_7f13f598_9c8f5d00.png',
};

export type SeatTierId = 'vip' | 'prime' | 'classic';

export interface SeatTierConfig {
  id: SeatTierId;
  label: string;
  shortLabel: string;
  icon: string;
  price: number;
  rows: number[];
}

export const SEAT_TIERS: SeatTierConfig[] = [
  {
    id: 'vip',
    label: 'VIP RECLINER',
    shortLabel: 'VIP Recliner',
    icon: '👑',
    price: 450,
    rows: [6, 7], // Rows G, H (elevated rear stadium rows)
  },
  {
    id: 'prime',
    label: 'PRIME',
    shortLabel: 'Prime',
    icon: '★',
    price: 220,
    rows: [3, 4, 5], // Rows D, E, F (center sweet spot)
  },
  {
    id: 'classic',
    label: 'CLASSIC',
    shortLabel: 'Classic',
    icon: '●',
    price: 150,
    rows: [0, 1, 2], // Rows A, B, C (front auditorium rows)
  },
];

export function getSeatTierForRow(rowIndex: number): SeatTierConfig {
  return (
    SEAT_TIERS.find((tier) => tier.rows.includes(rowIndex)) ?? SEAT_TIERS[1]
  );
}

export interface SeatSelection {
  rowIndex: number;
  seats: number[];
}

// Realistic auditorium occupancy pattern (Row E seats 5-6 remain free for default selection)
const TAKEN_SEAT_KEYS = new Set<string>([
  'A-1',
  'A-2',
  'A-9',
  'A-10',
  'B-3',
  'B-4',
  'B-8',
  'C-1',
  'C-2',
  'C-6',
  'C-7',
  'D-4',
  'D-5',
  'D-9',
  'D-10',
  'E-1',
  'E-2',
  'E-9',
  'F-3',
  'F-4',
  'F-7',
  'F-8',
  'G-2',
  'G-5',
  'G-6',
  'H-1',
  'H-8',
  'H-9',
  'H-10',
]);

export function seatKey(row: RowId, seat: number): string {
  return `${row}-${seat}`;
}

export function isSeatTaken(rowIndex: number, seat: number): boolean {
  const row = ROWS[rowIndex];
  if (!row) return true;
  return TAKEN_SEAT_KEYS.has(seatKey(row, seat));
}

/**
 * Checks whether [startSeat, startSeat + count - 1] is inside 1..10 and completely free.
 */
function isBlockAvailable(rowIndex: number, startSeat: number, count: number): boolean {
  if (startSeat < 1 || startSeat + count - 1 > SEATS_PER_ROW) return false;
  for (let s = startSeat; s < startSeat + count; s++) {
    if (isSeatTaken(rowIndex, s)) return false;
  }
  return true;
}

/**
 * Finds a contiguous block of `count` free seats in `rowIndex` closest to `anchorSeat`.
 * Prefers placing the anchor seat within or at the start of the block.
 */
export function findContiguousBlockInRow(
  rowIndex: number,
  anchorSeat: number,
  count: number,
): number[] | null {
  if (rowIndex < 0 || rowIndex >= ROWS.length) return null;

  // Ideal start places anchor near the start or center of the block
  const idealStart = Math.max(
    1,
    Math.min(SEATS_PER_ROW - count + 1, anchorSeat - Math.floor((count - 1) / 2)),
  );

  // Also test exact anchor as start first if user clicked left side of block
  const candidateStarts: number[] = [];
  const clampedAnchorStart = Math.max(1, Math.min(SEATS_PER_ROW - count + 1, anchorSeat));

  // Build candidate starts ordered by proximity to ideal / clicked seat
  for (let offset = 0; offset <= SEATS_PER_ROW; offset++) {
    const right = clampedAnchorStart + offset;
    const left = clampedAnchorStart - offset;
    if (right <= SEATS_PER_ROW - count + 1 && !candidateStarts.includes(right)) {
      candidateStarts.push(right);
    }
    if (left >= 1 && !candidateStarts.includes(left)) {
      candidateStarts.push(left);
    }
  }

  // Prefer the ideal centered start if both ideal and anchor are equally valid and anchor is free
  if (isBlockAvailable(rowIndex, idealStart, count) && !isSeatTaken(rowIndex, anchorSeat)) {
    // Check if idealStart includes anchorSeat
    if (anchorSeat >= idealStart && anchorSeat < idealStart + count) {
      return Array.from({ length: count }, (_, i) => idealStart + i);
    }
  }

  for (const start of candidateStarts) {
    if (isBlockAvailable(rowIndex, start, count)) {
      // Only snap in same row if anchor itself is free, OR if caller wants nearest in row
      return Array.from({ length: count }, (_, i) => start + i);
    }
  }

  return null;
}

/**
 * Finds the nearest available contiguous block when clicking/dragging on a specific seat.
 * If the clicked seat itself is taken, returns null so we don't jump unexpectedly while dragging over taken seats.
 */
export function selectBlockAtSeat(
  rowIndex: number,
  clickedSeat: number,
  count: number,
): SeatSelection | null {
  if (isSeatTaken(rowIndex, clickedSeat)) return null;

  const maxStart = SEATS_PER_ROW - count + 1;
  // Try starts that include `clickedSeat` first (starting with clickedSeat as left-most, or centered)
  const candidates: number[] = [];
  const centeredStart = Math.max(
    1,
    Math.min(maxStart, clickedSeat - Math.floor((count - 1) / 2)),
  );
  candidates.push(centeredStart);

  for (let s = Math.max(1, clickedSeat - count + 1); s <= Math.min(maxStart, clickedSeat); s++) {
    if (!candidates.includes(s)) candidates.push(s);
  }

  for (const start of candidates) {
    if (isBlockAvailable(rowIndex, start, count)) {
      return {
        rowIndex,
        seats: Array.from({ length: count }, (_, i) => start + i),
      };
    }
  }

  return null;
}

/**
 * Finds the best available contiguous block of `count` seats starting from a preferred row & seat.
 * Used when changing the ticket count stepper (- / +).
 */
export function findBestAvailableBlock(
  preferredRowIndex: number,
  preferredStartSeat: number,
  count: number,
): SeatSelection {
  const maxStart = SEATS_PER_ROW - count + 1;
  const clampedStart = Math.max(1, Math.min(maxStart, preferredStartSeat));

  // Search rows outward from preferredRowIndex
  for (let rowOffset = 0; rowOffset < ROWS.length; rowOffset++) {
    const rowCandidates =
      rowOffset === 0
        ? [preferredRowIndex]
        : [preferredRowIndex + rowOffset, preferredRowIndex - rowOffset];

    for (const r of rowCandidates) {
      if (r < 0 || r >= ROWS.length) continue;
      for (let seatOffset = 0; seatOffset <= SEATS_PER_ROW; seatOffset++) {
        const sRight = clampedStart + seatOffset;
        if (sRight <= maxStart && isBlockAvailable(r, sRight, count)) {
          return {
            rowIndex: r,
            seats: Array.from({ length: count }, (_, i) => sRight + i),
          };
        }
        const sLeft = clampedStart - seatOffset;
        if (sLeft >= 1 && isBlockAvailable(r, sLeft, count)) {
          return {
            rowIndex: r,
            seats: Array.from({ length: count }, (_, i) => sLeft + i),
          };
        }
      }
    }
  }

  // Fallback (should never happen for count <= 6 with current occupancy)
  return { rowIndex: 4, seats: [5, 6].slice(0, count) };
}

/**
 * Finds the best available contiguous block of `count` seats inside a specific seat tier.
 */
export function findBestBlockInTier(
  tierId: SeatTierId,
  preferredStartSeat: number,
  count: number,
): SeatSelection {
  const tier = SEAT_TIERS.find((t) => t.id === tierId) ?? SEAT_TIERS[1];
  const maxStart = SEATS_PER_ROW - count + 1;
  const clampedStart = Math.max(1, Math.min(maxStart, preferredStartSeat));

  for (const r of tier.rows) {
    for (let seatOffset = 0; seatOffset <= SEATS_PER_ROW; seatOffset++) {
      const sRight = clampedStart + seatOffset;
      if (sRight <= maxStart && isBlockAvailable(r, sRight, count)) {
        return {
          rowIndex: r,
          seats: Array.from({ length: count }, (_, i) => sRight + i),
        };
      }
      const sLeft = clampedStart - seatOffset;
      if (sLeft >= 1 && isBlockAvailable(r, sLeft, count)) {
        return {
          rowIndex: r,
          seats: Array.from({ length: count }, (_, i) => sLeft + i),
        };
      }
    }
  }

  return findBestAvailableBlock(tier.rows[0] ?? 4, preferredStartSeat, count);
}

export function formatSeatRange(seats: number[]): string {
  if (seats.length === 0) return '';
  if (seats.length === 1) return `${seats[0]}`;
  return `${seats[0]}–${seats[seats.length - 1]}`;
}

export function formatRowSeatReadout(rowIndex: number, seats: number[]): string {
  const row = ROWS[rowIndex] ?? 'E';
  const label = seats.length === 1 ? 'Seat' : 'Seats';
  return `Row ${row} · ${label} ${formatSeatRange(seats)}`;
}

export function formatTooltipPill(rowIndex: number, seats: number[]): string {
  const row = ROWS[rowIndex] ?? 'E';
  return `Row ${row} · ${formatSeatRange(seats)}`;
}

// ============================================================================
// 3D Auditorium Spatial Geometry Constants (Single Source of Truth)
// ============================================================================

export const AUDITORIUM_LAYOUT = {
  screenZ: -9.6,
  screenCenterY: 4.55,
  screenWidth: 14.4, // 16:9 aspect (14.4 / 8.1 = 1.7777...)
  screenHeight: 8.1,
  screenCurveRadius: 24,
  rowStartZ: -3.2,
  rowStepZ: 1.42,
  rowBaseY: 0.25,
  rowStepY: 0.42,
  seatPitchX: 0.88,
  aisleInnerOffset: 0.96, // seats 5 and 6 sit at -0.96 and +0.96 (1.92m apart)
  eyeHeightOffset: 1.18,
};

export function getRowFloorY(rowIndex: number): number {
  return AUDITORIUM_LAYOUT.rowBaseY + rowIndex * AUDITORIUM_LAYOUT.rowStepY;
}

export function getRowZ(rowIndex: number): number {
  return AUDITORIUM_LAYOUT.rowStartZ + rowIndex * AUDITORIUM_LAYOUT.rowStepZ;
}

export function getSeatX(seatNumber: number): number {
  if (seatNumber <= AISLE_AFTER_SEAT) {
    return -AUDITORIUM_LAYOUT.aisleInnerOffset - (AISLE_AFTER_SEAT - seatNumber) * AUDITORIUM_LAYOUT.seatPitchX;
  }
  return AUDITORIUM_LAYOUT.aisleInnerOffset + (seatNumber - (AISLE_AFTER_SEAT + 1)) * AUDITORIUM_LAYOUT.seatPitchX;
}

export function getSeatWorldPosition(rowIndex: number, seatNumber: number): [number, number, number] {
  return [getSeatX(seatNumber), getRowFloorY(rowIndex), getRowZ(rowIndex)];
}

export function getSelectionEyePosition(rowIndex: number, seats: number[]): [number, number, number] {
  const avgX =
    seats.length > 0
      ? seats.reduce((sum, s) => sum + getSeatX(s), 0) / seats.length
      : 0;
  const y = getRowFloorY(rowIndex) + AUDITORIUM_LAYOUT.eyeHeightOffset;
  const z = getRowZ(rowIndex) - 0.06;
  return [avgX, y, z];
}

// ============================================================================
// 2D Auditorium Occupancy Heatmap (Gaussian Kernel + Section Fill Density)
// ============================================================================

export type HeatTier = 0 | 1 | 2 | 3 | 4;

const SEAT_HEAT_CACHE: Record<string, HeatTier> = (() => {
  const takenCoords: Array<{ r: number; s: number }> = [];
  for (let r = 0; r < ROWS.length; r++) {
    for (let s = 1; s <= SEATS_PER_ROW; s++) {
      if (isSeatTaken(r, s)) {
        takenCoords.push({ r, s });
      }
    }
  }

  const rawScores: Array<{ key: string; score: number }> = [];
  let minScore = Infinity;
  let maxScore = -Infinity;

  for (let r = 0; r < ROWS.length; r++) {
    for (let s = 1; s <= SEATS_PER_ROW; s++) {
      if (isSeatTaken(r, s)) continue;

      // 1. Gaussian kernel density from nearby occupied seats
      let kernelSum = 0;
      for (const t of takenCoords) {
        const aisleGap =
          (s <= AISLE_AFTER_SEAT && t.s > AISLE_AFTER_SEAT) ||
          (s > AISLE_AFTER_SEAT && t.s <= AISLE_AFTER_SEAT)
            ? 0.9
            : 0;
        const dx = Math.abs(s - t.s) + aisleGap;
        const dy = Math.abs(r - t.r);
        const distSq = dx * dx + dy * dy * 1.25;
        kernelSum += Math.exp(-distSq / 2.4);
      }

      // 2. Local wing/section fill ratio (rows r-1..r+1, same side of aisle)
      const sideMin = s <= AISLE_AFTER_SEAT ? 1 : AISLE_AFTER_SEAT + 1;
      const sideMax = s <= AISLE_AFTER_SEAT ? AISLE_AFTER_SEAT : SEATS_PER_ROW;
      let sectionTaken = 0;
      let sectionTotal = 0;
      for (let rr = Math.max(0, r - 1); rr <= Math.min(ROWS.length - 1, r + 1); rr++) {
        for (let ss = sideMin; ss <= sideMax; ss++) {
          sectionTotal++;
          if (isSeatTaken(rr, ss)) sectionTaken++;
        }
      }
      const sectionRatio = sectionTotal > 0 ? sectionTaken / sectionTotal : 0;

      // 3. Subtle sweet-spot auditorium center weighting (rows D-F center)
      const centerDist = Math.abs(s - 5.5) / 4.5;
      const rowSweetSpot = Math.exp(-Math.pow((r - 4.2) / 2.6, 2));
      const demandBias = (1 - centerDist * 0.45) * rowSweetSpot * 0.45;

      const score = kernelSum * 0.72 + sectionRatio * 1.15 + demandBias;
      const key = seatKey(ROWS[r], s);
      rawScores.push({ key, score });
      if (score < minScore) minScore = score;
      if (score > maxScore) maxScore = score;
    }
  }

  const cache: Record<string, HeatTier> = {};
  const span = Math.max(0.0001, maxScore - minScore);

  for (const item of rawScores) {
    const norm = (item.score - minScore) / span;
    let tier: HeatTier = 0;
    if (norm >= 0.8) tier = 4;
    else if (norm >= 0.6) tier = 3;
    else if (norm >= 0.4) tier = 2;
    else if (norm >= 0.2) tier = 1;
    cache[item.key] = tier;
  }

  return cache;
})();

export function getSeatHeatTier(rowIndex: number, seatNumber: number): HeatTier {
  const row = ROWS[rowIndex];
  if (!row) return 0;
  return SEAT_HEAT_CACHE[seatKey(row, seatNumber)] ?? 0;
}

export function getSeatDemandLabel(tier: HeatTier): string {
  if (tier >= 3) return 'filling fast';
  if (tier >= 1) return 'moderate demand';
  return 'quiet section';
}


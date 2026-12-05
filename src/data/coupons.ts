export type CouponDiscountType = 'flat' | 'percent';

export interface PromoCoupon {
  code: string;
  label: string;
  subtitle: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrder?: number;
  requiresSnacks?: boolean;
}

export const PROMO_COUPONS: PromoCoupon[] = [
  {
    code: 'CINE50',
    label: '₹50 OFF',
    subtitle: 'Min. order ₹350',
    discountType: 'flat',
    discountValue: 50,
    minOrder: 350,
  },
  {
    code: 'SNACK75',
    label: '₹75 OFF',
    subtitle: 'Tickets + Snacks',
    discountType: 'flat',
    discountValue: 75,
    requiresSnacks: true,
  },
  {
    code: 'FIRST15',
    label: '15% OFF',
    subtitle: 'On total booking',
    discountType: 'percent',
    discountValue: 15,
  },
];

export function getCouponIneligibleReason(
  coupon: PromoCoupon,
  subtotal: number,
  hasSnacks: boolean,
): string | null {
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    return `Min. order ₹${coupon.minOrder}`;
  }
  if (coupon.requiresSnacks && !hasSnacks) {
    return 'Add snacks to unlock';
  }
  return null;
}

export function calculateCouponDiscount(
  coupon: PromoCoupon,
  subtotal: number,
  hasSnacks: boolean,
): number {
  if (getCouponIneligibleReason(coupon, subtotal, hasSnacks)) {
    return 0;
  }
  if (coupon.discountType === 'flat') {
    return Math.min(subtotal, coupon.discountValue);
  }
  return Math.min(subtotal, Math.round(subtotal * (coupon.discountValue / 100)));
}

export function generateBookingId(rowLabel: string, seats: number[]): string {
  const seed =
    rowLabel.charCodeAt(0) * 131 +
    seats.reduce((acc, s, idx) => acc + s * (idx + 17), 47);
  const num = 1000 + ((seed * 73) % 9000);
  return `VLR-${num}-IMAX`;
}

/**
 * Generates a deterministic 21x21 QR-like matrix with authentic 7x7 corner finder patterns,
 * timing lines, and data modules seeded from the booking string.
 */
export function generateQrMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const placeFinder = (startR: number, startC: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[startR + r][startC + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic PRNG seeded by seedText
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isReserved = (r: number, c: number) => {
    if (r < 8 && c < 8) return true;
    if (r < 8 && c >= size - 8) return true;
    if (r >= size - 8 && c < 8) return true;
    if (r === 6 || c === 6) return true;
    return false;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isReserved(r, c)) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 0) % 100) < 48;
    }
  }

  return grid;
}

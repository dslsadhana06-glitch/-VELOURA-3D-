import { useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface PixelWipeOverlayProps {
  active: boolean;
  onMidpointSwap: () => void;
  onComplete: () => void;
}

const COLS = 12;
const ROWS = 14;
const LIME_GOLD_SHADES = ['#D9F99D', '#BEF264', '#ECFCCB', '#D9F99D'];

export function PixelWipeOverlay({
  active,
  onMidpointSwap,
  onComplete,
}: PixelWipeOverlayProps) {
  const prefersReducedMotion = useReducedMotion();

  const blocks = useMemo(() => {
    const list: Array<{
      id: string;
      delay: number;
      color: string;
    }> = [];

    for (let r = 0; r < ROWS; r++) {
      // Bottom row (r = ROWS - 1) triggers first; top row (r = 0) triggers last
      const rowProgressFromBottom = (ROWS - 1 - r) / (ROWS - 1);
      for (let c = 0; c < COLS; c++) {
        // Deterministic organic stagger across columns
        const pseudoRand = ((r * 37 + c * 19) % 11) / 11;
        const delay = rowProgressFromBottom * 0.42 + pseudoRand * 0.14;
        const color = LIME_GOLD_SHADES[(r + c) % LIME_GOLD_SHADES.length];
        list.push({
          id: `${r}-${c}`,
          delay,
          color,
        });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    if (!active) return;

    if (prefersReducedMotion) {
      onMidpointSwap();
      onComplete();
      return;
    }

    const swapTimer = window.setTimeout(() => {
      onMidpointSwap();
    }, 520);

    const endTimer = window.setTimeout(() => {
      onComplete();
    }, 1150);

    return () => {
      window.clearTimeout(swapTimer);
      window.clearTimeout(endTimer);
    };
  }, [active, prefersReducedMotion, onMidpointSwap, onComplete]);

  if (!active || prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 grid grid-cols-12 grid-rows-[repeat(14,minmax(0,1fr))] overflow-hidden"
    >
      {blocks.map((block) => (
        <motion.div
          key={block.id}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: [0, 1.06, 1.06, 0],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: 0.58,
            delay: block.delay,
            times: [0, 0.3, 0.65, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{
            backgroundColor: block.color,
            boxShadow: '0 0 18px rgba(217, 249, 157, 0.45)',
            willChange: 'transform, opacity',
          }}
          className="h-full w-full"
        />
      ))}
    </div>
  );
}

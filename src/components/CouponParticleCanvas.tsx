import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface ParticleBurstRequest {
  sourceRect: DOMRect;
  targetRect: DOMRect;
  onArrive?: () => void;
}

export interface CouponParticleCanvasHandle {
  triggerBurst: (req: ParticleBurstRequest) => void;
}

interface Particle {
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  sparklePhase: number;
  swirlRadius: number;
  swirlTurns: number;
  alpha: number;
}

const PARTICLE_COLORS = [
  '#FDE68A', // bright warm gold
  '#FBBF24', // amber gold
  '#F59E0B', // deep gold
  '#60A5FA', // sky blue
  '#3B82F6', // electric blue
  '#93C5FD', // pale blue
  '#FFFFFF', // crisp sparkle
];

export const CouponParticleCanvas = forwardRef<CouponParticleCanvasHandle>(
  function CouponParticleCanvas(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number>(0);
    const startTimeRef = useRef<number>(0);
    const arrivalFiredRef = useRef<boolean>(false);
    const onArriveRef = useRef<(() => void) | undefined>(undefined);

    const stopLoop = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };

    useEffect(() => {
      const resize = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
      };
      resize();
      window.addEventListener('resize', resize);
      return () => {
        window.removeEventListener('resize', resize);
        stopLoop();
      };
    }, []);

    useImperativeHandle(ref, () => ({
      triggerBurst({ sourceRect, targetRect, onArrive }) {
        stopLoop();
        const canvas = canvasRef.current;
        if (!canvas) {
          onArrive?.();
          return;
        }

        const targetX = targetRect.left + targetRect.width * 0.5;
        const targetY = targetRect.top + targetRect.height * 0.5;

        const count = 280;
        const nextParticles: Particle[] = [];

        for (let i = 0; i < count; i++) {
          const sx = sourceRect.left + Math.random() * sourceRect.width;
          const sy = sourceRect.top + Math.random() * sourceRect.height;

          // Swirl control point pulls outward/upward briefly before arcing down to Total
          const spreadX = (Math.random() - 0.5) * 180;
          const liftY = -30 - Math.random() * 90;
          const ctrlX = (sx + targetX) * 0.5 + spreadX;
          const ctrlY = Math.min(sy, targetY) + liftY + Math.random() * 60;

          nextParticles.push({
            startX: sx,
            startY: sy,
            ctrlX,
            ctrlY,
            targetX: targetX + (Math.random() - 0.5) * 28,
            targetY: targetY + (Math.random() - 0.5) * 14,
            x: sx,
            y: sy,
            size: 1.5 + Math.random() * 2.8,
            color:
              PARTICLE_COLORS[
                Math.floor(Math.random() * PARTICLE_COLORS.length)
              ],
            delay: Math.random() * 0.16,
            duration: 0.62 + Math.random() * 0.34,
            sparklePhase: Math.random() * Math.PI * 2,
            swirlRadius: 8 + Math.random() * 22,
            swirlTurns: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.8),
            alpha: 1,
          });
        }

        particlesRef.current = nextParticles;
        startTimeRef.current = performance.now();
        arrivalFiredRef.current = false;
        onArriveRef.current = onArrive;

        const tick = (now: number) => {
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

          const elapsed = (now - startTimeRef.current) / 1000;
          let aliveCount = 0;

          // Trigger price roll once the main wave begins reaching the Total price
          if (!arrivalFiredRef.current && elapsed >= 0.42) {
            arrivalFiredRef.current = true;
            onArriveRef.current?.();
          }

          ctx.globalCompositeOperation = 'lighter';

          for (let i = 0; i < particlesRef.current.length; i++) {
            const p = particlesRef.current[i];
            const localTime = elapsed - p.delay;
            if (localTime < 0) {
              // Subtle pre-launch shimmer
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.startX, p.startY, p.size * 0.8, 0, Math.PI * 2);
              ctx.fill();
              aliveCount++;
              continue;
            }

            const progress = Math.min(1, localTime / p.duration);
            if (progress >= 1) continue;

            aliveCount++;

            // Ease in-out cubic for smooth swirl acceleration
            const t =
              progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;

            // Quadratic Bezier path from coupon rect -> swirl control -> Total price
            const inv = 1 - t;
            const baseX =
              inv * inv * p.startX + 2 * inv * t * p.ctrlX + t * t * p.targetX;
            const baseY =
              inv * inv * p.startY + 2 * inv * t * p.ctrlY + t * t * p.targetY;

            // Spiral vortex offset that peaks mid-flight and converges cleanly at target
            const swirlEnvelope = Math.sin(progress * Math.PI);
            const theta = p.sparklePhase + progress * Math.PI * 2 * p.swirlTurns;
            const px = baseX + Math.cos(theta) * p.swirlRadius * swirlEnvelope;
            const py = baseY + Math.sin(theta) * p.swirlRadius * swirlEnvelope;

            const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 22 + p.sparklePhase);
            const fadeOut = progress > 0.78 ? (1 - progress) / 0.22 : 1;
            const alpha = Math.max(0, Math.min(1, twinkle * fadeOut));

            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, p.size * (0.65 + 0.5 * swirlEnvelope), 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;

          if (aliveCount > 0) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            rafRef.current = 0;
          }
        };

        rafRef.current = requestAnimationFrame(tick);
      },
    }));

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50"
      />
    );
  },
);

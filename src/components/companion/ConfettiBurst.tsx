import React, { useMemo } from 'react';

interface ConfettiPiece {
  left: string;
  color: string;
  width: string;
  height: string;
  dx: string;
  dy: string;
  rot: string;
  delay: string;
  dur: string;
  round: boolean;
}

const PALETTE = ['#0F5132', '#1E8A57', '#E34234', '#E8B84B', '#F8F6F0', '#2FB073'];

interface ConfettiBurstProps {
  active: boolean;
  seed?: number;
  count?: number;
  contained?: boolean;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({
  active,
  seed = 1,
  count = 26,
  contained = false,
}) => {
  const pieces = useMemo<ConfettiPiece[]>(() => {
    const out: ConfettiPiece[] = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random spread for crisp repeatable bursts
      const r1 = Math.sin(seed * 31.7 + i * 12.9898) * 43758.5453;
      const f1 = r1 - Math.floor(r1);
      const r2 = Math.sin(seed * 17.3 + i * 78.233) * 24634.6345;
      const f2 = r2 - Math.floor(r2);
      const r3 = Math.sin(seed * 9.1 + i * 45.164) * 19341.2219;
      const f3 = r3 - Math.floor(r3);

      out.push({
        left: `${6 + f1 * 88}%`,
        color: PALETTE[i % PALETTE.length],
        width: f2 > 0.5 ? '8px' : '6px',
        height: f2 > 0.5 ? '13px' : '6px',
        dx: `${Math.round((f3 - 0.5) * 140)}px`,
        dy: `${Math.round(contained ? 160 + f2 * 150 : 280 + f2 * 220)}px`,
        rot: `${Math.round((f1 > 0.5 ? 1 : -1) * (360 + f3 * 420))}deg`,
        delay: `${Math.round(f2 * 280)}ms`,
        dur: `${(1.65 + f3 * 0.95).toFixed(2)}s`,
        round: f2 <= 0.32,
      });
    }
    return out;
  }, [count, contained, seed]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className={`confetti-layer pointer-events-none overflow-hidden ${
        contained ? 'absolute inset-0 z-20 rounded-[inherit]' : 'fixed inset-0 z-[70]'
      }`}
    >
      {pieces.map((p, idx) => (
        <span
          key={`${seed}-${idx}`}
          className={`confetti-piece absolute top-0 shadow-sm ${p.round ? 'rounded-full' : 'rounded-[2px]'}`}
          style={
            {
              left: p.left,
              width: p.width,
              height: p.height,
              backgroundColor: p.color,
              animationDelay: p.delay,
              '--cf-dx': p.dx,
              '--cf-dy': p.dy,
              '--cf-rot': p.rot,
              '--cf-dur': p.dur,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

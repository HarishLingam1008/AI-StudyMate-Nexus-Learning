import React from 'react';

/**
 * Subtle decorative 3D educational objects floating softly in the outer margins.
 * Hidden below `xl`, on coarse-pointer (low-end Android) devices, during print,
 * and under `prefers-reduced-motion: reduce`.
 */
export const FloatingEduObjects: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="floating-edu-layer pointer-events-none fixed inset-0 z-[1] hidden overflow-hidden xl:block"
    >
      {/* Floating Graduation Cap — top right margin */}
      <div
        className="edu-spin-gentle absolute right-[2.8%] top-[14%] opacity-[0.22] dark:opacity-[0.28]"
      >
        <svg width="56" height="44" viewBox="0 0 64 50" fill="none">
          <defs>
            <linearGradient id="capTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D7F52" />
              <stop offset="100%" stopColor="#0A3B24" />
            </linearGradient>
          </defs>
          <path d="M32 6L4 19L32 32L60 19L32 6Z" fill="url(#capTop)" />
          <path d="M16 25V36C16 40 23 44 32 44C41 44 48 40 48 36V25L32 32.5L16 25Z" fill="#0F5132" opacity="0.88" />
          <path d="M53 22V35" stroke="#E34234" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="53" cy="36.5" r="2.8" fill="#E34234" />
        </svg>
      </div>

      {/* Floating Open Book — bottom right margin */}
      <div
        className="edu-float-slow absolute bottom-[12%] right-[3.4%] opacity-[0.2] dark:opacity-[0.24]"
        style={{ '--edu-rot': '-8deg', '--edu-dur': '9.5s' } as React.CSSProperties}
      >
        <svg width="52" height="40" viewBox="0 0 58 44" fill="none">
          <path d="M29 10C22 6 12 6 4 9V35C12 32 22 32 29 36V10Z" fill="#F8F6F0" stroke="#0F5132" strokeWidth="2.4" />
          <path d="M29 10C36 6 46 6 54 9V35C46 32 36 32 29 36V10Z" fill="#E6F2EC" stroke="#0F5132" strokeWidth="2.4" />
          <path d="M11 16H22M11 22H21M36 16H47M36 22H46" stroke="#0F5132" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        </svg>
      </div>

      {/* Floating 3D Lightbulb — upper right-center margin */}
      <div
        className="edu-float-slow edu-bulb-glow absolute right-[5.5%] top-[48%] opacity-[0.24] dark:opacity-[0.3]"
        style={{ '--edu-rot': '10deg', '--edu-dur': '7.2s' } as React.CSSProperties}
      >
        <svg width="34" height="44" viewBox="0 0 38 48" fill="none">
          <defs>
            <radialGradient id="bulbCore" cx="45%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#FFF5D6" />
              <stop offset="100%" stopColor="#E8B84B" />
            </radialGradient>
          </defs>
          <path d="M19 4C11.2 4 5 10.2 5 18C5 23.4 8 28 12.5 30.2V35C12.5 36.1 13.4 37 14.5 37H23.5C24.6 37 25.5 36.1 25.5 35V30.2C30 28 33 23.4 33 18C33 10.2 26.8 4 19 4Z" fill="url(#bulbCore)" />
          <rect x="13.5" y="38.5" width="11" height="3.2" rx="1.6" fill="#0F5132" />
          <rect x="15" y="42.8" width="8" height="2.6" rx="1.3" fill="#0F5132" opacity="0.7" />
        </svg>
      </div>

      {/* Floating Tilted Study Card — bottom left edge of main viewport */}
      <div
        className="edu-float-slow absolute bottom-[18%] left-[19%] opacity-[0.14] dark:opacity-[0.18]"
        style={{ '--edu-rot': '-11deg', '--edu-dur': '11s' } as React.CSSProperties}
      >
        <div className="h-12 w-16 rounded-xl border border-[#0F5132]/30 bg-[#FCFBF7] p-2 shadow-lg dark:border-[#6EE7B7]/30 dark:bg-[#13221B]">
          <div className="h-1.5 w-8 rounded-full bg-[#0F5132]/45" />
          <div className="mt-1.5 h-1.5 w-11 rounded-full bg-[#0F5132]/20" />
          <div className="mt-1.5 h-1.5 w-6 rounded-full bg-[#E34234]/45" />
        </div>
      </div>

      {/* Subtle Mathematical Symbols */}
      <span
        className="edu-float-slow absolute right-[9%] top-[28%] select-none font-display text-2xl font-bold text-[#0F5132]/[0.14] dark:text-[#6EE7B7]/[0.18]"
        style={{ '--edu-rot': '-6deg', '--edu-dur': '10s' } as React.CSSProperties}
      >
        π
      </span>
      <span
        className="edu-float-slow absolute bottom-[34%] right-[2.2%] select-none font-display text-xl font-bold text-[#E34234]/[0.15] dark:text-[#FF8579]/[0.18]"
        style={{ '--edu-rot': '8deg', '--edu-dur': '8.8s' } as React.CSSProperties}
      >
        ∑
      </span>
      <span
        className="edu-float-slow absolute left-[20%] top-[18%] select-none font-display text-lg font-bold text-[#0F5132]/[0.12] dark:text-[#6EE7B7]/[0.16]"
        style={{ '--edu-rot': '5deg', '--edu-dur': '12s' } as React.CSSProperties}
      >
        √x
      </span>
    </div>
  );
};

import React from 'react';

const MOTES: ReadonlyArray<{
  left: string;
  top: string;
  size: string;
  tone: string;
  delay: string;
  dur: string;
}> = [
  { left: '12%', top: '22%', size: '6px', tone: 'bg-[#0F5132]/16 dark:bg-[#2FB073]/22', delay: '0s', dur: '14s' },
  { left: '84%', top: '18%', size: '5px', tone: 'bg-[#E34234]/15 dark:bg-[#E85042]/20', delay: '-4s', dur: '17s' },
  { left: '72%', top: '64%', size: '7px', tone: 'bg-[#0F5132]/12 dark:bg-[#2FB073]/18', delay: '-8s', dur: '19s' },
  { left: '24%', top: '76%', size: '5px', tone: 'bg-[#E34234]/12 dark:bg-[#E85042]/16', delay: '-2s', dur: '16s' },
  { left: '50%', top: '38%', size: '4px', tone: 'bg-[#198754]/14 dark:bg-[#6EE7B7]/18', delay: '-6s', dur: '21s' },
];

export const AmbientBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="ambient-motion-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Slow ambient gradient glow shapes */}
      <div className="ambient-orb-green absolute -left-24 -top-24 h-96 w-96 rounded-full" />
      <div className="ambient-orb-vermilion absolute -right-28 top-1/4 h-80 w-80 rounded-full" />
      <div className="ambient-orb-soft absolute -bottom-24 left-1/3 h-80 w-80 rounded-full" />

      {/* Minimal decorative floating light particles */}
      {MOTES.map((m, idx) => (
        <span
          key={idx}
          className={`ambient-mote absolute hidden rounded-full sm:block ${m.tone}`}
          style={{
            left: m.left,
            top: m.top,
            width: m.size,
            height: m.size,
            animationDelay: m.delay,
            animationDuration: m.dur,
          }}
        />
      ))}
    </div>
  );
};

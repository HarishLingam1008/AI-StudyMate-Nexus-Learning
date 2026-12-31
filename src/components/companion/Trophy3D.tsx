import { Trophy } from 'lucide-react';
import React, { useState } from 'react';
import { LazyCinematicStage } from '../three/LazyCinematicStage';
import { TROPHY_3D_ASSET } from './StudyCompanion';

interface Trophy3DProps {
  size?: 'md' | 'lg';
  className?: string;
}

export const Trophy3D: React.FC<Trophy3DProps> = ({ size = 'lg', className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const dim = size === 'lg' ? 'h-28 w-28 rounded-3xl' : 'h-20 w-20 rounded-2xl';

  const fallback = (
    <div className="trophy-reveal-3d relative h-full w-full overflow-hidden rounded-[inherit] bg-[#F5F2EB] ring-1 ring-[#0F5132]/18 shadow-xl dark:ring-[#78C8A0]/30">
      {imgError ? (
        <div className="icon-3d-vermilion flex h-full w-full items-center justify-center">
          <Trophy className="h-9 w-9" />
        </div>
      ) : (
        <img
          src={TROPHY_3D_ASSET}
          alt="Achievement Trophy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover select-none"
        />
      )}
    </div>
  );

  return (
    <div className={`relative mx-auto ${dim} ${className}`}>
      <div
        aria-hidden="true"
        className="edu-bulb-glow pointer-events-none absolute -inset-2 rounded-[inherit] bg-gradient-to-tr from-[#0F5132]/30 via-amber-300/25 to-[#E34234]/25 blur-lg"
      />
      <div className="relative h-full w-full overflow-hidden rounded-[inherit] bg-[radial-gradient(circle_at_50%_30%,#1C5C3E_0%,#0B3321_68%,#061E13_100%)] ring-1 ring-[#C99838]/35 shadow-xl">
        <LazyCinematicStage
          scene="progress"
          accent="brass"
          interactive={size === 'lg'}
          className="h-full w-full"
          fallback={fallback}
        />
      </div>
    </div>
  );
};

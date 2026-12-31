import { Award, X } from 'lucide-react';
import React from 'react';
import { useApp } from '../context/AppContext';
import { BADGES } from '../data/gamification';
import { ConfettiBurst } from './companion/ConfettiBurst';
import { StudyCompanionAvatar } from './companion/StudyCompanion';
import { Trophy3D } from './companion/Trophy3D';
import { AnimatedNumber } from './motion/AnimatedNumber';

export const LevelUpModal: React.FC = () => {
  const { levelUpEvent, clearLevelUpEvent } = useApp();
  if (!levelUpEvent) return null;

  const unlockedBadgeDefs = BADGES.filter((b) => levelUpEvent.newBadges.includes(b.id));

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#051810]/72 p-4"
      role="dialog"
      aria-modal="true"
    >
      <ConfettiBurst active seed={levelUpEvent.newLevel + levelUpEvent.xpEarned} count={42} />
      <div className="modal-3d milestone-glow-frame relative w-full max-w-md rounded-3xl p-7 text-center animate-scale-pop">
        <button
          onClick={clearLevelUpEvent}
          className="btn-3d-secondary absolute right-4 top-4 rounded-xl p-1.5"
          aria-label="Close celebration"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="mb-3 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#C99838] dark:text-[#F5C563]">
          <span aria-hidden="true" className="h-px w-5 bg-current" />
          Milestone Unlocked
          <span aria-hidden="true" className="h-px w-5 bg-current" />
        </p>

        <div className="mb-4 flex items-end justify-center gap-4">
          <Trophy3D size="lg" className="mx-0" />
          <StudyCompanionAvatar mood="celebrate" size="md" use3D={true} alt="Companion celebrating your level up" />
        </div>

        <p className="animate-score-burst font-mono text-sm font-extrabold uppercase tracking-wider text-[#E34234] dark:text-[#FF8579]">
          +<AnimatedNumber value={levelUpEvent.xpEarned} /> XP Earned
        </p>
        <h2 className="mt-1 font-display text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-[#11241B] dark:text-[#F2EFE7]">
          Level {levelUpEvent.newLevel}: {levelUpEvent.title}
        </h2>
        <p className="mt-2 text-sm text-[#4A6156] dark:text-[#A9C2B5]">
          Consistent effort pays off. Keep exploring new topics to reach the next milestone.
        </p>

        {unlockedBadgeDefs.length > 0 && (
          <div className="mt-5 space-y-2.5 border-t border-[#0F5132]/12 pt-4 text-left dark:border-[#78C8A0]/18">
            <p className="text-xs font-bold uppercase tracking-wider text-[#566E63] dark:text-[#93ABA0]">
              Achievements Unlocked
            </p>
            {unlockedBadgeDefs.map((badge) => (
              <div
                key={badge.id}
                className="surface-3d-subtle badge-unlocked-glow animate-stagger flex items-center gap-3 rounded-2xl p-3"
              >
                <div className="icon-3d-vermilion flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Award className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">
                    {badge.title}
                  </p>
                  <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={clearLevelUpEvent}
          className="btn-3d-primary mt-6 w-full rounded-xl py-3 text-sm font-bold tracking-wide"
        >
          Continue Learning
        </button>
      </div>
    </div>
  );
};

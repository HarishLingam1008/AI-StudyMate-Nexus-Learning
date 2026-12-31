import { Award, Lock, User } from 'lucide-react';
import React from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import { BADGES, LEVELS, getLevelInfo } from '../../data/gamification';
import { EmptyStateIllustration } from '../companion/EmptyStateIllustration';

export const ProfileView: React.FC = () => {
  const { user, profile, allSubjects, quizAttempts, openAuthModal } = useApp();

  if (!user || !profile) {
    return (
      <div className="surface-3d-static rounded-2xl px-6 py-16 text-center ">
        <User className="mx-auto h-10 w-10 text-[#9AB0A5] dark:text-[#465E52]" />
        <h1 className="mt-3 font-display text-2xl font-bold text-[#11241B] dark:text-[#F2EFE7]">
          Sign in to view your profile
        </h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#566E63] dark:text-[#71887D]">
          Track your level ladder, earned achievements, saved subjects, and full quiz history across devices.
        </p>
        <button
          onClick={() => openAuthModal()}
          className="mt-5 rounded-xl btn-3d-primary px-5 py-2.5 text-sm font-semibold  "
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const levelInfo = getLevelInfo(profile.totalXp);

  return (
    <div className="space-y-6">
      {/* Header card */}
      <PageBanner
        eyebrow={`Level ${levelInfo.level} · ${levelInfo.title}`}
        title={profile.displayName}
        subtitle={`${profile.email} · ${profile.totalXp.toLocaleString()} XP · ${profile.badges.length} Badges`}
        image="dashboard"
        accent="forest"
        stageScene="progress"
        stageAccent="brass"
        actions={
          <div className="rounded-2xl border border-white/20 bg-white/12 px-4 py-2.5 text-left backdrop-blur-md sm:text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#E9F1EC]/80">
              Selected Focus Subjects
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#FCFBF7]">
              {profile.selectedSubjects.length
                ? profile.selectedSubjects
                    .map((id) => allSubjects.find((s) => s.id === id)?.name || id)
                    .slice(0, 4)
                    .join(' · ')
                : 'None selected yet'}
            </p>
          </div>
        }
      >
        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-[#0F5132] font-display text-xl font-bold text-white shadow-lg">
            {profile.displayName.charAt(0).toUpperCase()}
          </div>
          <p className="text-xs font-medium text-[#C6F6DC]">
            Learner profile &amp; achievement record synced across devices
          </p>
        </div>
      </PageBanner>

      {/* Achievements Grid */}
      <section className="surface-3d-static rounded-2xl p-6 ">
        <h2 className="font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
          Achievements &amp; Badges ({profile.badges.length}/{BADGES.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((badge) => {
            const unlocked = profile.badges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3 rounded-xl border p-4 transition-transform duration-200 hover:-translate-y-0.5 ${
                  unlocked
                    ? 'badge-unlocked-glow border-[#0F5132]/20 bg-[#E6F2EC]/65 dark:border-[#2FB073]/28 dark:bg-[#198754]/14'
                    : 'border-[#0F5132]/10 bg-[#F3EFE6]/50 opacity-65 dark:border-[#78C8A0]/14 dark:bg-[#182B22]/30'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    unlocked
                      ? 'bg-[#0F5132] text-white'
                      : 'bg-[#E2DCCE] text-[#566E63] dark:bg-[#223B2F] dark:text-[#71887D]'
                  }`}
                >
                  {unlocked ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{badge.title}</p>
                  <p className="mt-0.5 text-xs text-[#566E63] dark:text-[#71887D]">
                    {badge.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Level Ladder */}
      <section className="surface-3d-static rounded-2xl p-6 ">
        <h2 className="font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
          Level Progression
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {LEVELS.map((l) => {
            const reached = profile.totalXp >= l.minXp;
            return (
              <div
                key={l.level}
                className={`rounded-xl border p-3 text-center ${
                  reached
                    ? 'border-[#0F5132]/40 bg-[#E6F2EC]/65 dark:border-[#146C43]/40 dark:bg-[#198754]/14'
                    : 'border-[#0F5132]/10 bg-[#F3EFE6]/40 dark:border-[#78C8A0]/14 dark:bg-[#182B22]/20'
                }`}
              >
                <p className="font-mono text-xs font-bold tabular-nums text-[#566E63] dark:text-[#71887D]">
                  Lv. {l.level}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#11241B] dark:text-[#F2EFE7]">
                  {l.title}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#566E63] dark:text-[#71887D]">
                  {l.minXp.toLocaleString()} XP
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiz History */}
      <section className="overflow-hidden surface-3d-static rounded-2xl ">
        <div className="border-b border-[#0F5132]/10 px-6 py-4 dark:border-[#78C8A0]/14">
          <h2 className="font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
            Quiz History
          </h2>
        </div>
        {quizAttempts.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <EmptyStateIllustration variant="quizzes" compact />
            <p className="mt-2 text-sm text-[#566E63] dark:text-[#71887D]">
              No completed quizzes yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[#F3EFE6] text-xs font-semibold text-[#566E63] dark:bg-[#1A2E25]/55 dark:text-[#71887D]">
                <tr>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3">Difficulty</th>
                  <th className="px-6 py-3 text-right">Score</th>
                  <th className="px-6 py-3 text-right">Accuracy</th>
                  <th className="px-6 py-3 text-right">XP</th>
                  <th className="px-6 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
                {quizAttempts.slice(0, 20).map((q) => (
                  <tr key={q.id}>
                    <td className="px-6 py-3 font-medium text-[#11241B] dark:text-[#F2EFE7]">
                      {q.subject}
                    </td>
                    <td className="px-6 py-3 text-xs text-[#465E52] dark:text-[#71887D]">
                      {q.difficulty}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs tabular-nums">
                      {q.correctCount}/{q.totalQuestions}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs tabular-nums">
                      {q.accuracy}%
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#146C43] dark:text-emerald-400">
                      +{q.xpEarned}
                    </td>
                    <td className="px-6 py-3 text-right text-xs text-[#566E63] tabular-nums">
                      {q.createdAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

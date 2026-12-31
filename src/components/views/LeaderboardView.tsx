import { Trophy } from 'lucide-react';
import { PageBanner } from '../layout/PageBanner';
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { loadLeaderboard } from '../../lib/firestoreStore';
import type { LeaderboardEntry } from '../../types/app';

type SortKey = 'totalXp' | 'weeklyXp' | 'accuracy' | 'streakDays';

export const LeaderboardView: React.FC = () => {
  const { user, profile, updatePreferences, openAuthModal } = useApp();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('totalXp');

  useEffect(() => {
    if (!user) {
      setEntries([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    loadLeaderboard()
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => {
        if (active) setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, profile?.leaderboardVisible, profile?.totalXp]);

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [entries, sortBy]);

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Global Learning Standings"
        title="Leaderboard"
        subtitle="Opt-in rankings showing display names only. Email addresses and private records are never exposed."
        image="community"
        accent="amber"
        icon={Trophy}
        stageScene="progress"
        actions={
          user && profile ? (
            <label className="btn-banner-glass flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap">
              <input
                type="checkbox"
                checked={profile.leaderboardVisible}
                onChange={(e) => void updatePreferences({ leaderboardVisible: e.target.checked })}
                className="h-4 w-4 accent-[#E8B84B]"
              />
              Show my rank publicly
            </label>
          ) : (
            <button
              onClick={() => openAuthModal('Sign in to join the opt-in learner leaderboard.')}
              className="btn-banner-light rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              Sign in to Compete
            </button>
          )
        }
      />

      {/* Sort segmented control */}
      <div className="surface-inset inline-flex flex-wrap items-center gap-1 rounded-xl p-1">
        {[
          { id: 'totalXp' as const, label: 'Total XP' },
          { id: 'weeklyXp' as const, label: 'Weekly XP' },
          { id: 'accuracy' as const, label: 'Accuracy' },
          { id: 'streakDays' as const, label: 'Streak' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSortBy(t.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              sortBy === t.id
                ? 'btn-3d-primary'
                : 'text-[#465E52] hover:text-[#0F5132] dark:text-[#93ABA0] dark:hover:text-[#F2EFE7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden surface-3d-static rounded-2xl ">
        {loading ? (
          <div className="py-16 text-center text-sm text-[#566E63]">Loading rankings…</div>
        ) : sorted.length === 0 ? (
          <div className="py-16 text-center">
            <Trophy className="mx-auto h-10 w-10 text-[#9AB0A5] dark:text-[#465E52]" />
            <p className="mt-3 text-sm font-medium text-[#2D4439] dark:text-[#DCE6E0]">
              No visible rankings yet
            </p>
            <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
              Complete a quiz while opted in to appear on the leaderboard.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-[#0F5132]/14 bg-[#F3EFE6] text-xs font-semibold text-[#566E63] dark:border-[#78C8A0]/14 dark:bg-[#1A2E25]/55 dark:text-[#71887D]">
                <tr>
                  <th className="px-5 py-3">Rank</th>
                  <th className="px-5 py-3">Learner</th>
                  <th className="px-5 py-3">Level</th>
                  <th className="px-5 py-3 text-right">Total XP</th>
                  <th className="px-5 py-3 text-right">Weekly XP</th>
                  <th className="px-5 py-3 text-right">Accuracy</th>
                  <th className="px-5 py-3 text-right">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
                {sorted.map((row, i) => {
                  const isMe = user?.uid === row.uid;
                  return (
                    <tr
                      key={row.uid}
                      className={
                        isMe
                          ? 'bg-[#E6F2EC]/80 dark:bg-[#198754]/20'
                          : 'hover:bg-[#F3EFE6]/90 dark:hover:bg-[#1E362B]/40'
                      }
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-bold tabular-nums">
                        <span
                          className={
                            i === 0
                              ? 'text-[#B4831D] dark:text-[#F5C563]'
                              : i === 1
                                ? 'text-[#5C6B64] dark:text-[#CBD5CE]'
                                : i === 2
                                  ? 'text-[#9A5B30] dark:text-[#E2A579]'
                                  : 'text-[#2D4439] dark:text-[#9AB0A5]'
                          }
                        >
                          #{i + 1}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#11241B] dark:text-[#F2EFE7]">
                        {row.displayName} {isMe ? '(You)' : ''}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#465E52] tabular-nums dark:text-[#71887D]">
                        Lv. {row.level}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#11241B] dark:text-[#F2EFE7]">
                        {row.totalXp.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-[#465E52] dark:text-[#9AB0A5]">
                        {row.weeklyXp.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-[#465E52] dark:text-[#9AB0A5]">
                        {row.accuracy}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-[#465E52] dark:text-[#9AB0A5]">
                        {row.streakDays}d
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

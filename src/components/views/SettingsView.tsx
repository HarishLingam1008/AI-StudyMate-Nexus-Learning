import { Download, LogOut, Moon, Settings, Smartphone, Sun, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { SupportedLanguage, ThemePreference } from '../../types/app';

export const SettingsView: React.FC = () => {
  const {
    user,
    profile,
    theme,
    setTheme,
    preferredLanguage,
    setPreferredLanguage,
    updatePreferences,
    logOut,
    deleteAccount,
  } = useApp();

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [goalMinutes, setGoalMinutes] = useState(profile?.dailyGoalMinutes || 60);
  const [goalXp, setGoalXp] = useState(profile?.dailyGoalXp || 100);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSaveName = async () => {
    if (!displayName.trim()) return;
    await updatePreferences({ displayName: displayName.trim() });
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteAccount();
      setConfirmDelete(false);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'For security, please sign out and sign back in before deleting your account.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBanner
        eyebrow="Workspace & Account"
        title="Settings"
        subtitle="Customize language, appearance, PWA installation, privacy, and account settings."
        image="planner"
        accent="forest"
        icon={Settings}
        stageScene="analytics"
        compact
      />

      {/* Appearance & Language */}
      <section className="space-y-5 surface-3d-static rounded-2xl p-6 ">
        <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
          Preferences
        </h2>

        <div>
          <label className="mb-2 block text-xs font-semibold text-[#465E52] dark:text-[#71887D]">
            Theme
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {([
              { id: 'light' as ThemePreference, label: 'Light', icon: Sun },
              { id: 'dark' as ThemePreference, label: 'Dark', icon: Moon },
              { id: 'system' as ThemePreference, label: 'System', icon: Smartphone },
            ]).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                    theme === t.id
                      ? 'border-[#0F5132] bg-[#E6F2EC] text-[#0A3B24] dark:bg-[#198754]/20 dark:text-[#86EFAC]'
                      : 'border-[#0F5132]/14 text-[#2D4439] hover:bg-[#F3EFE6] dark:border-[#78C8A0]/18 dark:text-[#9AB0A5] dark:hover:bg-[#1E362B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#465E52] dark:text-[#71887D]">
            Default Summary &amp; Flashcard Language
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
            className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2.5 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
          >
            <option value="English">English</option>
            <option value="Tamil">Tamil (தமிழ்)</option>
            <option value="Simple English">Simple English</option>
          </select>
        </div>

        {user && profile && (
          <>
            <label className="flex cursor-pointer items-center justify-between border-t border-[#0F5132]/10 pt-4 text-sm dark:border-[#78C8A0]/14">
              <span className="text-[#2D4439] dark:text-[#9AB0A5]">Study reminders &amp; streak alerts</span>
              <input
                type="checkbox"
                checked={profile.notificationsEnabled}
                onChange={(e) => void updatePreferences({ notificationsEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#0F5132]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-sm">
              <span className="text-[#2D4439] dark:text-[#9AB0A5]">Show my display name on Leaderboard</span>
              <input
                type="checkbox"
                checked={profile.leaderboardVisible}
                onChange={(e) => void updatePreferences({ leaderboardVisible: e.target.checked })}
                className="h-4 w-4 accent-[#0F5132]"
              />
            </label>

            <div className="space-y-3 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/14">
              <p className="text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
                Daily Learning Goals
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs text-[#465E52] dark:text-[#71887D]">
                  Daily study minutes
                  <input
                    type="number"
                    min={10}
                    max={720}
                    value={goalMinutes}
                    onChange={(e) => setGoalMinutes(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
                  />
                </label>
                <label className="block text-xs text-[#465E52] dark:text-[#71887D]">
                  Daily XP target
                  <input
                    type="number"
                    min={20}
                    max={2000}
                    value={goalXp}
                    onChange={(e) => setGoalXp(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
                  />
                </label>
              </div>
              <button
                onClick={() => void updatePreferences({ dailyGoalMinutes: goalMinutes, dailyGoalXp: goalXp })}
                className="rounded-xl btn-3d-primary px-4 py-2 text-xs font-semibold  "
              >
                Save Daily Goals
              </button>
            </div>
          </>
        )}
      </section>

      {/* PWA Install Card */}
      <section className="surface-3d-static rounded-2xl p-6 ">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Install AI StudyMate App
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#566E63] dark:text-[#71887D]">
              {isInstalled
                ? 'You are running AI StudyMate in installed standalone mode.'
                : isInstallable
                  ? 'Install this web app on your phone, tablet, or desktop for offline access.'
                  : isIOS
                    ? 'On iPhone/iPad Safari, tap Share → Add to Home Screen.'
                    : 'Open this site in Chrome, Edge, or Safari on HTTPS to install it as an app.'}
            </p>
          </div>
          {isInstallable && !isInstalled && (
            <button
              onClick={() => void install()}
              className="inline-flex items-center justify-center gap-2 rounded-xl btn-3d-primary px-4 py-2.5 text-xs font-semibold   whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Install Now
            </button>
          )}
        </div>
      </section>

      {/* Account Controls */}
      {user && profile && (
        <section className="space-y-4 surface-3d-static rounded-2xl p-6 ">
          <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            Account
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name"
              className="flex-1 rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2.5 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
            />
            <button
              onClick={() => void handleSaveName()}
              className="rounded-xl btn-3d-primary px-4 py-2.5 text-xs font-semibold   whitespace-nowrap"
            >
              Save Name
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/14">
            <button
              onClick={() => void logOut()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#0F5132]/14 px-4 py-2 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] dark:border-[#78C8A0]/18 dark:text-[#DCE6E0] dark:hover:bg-[#1E362B]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E34234]/28 px-4 py-2 text-xs font-semibold text-[#B52B20] hover:bg-[#FDECEA] dark:border-[#E34234]/35 dark:text-[#FF8579] dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </button>
          </div>

          {confirmDelete && (
            <div className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] p-4 dark:border-[#E34234]/35 dark:bg-[#E34234]/16">
              <p className="text-xs font-semibold text-red-800 dark:text-red-200">
                Are you sure you want to permanently delete your profile and leaderboard entry?
              </p>
              {deleteError && <p className="mt-1.5 text-xs text-[#B52B20]">{deleteError}</p>}
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => void handleDelete()}
                  className="rounded-lg bg-[#E34234] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Yes, Delete Account
                </button>
                <button
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteError(null);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#465E52] hover:bg-white/60 dark:text-[#9AB0A5]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {!user.emailVerified && user.email && (
            <p className="text-xs text-[#566E63] dark:text-[#71887D]">
              Tip: For extra account security, remember to verify your email address ({user.email}).
            </p>
          )}
        </section>
      )}
    </div>
  );
};

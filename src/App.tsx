import {
  Activity,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Compass,
  FileSearch,
  FileText,
  GitFork,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Menu,
  Mic,
  Moon,
  Settings,
  Sun,
  Trophy,
  User,
  Users,
  WifiOff,
  X,
  Youtube,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LevelUpModal } from './components/LevelUpModal';
import { LazyImmersiveEnvironment } from './components/three/LazyImmersiveEnvironment';
import type { EnvThemeKey } from './components/three/environmentModels';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { AnalyticsView } from './components/views/AnalyticsView';
import { AnswerEvaluatorView } from './components/views/AnswerEvaluatorView';
import { AudioNotesView } from './components/views/AudioNotesView';
import { DailyChallengeView } from './components/views/DailyChallengeView';
import { DashboardView } from './components/views/DashboardView';
import { FlashcardsView } from './components/views/FlashcardsView';
import { ImageLearnView } from './components/views/ImageLearnView';
import { LeaderboardView } from './components/views/LeaderboardView';
import { LibraryView } from './components/views/LibraryView';
import { MindMapView } from './components/views/MindMapView';
import { ProfileView } from './components/views/ProfileView';
import { PyqAnalyzerView } from './components/views/PyqAnalyzerView';
import { QuizView } from './components/views/QuizView';
import { RemindersView } from './components/views/RemindersView';
import { SettingsView } from './components/views/SettingsView';
import { SocialView } from './components/views/SocialView';
import { StudyPlannerView } from './components/views/StudyPlannerView';
import { SubjectsView } from './components/views/SubjectsView';
import { TutorView } from './components/views/TutorView';
import { YouTubeAssistantView } from './components/views/YouTubeAssistantView';
import { AppProvider, useApp } from './context/AppContext';
import { getLevelInfo } from './data/gamification';
import { navLabel } from './data/i18n';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type { NavSection } from './types/app';

interface NavItemDef {
  id: NavSection;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: 'Core',
    items: [
      { id: 'overview', icon: LayoutDashboard },
      { id: 'tutor', icon: GraduationCap },
      { id: 'planner', icon: CalendarDays },
      { id: 'reminders', icon: Bell },
      { id: 'library', icon: FileText },
    ],
  },
  {
    title: 'AI Studio',
    items: [
      { id: 'pyq', icon: FileSearch },
      { id: 'evaluator', icon: CheckSquare },
      { id: 'youtube', icon: Youtube },
      { id: 'image', icon: ImageIcon },
      { id: 'mindmap', icon: GitFork },
      { id: 'audio', icon: Mic },
    ],
  },
  {
    title: 'Practice & Insights',
    items: [
      { id: 'subjects', icon: Compass },
      { id: 'quizzes', icon: BookOpen },
      { id: 'flashcards', icon: Layers },
      { id: 'analytics', icon: Activity },
      { id: 'daily', icon: CalendarCheck },
    ],
  },
  {
    title: 'Community',
    items: [
      { id: 'social', icon: Users },
      { id: 'leaderboard', icon: Trophy },
      { id: 'profile', icon: User },
      { id: 'settings', icon: Settings },
    ],
  },
];

const MOBILE_TABS: Array<{ id: NavSection; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'tutor', shortLabel: 'Tutor', icon: GraduationCap },
  { id: 'planner', shortLabel: 'Plan', icon: CalendarDays },
  { id: 'library', shortLabel: 'PDFs', icon: FileText },
  { id: 'quizzes', shortLabel: 'Quiz', icon: BookOpen },
];

const StudyMateShell: React.FC = () => {
  const {
    user,
    profile,
    activeNav,
    setActiveNav,
    openAuthModal,
    theme,
    setTheme,
    preferredLanguage,
    setPreferredLanguage,
    toast,
    authModalOpen,
  } = useApp();

  const isOnline = useOnlineStatus();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [envOverride, setEnvOverride] = useState<EnvThemeKey | undefined>(undefined);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 620);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onOverride = (e: Event) => {
      const detail = (e as CustomEvent<EnvThemeKey | null>).detail;
      setEnvOverride(detail ?? undefined);
    };
    window.addEventListener('studymate:env-override', onOverride);
    return () => window.removeEventListener('studymate:env-override', onOverride);
  }, []);

  const levelInfo = getLevelInfo(profile?.totalXp || 0);
  const isDarkActive =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const navigate = (id: NavSection) => {
    setActiveNav(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-[#5E766B] dark:text-[#7E9E8F]">
            {group.title}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 ${
                    isMobile ? 'py-2.5' : 'py-2'
                  } text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'nav-item-3d-active font-semibold'
                      : 'text-[#395246] hover:bg-[#0F5132]/[0.07] hover:text-[#0F5132] hover:translate-x-0.5 dark:text-[#B9CFC3] dark:hover:bg-[#1E3A2D]/70 dark:hover:text-[#F2EFE7]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#566E63] dark:text-[#7EA190]'}`} />
                  <span className="truncate">{navLabel(item.id, preferredLanguage)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#11241B] dark:text-[#F2EFE7]">
      <LazyImmersiveEnvironment
        activeNav={activeNav}
        isDark={isDarkActive}
        overrideTheme={authModalOpen ? 'auth' : envOverride}
      />
      <div
        aria-hidden="true"
        className="page-backdrop-aura no-print"
        data-page={activeNav}
      />
      {/* Crisp brief futuristic AI cinematic opening splash */}
      {showSplash && (
        <div
          aria-hidden="true"
          className="animate-splash-exit pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_42%,#16643f_0%,#0c3c26_52%,#051910_100%)] text-[#F8F6F0]"
        >
          <div className="relative flex h-32 w-32 items-center justify-center">
            <div className="splash-orbital-outer absolute inset-0 rounded-full border-2 border-[#6EE7B7]/35 border-t-[#6EE7B7]" />
            <div className="splash-orbital-inner absolute inset-2.5 rounded-full border border-[#F5C563]/35 border-b-[#E34234]" />
            <div className="relative rounded-3xl bg-white/12 p-3 shadow-2xl ring-1 ring-white/25">
              <img src="/icon.svg" alt="" className="h-16 w-16 rounded-2xl shadow-xl" />
            </div>
          </div>
          <p className="mt-5 font-display text-2xl font-extrabold tracking-[-0.025em]">
            AI StudyMate
          </p>
          <p className="mt-1 text-xs font-medium tracking-[0.22em] text-[#C6F6DC]/85 uppercase">
            Next-Gen 3D Learning
          </p>
          <span className="mt-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#E34234] via-[#F5C563] to-[#2FB073]" />
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="no-print surface-3d-glass fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-[#0F5132]/10 px-5 dark:border-[#78C8A0]/12">
          <div className="icon-3d-green flex h-9 w-9 items-center justify-center rounded-xl p-1 shadow-md">
            <img src="/icon.svg" alt="AI StudyMate" className="h-7 w-7 rounded-lg" />
          </div>
          <span className="font-display text-base font-extrabold tracking-[-0.025em] text-[#0F5132] dark:text-[#F2EFE7] whitespace-nowrap leading-none">
            AI StudyMate
          </span>
        </div>

        {renderNavContent(false)}

        {user && profile && (
          <div className="border-t border-[#0F5132]/10 p-4 dark:border-[#78C8A0]/12">
            <button
              onClick={() => navigate('profile')}
              className="surface-3d-subtle w-full rounded-2xl p-3.5 text-left hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#11241B] dark:text-[#F2EFE7]">
                  Lv. {levelInfo.level} {levelInfo.title}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#E34234] dark:text-[#FF7D70]">
                  {profile.totalXp} XP
                </span>
              </div>
              <div className="progress-track-3d mt-2.5 h-2 w-full overflow-hidden rounded-full">
                <div
                  className="xp-energy-fill h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </button>
          </div>
        )}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-backdrop-in absolute inset-0 bg-[#07160F]/55 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="modal-3d animate-drawer-in relative flex h-full w-72 max-w-[84vw] flex-col rounded-r-3xl">
            <div className="flex h-16 items-center justify-between border-b border-[#0F5132]/10 px-5 dark:border-[#78C8A0]/12">
              <div className="flex items-center gap-2.5">
                <div className="icon-3d-green flex h-8 w-8 items-center justify-center rounded-xl p-1">
                  <img src="/icon.svg" alt="" className="h-6 w-6 rounded-md" />
                </div>
                <span className="font-display text-base font-bold text-[#0F5132] dark:text-[#F2EFE7]">
                  AI StudyMate
                </span>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="btn-3d-secondary rounded-xl p-2 text-[#0F5132] dark:text-[#F2EFE7]"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-64">
        <header className="no-print surface-3d-glass sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b px-4 sm:px-6 lg:h-16">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="btn-3d-secondary rounded-xl p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate font-display text-sm font-bold tracking-[-0.02em] text-[#0F5132] sm:text-base dark:text-[#F2EFE7]">
              {navLabel(activeNav, preferredLanguage)}
            </span>
          </div>
          <div
            key={`route-bar-${activeNav}`}
            aria-hidden="true"
            className="animate-route-bar pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#0F5132] via-[#C99838] to-[#E34234] dark:from-[#2FB073] dark:via-[#F5C563] dark:to-[#FF8579]"
          />

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setPreferredLanguage(preferredLanguage === 'Tamil' ? 'English' : 'Tamil')}
              className="btn-3d-secondary rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap"
              title="Switch English / Tamil"
            >
              {preferredLanguage === 'Tamil' ? 'EN' : 'தமிழ்'}
            </button>

            <button
              onClick={() => setTheme(isDarkActive ? 'light' : 'dark')}
              className="btn-3d-secondary rounded-xl p-2"
              aria-label="Toggle color theme"
            >
              {isDarkActive ? <Sun className="h-4 w-4 text-[#F4A261]" /> : <Moon className="h-4 w-4 text-[#0F5132]" />}
            </button>

            {user && profile ? (
              <button
                onClick={() => navigate('profile')}
                className="btn-3d-secondary inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <span className="icon-3d-green flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold text-white">
                  {profile.displayName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate text-[#11241B] dark:text-[#F2EFE7]">
                  {profile.displayName}
                </span>
              </button>
            ) : (
              <button
                onClick={() => openAuthModal()}
                className="btn-3d-primary rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-7 lg:pb-10">
          <PWAInstallBanner />

          <div key={activeNav} className="animate-page-enter">
            {activeNav === 'overview' && <DashboardView />}
            {activeNav === 'tutor' && <TutorView />}
            {activeNav === 'planner' && <StudyPlannerView />}
            {activeNav === 'reminders' && <RemindersView />}
            {activeNav === 'library' && <LibraryView />}
            {activeNav === 'pyq' && <PyqAnalyzerView />}
            {activeNav === 'evaluator' && <AnswerEvaluatorView />}
            {activeNav === 'youtube' && <YouTubeAssistantView />}
            {activeNav === 'image' && <ImageLearnView />}
            {activeNav === 'mindmap' && <MindMapView />}
            {activeNav === 'audio' && <AudioNotesView />}
            {activeNav === 'subjects' && <SubjectsView />}
            {activeNav === 'quizzes' && <QuizView />}
            {activeNav === 'flashcards' && <FlashcardsView />}
            {activeNav === 'analytics' && <AnalyticsView />}
            {activeNav === 'daily' && <DailyChallengeView />}
            {activeNav === 'social' && <SocialView />}
            {activeNav === 'leaderboard' && <LeaderboardView />}
            {activeNav === 'profile' && <ProfileView />}
            {activeNav === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="no-print pb-safe surface-3d-glass fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t lg:hidden">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(tab.id)}
              className={`flex min-w-[60px] flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all ${
                active
                  ? 'text-[#0F5132] dark:text-[#6EE7B7]'
                  : 'text-[#566E63] dark:text-[#8AA698]'
              }`}
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-xl transition-all duration-200 ${
                  active ? 'icon-3d-green text-white -translate-y-0.5 scale-105' : ''
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span className="leading-none">{tab.shortLabel}</span>
              {active && (
                <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-[#E34234] dark:bg-[#6EE7B7]" />
              )}
            </button>
          );
        })}
      </nav>

      {!isOnline && (
        <div className="no-print btn-3d-accent animate-toast-in fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold text-white lg:bottom-5">
          <WifiOff className="h-4 w-4" />
          Offline Mode — Cached resources remain available
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print toast-success-glow animate-toast-in fixed bottom-20 right-4 z-40 flex max-w-xs items-center gap-2 rounded-2xl border border-[#6EE7B7]/30 bg-gradient-to-br from-[#167347] via-[#0F5132] to-[#0B3A24] px-4 py-2.5 text-xs font-semibold text-[#F8F6F0] lg:bottom-5"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86EFAC]" />
          <span>{toast}</span>
        </div>
      )}

      <AuthModal />
      <LevelUpModal />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <StudyMateShell />
      </AppProvider>
    </ErrorBoundary>
  );
}

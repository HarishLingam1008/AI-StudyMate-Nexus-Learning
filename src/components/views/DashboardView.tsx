import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  FileSearch,
  FileText,
  Flame,
  GitFork,
  GraduationCap,
  Mic,
  Target,
  TrendingUp,
  Trophy,
  Upload,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { BADGES, getLevelInfo, getTodayKey } from '../../data/gamification';
import { uiStr } from '../../data/i18n';
import { HERO_IMAGE } from '../../data/subjects';
import { useTilt3D } from '../../hooks/useTilt3D';
import type { DifficultyLevel } from '../../types/app';
import { ConfettiBurst } from '../companion/ConfettiBurst';
import { EmptyStateIllustration } from '../companion/EmptyStateIllustration';
import { CompanionCard } from '../companion/StudyCompanion';
import { AnimatedNumber } from '../motion/AnimatedNumber';
import { LazyCinematicStage } from '../three/LazyCinematicStage';

const STREAK_CELEBRATED_KEY = 'studymate_streak_celebrated_date_v1';

const STREAK_SPARKS: ReadonlyArray<{ x: string; y: string; color: string; delay: string }> = [
  { x: '-22px', y: '-18px', color: 'bg-[#E34234]', delay: '0ms' },
  { x: '0px', y: '-26px', color: 'bg-[#F05A4D]', delay: '40ms' },
  { x: '22px', y: '-16px', color: 'bg-amber-400', delay: '70ms' },
  { x: '25px', y: '8px', color: 'bg-[#198754]', delay: '50ms' },
  { x: '-24px', y: '10px', color: 'bg-[#E34234]', delay: '90ms' },
  { x: '0px', y: '24px', color: 'bg-amber-500', delay: '60ms' },
];

export const DashboardView: React.FC = () => {
  const {
    user,
    profile,
    documents,
    allSubjects,
    quizAttempts,
    studyPlans,
    evaluations,
    activities,
    preferredLanguage,
    toggleStudyTask,
    setActiveNav,
    setQuizPreset,
    openAuthModal,
  } = useApp();

  const todayKey = getTodayKey();
  const totalXp = profile?.totalXp || 0;
  const levelInfo = getLevelInfo(totalXp);
  const dailyGoalXp = profile?.dailyGoalXp || 100;
  const dailyGoalMinutes = profile?.dailyGoalMinutes || 60;
  const accuracy =
    profile && profile.totalQuestions > 0
      ? Math.round((profile.correctAnswers / profile.totalQuestions) * 100)
      : 0;
  const todayCompleted = quizAttempts.some(
    (a) => a.isDailyChallenge && a.challengeDate === todayKey
  );

  const [celebratingStreak, setCelebratingStreak] = useState(false);
  const [celebrationTick, setCelebrationTick] = useState(0);
  const [ringReady, setRingReady] = useState(false);
  const heroTiltRef = useTilt3D<HTMLElement>(2.2);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setRingReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const triggerStreakCelebration = useCallback(() => {
    setCelebrationTick((tick) => tick + 1);
    setCelebratingStreak(true);
  }, []);

  useEffect(() => {
    if (!todayCompleted) return;
    let alreadyCelebrated = false;
    try {
      alreadyCelebrated = localStorage.getItem(STREAK_CELEBRATED_KEY) === todayKey;
      if (!alreadyCelebrated) {
        localStorage.setItem(STREAK_CELEBRATED_KEY, todayKey);
      }
    } catch {
      // Ignore storage access errors in restricted browser contexts
    }
    if (!alreadyCelebrated) {
      triggerStreakCelebration();
    }
  }, [todayCompleted, todayKey, triggerStreakCelebration]);

  useEffect(() => {
    if (!celebratingStreak) return;
    const timer = window.setTimeout(() => setCelebratingStreak(false), 1450);
    return () => window.clearTimeout(timer);
  }, [celebratingStreak, celebrationTick]);

  // Today's real XP earned from activities
  const todayXp = useMemo(() => {
    return activities
      .filter((a) => a.createdAt.slice(0, 10) === todayKey)
      .reduce((s, a) => s + a.xpEarned, 0);
  }, [activities, todayKey]);
  const goalPct = Math.min(100, Math.round((todayXp / Math.max(1, dailyGoalXp)) * 100));

  // Today's scheduled planner tasks
  const todayTasks = useMemo(() => {
    return studyPlans.flatMap((p) =>
      p.tasks
        .filter((t) => t.date === todayKey)
        .map((t) => ({ planId: p.id, task: t }))
    );
  }, [studyPlans, todayKey]);

  const totalCompletedLessons = useMemo(() => {
    return studyPlans.reduce((sum, p) => sum + p.tasks.filter((t) => t.completed).length, 0);
  }, [studyPlans]);

  const totalStudyHours = ((profile?.studyMinutes || 0) / 60).toFixed(1);

  // Weekly XP chart from actual activities/quizzes
  const weeklySeries = useMemo(() => {
    const days: Array<{ key: string; label: string; xp: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const matching = quizAttempts.filter((a) => a.createdAt.slice(0, 10) === key);
      const actXp = activities
        .filter((a) => a.createdAt.slice(0, 10) === key && a.type !== 'quiz' && a.type !== 'daily')
        .reduce((s, a) => s + a.xpEarned, 0);
      days.push({
        key,
        label,
        xp: matching.reduce((s, a) => s + a.xpEarned, 0) + actXp,
      });
    }
    return days;
  }, [quizAttempts, activities]);

  // Weekly challenge progress
  const weeklyQuizzes = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 3600 * 1000;
    return quizAttempts.filter((a) => new Date(a.createdAt).getTime() >= cutoff).length;
  }, [quizAttempts]);

  // Real subject performance from quizAttempts + evaluations
  const subjectStats = useMemo(() => {
    const map = new Map<string, { subject: string; totalQ: number; correct: number; quizzes: number }>();
    for (const a of quizAttempts) {
      const prev = map.get(a.subject) || { subject: a.subject, totalQ: 0, correct: 0, quizzes: 0 };
      prev.totalQ += a.totalQuestions;
      prev.correct += a.correctCount;
      prev.quizzes += 1;
      map.set(a.subject, prev);
    }
    return Array.from(map.values())
      .map((s) => ({
        fullSubject: s.subject,
        accuracy: s.totalQ > 0 ? Math.round((s.correct / s.totalQ) * 100) : 0,
        quizzes: s.quizzes,
      }))
      .sort((a, b) => b.quizzes - a.quizzes);
  }, [quizAttempts]);

  const accuracyTrend = useMemo(() => {
    return [...quizAttempts]
      .slice(0, 10)
      .reverse()
      .map((a, i) => ({
        attempt: `#${i + 1}`,
        accuracy: a.accuracy,
      }));
  }, [quizAttempts]);

  const strong = subjectStats.filter((s) => s.accuracy >= 80);
  const weak = subjectStats.filter((s) => s.accuracy < 65);
  const nextDiff = (acc: number): DifficultyLevel =>
    acc >= 85 ? 'Advanced' : acc >= 70 ? 'Intermediate' : 'Beginner';

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const animatedGoalPct = ringReady ? goalPct : 0;
  const ringOffset = ringCircumference - (animatedGoalPct / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      <ConfettiBurst active={celebratingStreak} seed={celebrationTick + 1} count={28} />
      {/* Cinematic Editorial Hero Showcase */}
      <section
        ref={heroTiltRef}
        className="dashboard-hero-banner tilt-3d animate-stagger stagger-1 group relative overflow-hidden rounded-3xl"
      >
        <img
          src={HERO_IMAGE}
          alt="AI StudyMate learning workspace"
          referrerPolicy="no-referrer"
          className="page-banner-img pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#061F14]/94 via-[#0D4028]/80 to-[#08291A]/28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-white/12"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-4 p-6 sm:p-9 lg:min-h-[320px] lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#C6F6DC]">
                <span aria-hidden="true" className="h-px w-7 rounded-full bg-[#F5C563]/90" />
                <span>
                  {user && profile
                    ? `Level ${levelInfo.level} · ${levelInfo.title}`
                    : 'AI-Powered Learning Platform'}
                </span>
              </div>
              <h1
                className="mt-3 font-display font-extrabold tracking-[-0.03em] text-[#FCFBF7] drop-shadow-sm"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                {user && profile
                  ? `${uiStr('welcomeBack', preferredLanguage)}, ${profile.displayName.split(' ')[0]}`
                  : uiStr('heroTitle', preferredLanguage)}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#E9F2EC]/90 sm:text-[15px]">
                Study with your AI Tutor in English or Tamil, build daily exam schedules, analyze PYQs, evaluate written answers, turn images, audio, and videos into notes, and track real mastery.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setActiveNav('tutor')}
                className="btn-banner-light inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                <GraduationCap className="h-4 w-4 text-[#0F5132]" />
                Ask AI Tutor
              </button>
              <button
                onClick={() => setActiveNav('library')}
                className="btn-banner-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Upload className="h-4 w-4" />
                Upload PDF
              </button>
              <button
                onClick={() => setActiveNav('quizzes')}
                className="btn-banner-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" />
                Smart Quiz
              </button>
              {!user && (
                <button
                  onClick={() => openAuthModal()}
                  className="px-2 text-sm font-semibold text-[#FDEAB5] hover:text-white hover:underline whitespace-nowrap"
                >
                  {uiStr('signInToSync', preferredLanguage)}
                </button>
              )}
            </div>
          </div>

          {/* Real-time cinematic 3D study showcase with interactive lighting swatches */}
          <div className="relative h-[230px] w-full sm:h-[260px] lg:h-[300px]">
            <LazyCinematicStage
              scene="hero"
              accent="emerald"
              interactive={true}
              showSwatches={true}
              className="h-full w-full"
            />
          </div>
        </div>
      </section>

      {/* Friendly 3D AI Study Companion with contextual real-data tips */}
      <CompanionCard />

      {/* Daily Goal + Weekly Challenge */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="surface-3d animate-stagger stagger-2 rounded-2xl p-5">
          <div className="flex items-center gap-4">
            {/* Dimensional 3D SVG Progress Ring */}
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full surface-inset">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <defs>
                  <linearGradient id="goalRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#27A368" />
                    <stop offset="60%" stopColor="#0F5132" />
                    <stop offset="100%" stopColor="#0A3B24" />
                  </linearGradient>
                </defs>
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(15,81,50,0.12)"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke={goalPct >= 100 ? '#E34234' : 'url(#goalRingGrad)'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className={`ring-progress-animate ${
                    goalPct >= 100
                      ? 'ring-glow-vermilion'
                      : goalPct > 0
                        ? 'ring-glow-active'
                        : ''
                  }`}
                />
              </svg>
              <span className="absolute font-mono text-xs font-bold tabular-nums text-[#0F5132] dark:text-[#6EE7B7]">
                <AnimatedNumber value={goalPct} format={(v) => `${v}%`} />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">
                    {uiStr('todayGoal', preferredLanguage)}
                  </h2>
                  <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                    Target: {dailyGoalXp} XP · {dailyGoalMinutes} min/day
                  </p>
                </div>
                <span className="font-mono text-base font-bold tabular-nums text-[#0F5132] dark:text-[#6EE7B7] whitespace-nowrap">
                  <AnimatedNumber value={todayXp} />/{dailyGoalXp} XP
                </span>
              </div>
              <div className="progress-track-3d mt-2.5 h-2.5 w-full overflow-hidden rounded-full">
                <div
                  className={`${
                    goalPct >= 100
                      ? 'progress-fill-vermilion'
                      : goalPct > 0
                        ? 'xp-energy-fill'
                        : 'progress-fill-3d'
                  } bar-fill-animate h-full rounded-full transition-all duration-500`}
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#566E63] dark:text-[#93ABA0]">
                {goalPct >= 100
                  ? 'Daily XP goal reached! Keep building momentum.'
                  : `Weekly challenge: ${Math.min(5, weeklyQuizzes)}/5 quizzes completed this week.`}
              </p>
            </div>
          </div>
        </div>

        <div className="surface-3d animate-stagger stagger-3 flex flex-col justify-between gap-3 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="icon-3d-vermilion icon-float-subtle flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">
                {todayCompleted ? "Today's Challenge Done" : 'Daily Knowledge Challenge Ready'}
              </h2>
              <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                {todayCompleted
                  ? 'Streak protected. Check back tomorrow for fresh questions.'
                  : '5 mixed questions to earn bonus XP and maintain your streak.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveNav('daily')}
            className="btn-3d-accent inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
          >
            {todayCompleted ? 'View' : 'Start'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* KPI Strip — 100% real data */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total XP',
            rawVal: totalXp,
            decimals: 0,
            format: (v: number) => v.toLocaleString(),
            sub: `Lv. ${levelInfo.level} · ${levelInfo.title}`,
            icon: Trophy,
            accent: 'gold' as const,
            stagger: 'stagger-2',
          },
          {
            label: uiStr('totalStudyHours', preferredLanguage),
            rawVal: Number(totalStudyHours),
            decimals: 1,
            format: (v: number) => `${v.toFixed(1)}h`,
            sub: `${profile?.studyMinutes || 0} min · ${totalCompletedLessons} ${uiStr('completedTasks', preferredLanguage).toLowerCase()}`,
            icon: Clock,
            accent: 'emerald' as const,
            stagger: 'stagger-3',
          },
          {
            label: 'Overall Accuracy',
            rawVal: accuracy,
            decimals: 0,
            format: (v: number) => `${v}%`,
            sub: `${profile?.totalQuizzes || quizAttempts.length} quizzes · ${evaluations.length} evals`,
            icon: TrendingUp,
            accent: 'vermilion' as const,
            stagger: 'stagger-4',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          const iconTone =
            kpi.accent === 'vermilion'
              ? 'icon-3d-vermilion-soft'
              : kpi.accent === 'gold'
                ? 'icon-3d-gold-soft'
                : 'icon-3d-soft';
          return (
            <div
              key={kpi.label}
              data-accent={kpi.accent}
              className={`kpi-card-3d surface-3d animate-stagger ${kpi.stagger} group rounded-2xl p-5`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">
                  {kpi.label}
                </span>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 ${iconTone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-mono text-2xl font-bold tracking-tight tabular-nums text-[#11241B] dark:text-[#F2EFE7]">
                <AnimatedNumber value={kpi.rawVal} decimals={kpi.decimals} format={kpi.format} />
              </p>
              <p className="mt-1 text-xs text-[#566E63] tabular-nums dark:text-[#93ABA0]">
                {kpi.sub}
              </p>
            </div>
          );
        })}

        {/* Learning Streak KPI with celebratory pulse & replay micro-interaction */}
        <div
          role={todayCompleted ? 'button' : undefined}
          tabIndex={todayCompleted ? 0 : undefined}
          onClick={() => {
            if (todayCompleted) triggerStreakCelebration();
          }}
          onKeyDown={(e) => {
            if (todayCompleted && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              triggerStreakCelebration();
            }
          }}
          aria-label={
            todayCompleted
              ? `Learning Streak ${profile?.streakDays || 0} days, protected today. Press Enter or click to replay celebration.`
              : undefined
          }
          title={todayCompleted ? 'Click to replay streak celebration' : undefined}
          data-accent="vermilion"
          className={`kpi-card-3d group surface-3d animate-stagger stagger-5 relative overflow-visible rounded-2xl p-5 text-left ${
            todayCompleted
              ? 'cursor-pointer ring-1 ring-[#E34234]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E34234]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                todayCompleted ? 'text-[#B52B20] dark:text-[#FF9C92]' : 'text-[#566E63] dark:text-[#93ABA0]'
              }`}
            >
              Learning Streak
            </span>

            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
              {todayCompleted && (
                <span
                  aria-hidden="true"
                  className="animate-streak-ambient pointer-events-none absolute inset-0 rounded-full bg-[#E34234]/30 dark:bg-[#E34234]/25"
                />
              )}
              {celebratingStreak && (
                <React.Fragment key={`fx-${celebrationTick}`}>
                  <span
                    aria-hidden="true"
                    className="animate-streak-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#E34234]/80 dark:border-[#FF7D70]/80"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-streak-ring-delay pointer-events-none absolute inset-0 rounded-full border border-amber-400/75"
                  />
                  {STREAK_SPARKS.map((spark, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`animate-streak-spark pointer-events-none absolute h-1.5 w-1.5 rounded-full ${spark.color}`}
                      style={
                        {
                          '--spark-x': spark.x,
                          '--spark-y': spark.y,
                          animationDelay: spark.delay,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </React.Fragment>
              )}
              <span
                key={celebratingStreak ? `badge-${celebrationTick}` : 'badge-idle'}
                className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 ${
                  todayCompleted
                    ? `icon-3d-vermilion group-hover:scale-110 group-hover:-rotate-6 ${
                        celebratingStreak ? 'animate-streak-pop' : ''
                      }`
                    : 'icon-3d-soft'
                }`}
              >
                <Flame
                  className={`h-4 w-4 ${
                    todayCompleted ? 'fill-amber-200/85 text-white' : ''
                  }`}
                />
              </span>
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <p
              key={celebratingStreak ? `num-${celebrationTick}` : 'num-idle'}
              className={`font-mono text-2xl font-bold tabular-nums ${
                todayCompleted
                  ? `text-[#E34234] dark:text-[#FF8579] ${celebratingStreak ? 'animate-streak-number' : ''}`
                  : 'text-[#11241B] dark:text-[#F2EFE7]'
              }`}
            >
              {profile?.streakDays ? <AnimatedNumber value={profile.streakDays} format={(v) => `${v}d`} /> : '0d'}
            </p>
            {todayCompleted && (
              <span
                aria-live="polite"
                className={`text-[11px] font-semibold transition-colors ${
                  celebratingStreak
                    ? 'text-[#0F5132] dark:text-[#6EE7B7]'
                    : 'text-[#B52B20] dark:text-[#FF9C92]'
                }`}
              >
                {celebratingStreak ? 'Streak locked in!' : 'Protected today'}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs text-[#566E63] tabular-nums dark:text-[#93ABA0]">
            Best {profile?.longestStreak || 0}d · {profile?.badges.length || 0}/{BADGES.length} badges
          </p>
        </div>
      </section>

      {/* Today's Scheduled Tasks + Quick Tool Launch */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-3d-static rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
              {uiStr('todaySchedule', preferredLanguage)}
            </h3>
            <button
              onClick={() => setActiveNav('planner')}
              className="text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
            >
              Open Planner
            </button>
          </div>
          {todayTasks.length === 0 ? (
            <div className="surface-inset rounded-xl px-4 py-8 text-center">
              <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                No tasks scheduled for today. Generate a personalized exam plan in Study Planner.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
              {todayTasks.slice(0, 6).map(({ planId, task }) => (
                <button
                  key={task.id}
                  onClick={() => void toggleStudyTask(planId, task.id)}
                  className="task-row-interactive flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left"
                >
                  {task.completed ? (
                    <CheckCircle2 className="animate-check-pop mt-0.5 h-4 w-4 shrink-0 text-[#0F5132] dark:text-[#6EE7B7]" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#86A395] transition-transform duration-150 group-hover:scale-110 dark:text-[#566E63]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-medium ${
                        task.completed ? 'line-through text-[#7B9488]' : 'text-[#11241B] dark:text-[#F2EFE7]'
                      }`}
                    >
                      {task.topic}
                    </p>
                    <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                      {task.subject} · {task.durationMinutes} min · {task.taskType}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="surface-3d-static rounded-2xl p-5">
          <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            {uiStr('recommendedNext', preferredLanguage)}
          </h3>
          <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
            Jump into any AI learning studio or revise detected weak topics
          </p>

          <div className="mt-3 space-y-2.5">
            {weak.slice(0, 2).map((w) => (
              <div
                key={w.fullSubject}
                className="flex items-center justify-between rounded-xl border border-[#E34234]/25 bg-[#FDECEA]/85 px-3.5 py-2.5 shadow-sm dark:border-[#E34234]/35 dark:bg-[#E34234]/15"
              >
                <div>
                  <p className="text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">Revise {w.fullSubject}</p>
                  <p className="text-xs text-[#B52B20] dark:text-[#FFA39B]">{w.accuracy}% accuracy — practice fundamentals</p>
                </div>
                <button
                  onClick={() => {
                    const found = allSubjects.find((s) => s.name === w.fullSubject);
                    setQuizPreset({ subjectId: found?.id, difficulty: nextDiff(w.accuracy) });
                    setActiveNav('quizzes');
                  }}
                  className="text-xs font-bold text-[#E34234] hover:underline dark:text-[#FF8579]"
                >
                  Practice
                </button>
              </div>
            ))}
            {[
              { id: 'pyq' as const, title: 'PYQ Analyzer', sub: 'Upload past papers & inspect frequency', icon: FileSearch, tone: 'icon-3d-gold-soft' },
              { id: 'evaluator' as const, title: 'AI Answer Evaluator', sub: 'Grade 2/5/10/13 mark written answers', icon: CheckSquare, tone: 'icon-3d-vermilion-soft' },
              { id: 'mindmap' as const, title: 'Mind Map Generator', sub: 'Visualize topics & PDFs interactively', icon: GitFork, tone: 'icon-3d-soft' },
              { id: 'audio' as const, title: 'Audio-to-Notes', sub: 'Transcribe lecture recordings into notes', icon: Mic, tone: 'icon-3d-teal-soft' },
            ].slice(0, weak.length > 0 ? 2 : 4).map((tool) => {
              const ToolIcon = tool.icon;
              return (
                <button
                  key={tool.id}
                  onClick={() => setActiveNav(tool.id)}
                  className="studio-card-tile group flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`${tool.tone} flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105`}>
                      <ToolIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{tool.title}</p>
                      <p className="truncate text-xs text-[#566E63] dark:text-[#93ABA0]">{tool.sub}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#0F5132] transition-transform duration-200 group-hover:translate-x-1 dark:text-[#6EE7B7]" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-3d rounded-2xl p-5">
          <p className="section-eyebrow mb-1">Performance</p>
          <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            Weekly Learning Progress
          </h3>
          <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">XP earned across quizzes and study tools</p>
          <div className="mt-4 h-52 w-full">
            {weeklySeries.every((d) => d.xp === 0) ? (
              <div className="surface-inset flex h-full flex-col items-center justify-center gap-2 rounded-xl px-4 text-center text-xs text-[#566E63] dark:text-[#93ABA0]">
                <EmptyStateIllustration variant="progress" compact />
                <span>Complete a quiz, tutor chat, or task to plot weekly XP.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklySeries}>
                  <defs>
                    <linearGradient id="dashXpBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1E8A57" />
                      <stop offset="100%" stopColor="#0F5132" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,81,50,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#566E63' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#566E63' }} axisLine={false} tickLine={false} width={34} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(15,81,50,0.15)',
                      backgroundColor: '#FCFBF7',
                      color: '#11241B',
                      boxShadow: '0 14px 28px -8px rgba(15,58,38,0.2)',
                    }}
                  />
                  <Bar
                    dataKey="xp"
                    name="XP Earned"
                    fill="url(#dashXpBar)"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive
                    animationDuration={900}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="surface-3d rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="section-eyebrow mb-1">Precision</p>
              <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Accuracy Trend
              </h3>
              <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">Recent quiz performance</p>
            </div>
            <button
              onClick={() => setActiveNav('analytics')}
              className="text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
            >
              Weakness Report
            </button>
          </div>
          <div className="mt-4 h-52 w-full">
            {accuracyTrend.length === 0 ? (
              <div className="surface-inset flex h-full flex-col items-center justify-center gap-2 rounded-xl px-4 text-center text-xs text-[#566E63] dark:text-[#93ABA0]">
                <EmptyStateIllustration variant="quizzes" compact />
                <span>Your accuracy trend will appear after completing quizzes.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,81,50,0.12)" vertical={false} />
                  <XAxis dataKey="attempt" tick={{ fontSize: 12, fill: '#566E63' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#566E63' }} axisLine={false} tickLine={false} width={34} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid rgba(227,66,52,0.2)',
                      backgroundColor: '#FCFBF7',
                      color: '#11241B',
                      boxShadow: '0 14px 28px -8px rgba(15,58,38,0.2)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name="Accuracy %"
                    stroke="#E34234"
                    strokeWidth={3}
                    dot={{ r: 4.5, fill: '#E34234', stroke: '#FCFBF7', strokeWidth: 2 }}
                    activeDot={{ r: 6.5, fill: '#E34234', stroke: '#FFFFFF', strokeWidth: 2 }}
                    isAnimationActive
                    animationDuration={1000}
                    animationEasing="ease-out"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Strong/Weak Snapshot + Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-3d-static rounded-2xl p-5">
          <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            {uiStr('strongTopics', preferredLanguage)} &amp; {uiStr('weakTopics', preferredLanguage)}
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#0F5132]/15 bg-[#E6F2EC]/80 p-3.5 shadow-inner dark:border-[#2FB073]/25 dark:bg-[#198754]/14">
              <p className="text-[11px] font-bold text-[#0F5132] dark:text-[#6EE7B7]">
                {uiStr('strongTopics', preferredLanguage)} (≥80%)
              </p>
              {strong.length ? (
                <ul className="mt-1.5 space-y-1 text-xs text-[#11241B] dark:text-[#E6F0EA]">
                  {strong.slice(0, 4).map((s) => (
                    <li key={s.fullSubject} className="flex justify-between">
                      <span className="truncate">{s.fullSubject}</span>
                      <span className="font-mono tabular-nums font-semibold">{s.accuracy}%</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-[#566E63] dark:text-[#93ABA0]">None recorded yet</p>
              )}
            </div>
            <div className="rounded-xl border border-[#E34234]/20 bg-[#FDECEA]/85 p-3.5 shadow-inner dark:border-[#E34234]/30 dark:bg-[#E34234]/14">
              <p className="text-[11px] font-bold text-[#B52B20] dark:text-[#FF9C92]">
                {uiStr('weakTopics', preferredLanguage)} (&lt;65%)
              </p>
              {weak.length ? (
                <ul className="mt-1.5 space-y-1 text-xs text-[#11241B] dark:text-[#F2EFE7]">
                  {weak.slice(0, 4).map((w) => (
                    <li key={w.fullSubject} className="flex justify-between">
                      <span className="truncate">{w.fullSubject}</span>
                      <span className="font-mono tabular-nums font-semibold">{w.accuracy}%</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs text-[#566E63] dark:text-[#93ABA0]">None detected yet</p>
              )}
            </div>
          </div>
        </div>

        <div className="surface-3d-static rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Recent Activity
              </h3>
              <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                {documents.length} PDFs · {profile?.badges.length || 0}/{BADGES.length} badges
              </p>
            </div>
            <button
              onClick={() => setActiveNav('profile')}
              className="text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
            >
              Profile
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="mt-6 text-center text-xs text-[#566E63] dark:text-[#93ABA0]">
              Your learning activities will appear here.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="activity-row-hover flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {act.type === 'document' ? (
                      <span className="icon-3d-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <FileText className="h-4 w-4" />
                      </span>
                    ) : act.type === 'badge' || act.type === 'level' ? (
                      <span className="icon-3d-vermilion-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <Award className="h-4 w-4" />
                      </span>
                    ) : (
                      <span className="icon-3d-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <Target className="h-4 w-4" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#11241B] dark:text-[#F2EFE7]">{act.title}</p>
                      <p className="truncate text-xs text-[#566E63] dark:text-[#93ABA0]">{act.detail}</p>
                    </div>
                  </div>
                  {act.xpEarned > 0 && (
                    <span className="shrink-0 rounded-md border border-[#0F5132]/15 bg-[#E6F2EC]/80 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#0F5132] dark:border-[#2FB073]/28 dark:bg-[#198754]/18 dark:text-[#6EE7B7]">
                      +{act.xpEarned} XP
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

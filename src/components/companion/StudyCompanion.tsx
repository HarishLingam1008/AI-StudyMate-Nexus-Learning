import { ArrowRight, GraduationCap, Lightbulb, RefreshCw } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getLevelInfo, getTodayKey } from '../../data/gamification';
import type { NavSection } from '../../types/app';
import { LazyCinematicStage } from '../three/LazyCinematicStage';

export type CompanionMood = 'welcome' | 'thinking' | 'celebrate' | 'studying' | 'encouraging';

export const COMPANION_ASSETS: Record<CompanionMood, string> = {
  welcome: '/src/assets/images/companion_welcome_1798468707856.jpg',
  thinking: '/src/assets/images/companion_thinking_1798468706464.jpg',
  celebrate: '/src/assets/images/companion_celebrate_1798468706175.jpg',
  encouraging: '/src/assets/images/companion_celebrate_1798468706175.jpg',
  studying: '/src/assets/images/companion_studying_1798468708726.jpg',
};

export const TROPHY_3D_ASSET = '/src/assets/images/achievement_trophy_3d_1798468710062.jpg';
export const STUDY_BOOKS_3D_ASSET = '/src/assets/images/empty_study_books_3d_1798468708173.jpg';

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-12 w-12 rounded-2xl',
  md: 'h-20 w-20 rounded-2xl',
  lg: 'h-24 w-24 sm:h-28 sm:w-28 rounded-3xl',
};

const MOOD_ANIM_CLASS: Record<CompanionMood, string> = {
  welcome: 'companion-anim-welcome',
  thinking: 'companion-anim-thinking',
  celebrate: 'companion-anim-celebrate',
  encouraging: 'companion-anim-celebrate',
  studying: 'companion-anim-studying',
};

interface StudyCompanionAvatarProps {
  mood: CompanionMood;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  alt?: string;
  use3D?: boolean;
}

export const StudyCompanionAvatar: React.FC<StudyCompanionAvatarProps> = ({
  mood,
  size = 'md',
  className = '',
  alt = 'AI Study Companion',
  use3D,
}) => {
  const [imgError, setImgError] = useState(false);
  const src = COMPANION_ASSETS[mood];
  const enable3D = use3D ?? size !== 'sm';

  const portraitFallback = (
    <div
      className={`relative h-full w-full overflow-hidden rounded-[inherit] bg-[#F5F2EB] ring-1 ring-[#0F5132]/15 shadow-md dark:ring-[#78C8A0]/28 dark:shadow-black/40 ${MOOD_ANIM_CLASS[mood]}`}
    >
      {imgError ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#E6F2EC] to-[#D2E6DC] text-[#0F5132]">
          <GraduationCap className={size === 'sm' ? 'h-5 w-5' : 'h-8 w-8'} />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top select-none"
        />
      )}

      {/* Subtle warm top sheen for living glass-studio depth & soft periodic eye-area glint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F5132]/10 via-transparent to-white/15"
      />
      <div
        aria-hidden="true"
        className="companion-blink-glint pointer-events-none absolute inset-x-[22%] top-[28%] h-[10%] rounded-full bg-white/30 blur-[3px]"
      />
    </div>
  );

  return (
    <div
      className={`relative shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      aria-label={alt}
    >
      {/* Orbiting knowledge particles during thinking mode */}
      {mood === 'thinking' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            className="companion-orbit-dot absolute h-2 w-2 rounded-full bg-[#0F5132] shadow-sm dark:bg-[#6EE7B7]"
            style={{ '--orbit-r': size === 'sm' ? '26px' : size === 'lg' ? '56px' : '44px', '--orbit-dur': '3.8s' } as React.CSSProperties}
          />
          <span
            className="companion-orbit-dot absolute h-1.5 w-1.5 rounded-full bg-[#E34234] shadow-sm dark:bg-[#FF8579]"
            style={
              {
                '--orbit-r': size === 'sm' ? '29px' : size === 'lg' ? '60px' : '48px',
                '--orbit-dur': '4.8s',
                animationDelay: '-1.8s',
              } as React.CSSProperties
            }
          />
          <span
            className="companion-orbit-dot absolute h-1.5 w-1.5 rounded-full bg-amber-400 shadow-sm"
            style={
              {
                '--orbit-r': size === 'sm' ? '24px' : size === 'lg' ? '52px' : '40px',
                '--orbit-dur': '5.6s',
                animationDelay: '-3.1s',
              } as React.CSSProperties
            }
          />
        </div>
      )}

      {/* Soft celebration ring glow */}
      {(mood === 'celebrate' || mood === 'encouraging') && (
        <div
          aria-hidden="true"
          className="edu-bulb-glow pointer-events-none absolute -inset-1 rounded-[inherit] bg-gradient-to-tr from-[#0F5132]/25 via-amber-300/20 to-[#E34234]/25 blur-md"
        />
      )}

      {/* Real-time 3D articulated companion for medium/large views with portrait fallback */}
      {enable3D ? (
        <div className="relative h-full w-full overflow-hidden rounded-[inherit] bg-[radial-gradient(circle_at_50%_28%,#176944_0%,#0B3B25_62%,#062115_100%)] ring-1 ring-[#0F5132]/25 shadow-lg dark:ring-[#78C8A0]/32 dark:shadow-black/45">
          <LazyCinematicStage
            scene="companion"
            mood={mood}
            accent={mood === 'celebrate' || mood === 'encouraging' ? 'brass' : 'emerald'}
            interactive={size === 'lg'}
            className="h-full w-full"
            fallback={portraitFallback}
          />
        </div>
      ) : (
        portraitFallback
      )}

      {/* Tiny floating animated lightbulb icon for thinking pose */}
      {mood === 'thinking' && (
        <span
          aria-hidden="true"
          className="edu-bulb-glow absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600 shadow-md ring-1 ring-amber-300/70 dark:bg-amber-400/20 dark:text-amber-300 dark:ring-amber-300/40"
        >
          <Lightbulb className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
};

interface ContextualTip {
  mood: CompanionMood;
  greeting: string;
  message: string;
  ctaLabel?: string;
  ctaNav?: NavSection;
}

export const CompanionCard: React.FC = () => {
  const {
    user,
    profile,
    documents,
    quizAttempts,
    studyPlans,
    activities,
    setActiveNav,
  } = useApp();

  const [tipIndex, setTipIndex] = useState(0);
  const [clickedReact, setClickedReact] = useState(false);

  const tips = useMemo<ContextualTip[]>(() => {
    const todayKey = getTodayKey();
    const firstName = profile?.displayName ? profile.displayName.split(' ')[0] : '';
    const todayXp = activities
      .filter((a) => a.createdAt.slice(0, 10) === todayKey)
      .reduce((s, a) => s + a.xpEarned, 0);
    const dailyGoalXp = profile?.dailyGoalXp || 100;
    const goalReached = todayXp >= dailyGoalXp;
    const todayCompleted = quizAttempts.some(
      (a) => a.isDailyChallenge && a.challengeDate === todayKey
    );
    const levelInfo = getLevelInfo(profile?.totalXp || 0);
    const latestQuiz = quizAttempts[0] || null;
    const todayTasksLeft = studyPlans.flatMap((p) =>
      p.tasks.filter((t) => t.date === todayKey && !t.completed)
    ).length;

    const list: ContextualTip[] = [];

    if (goalReached) {
      list.push({
        mood: 'celebrate',
        greeting: firstName ? `You hit your daily goal, ${firstName}!` : 'Daily goal reached!',
        message: `You earned ${todayXp} XP today against your ${dailyGoalXp} XP target. Keep that momentum steady!`,
        ctaLabel: 'View Analytics',
        ctaNav: 'analytics',
      });
    } else if (todayCompleted) {
      list.push({
        mood: 'celebrate',
        greeting: firstName ? `Awesome work today, ${firstName}!` : 'Great job completing your challenge!',
        message: profile?.streakDays
          ? `Your ${profile.streakDays}-day learning streak is protected today.`
          : 'Today’s Daily Knowledge Challenge is complete.',
        ctaLabel: 'Practice Flashcards',
        ctaNav: 'flashcards',
      });
    } else if (latestQuiz && latestQuiz.accuracy >= 80) {
      list.push({
        mood: 'encouraging',
        greeting: firstName ? `Welcome back, ${firstName}!` : 'Welcome back!',
        message: `Strong score of ${latestQuiz.accuracy}% on your recent ${latestQuiz.subject} quiz. Ready to push a level higher?`,
        ctaLabel: 'Take Next Quiz',
        ctaNav: 'quizzes',
      });
    } else if (user && profile) {
      list.push({
        mood: 'welcome',
        greeting: firstName ? `Welcome back, ${firstName}!` : 'Welcome back!',
        message:
          todayXp > 0
            ? `You are at Level ${levelInfo.level} with ${todayXp}/${dailyGoalXp} XP earned today. You’re making steady progress!`
            : `Ready for today’s learning? You are at Level ${levelInfo.level} (${levelInfo.title}).`,
        ctaLabel: todayCompleted ? 'Ask AI Tutor' : 'Daily Challenge',
        ctaNav: todayCompleted ? 'tutor' : 'daily',
      });
    } else {
      list.push({
        mood: 'welcome',
        greeting: 'Let’s learn something new!',
        message: 'Upload a PDF, ask your AI Tutor in English or Tamil, or jump into a quick practice quiz.',
        ctaLabel: 'Ask AI Tutor',
        ctaNav: 'tutor',
      });
    }

    if (todayTasksLeft > 0) {
      list.push({
        mood: 'studying',
        greeting: `${todayTasksLeft} study task${todayTasksLeft === 1 ? '' : 's'} left today`,
        message: 'Short focused sessions help lock concepts into long-term memory. Check off your next topic in Study Planner.',
        ctaLabel: 'Open Planner',
        ctaNav: 'planner',
      });
    }

    if (documents.length === 0) {
      list.push({
        mood: 'studying',
        greeting: 'Tip: Study straight from your PDFs',
        message: 'Upload lecture notes or a textbook to unlock summaries, cited Q&A, quizzes, and flashcards automatically.',
        ctaLabel: 'Upload PDF',
        ctaNav: 'library',
      });
    } else {
      list.push({
        mood: 'studying',
        greeting: `${documents.length} PDF${documents.length === 1 ? '' : 's'} ready in your library`,
        message: 'Try generating active-recall flashcards from your latest document for faster exam revision.',
        ctaLabel: 'Open Library',
        ctaNav: 'library',
      });
    }

    list.push({
      mood: 'thinking',
      greeting: 'Stuck on a tough concept?',
      message: 'Ask for an analogy or a worked numerical example inside AI Tutor to build deeper intuition.',
      ctaLabel: 'Ask AI Tutor',
      ctaNav: 'tutor',
    });

    return list;
  }, [activities, documents.length, profile, quizAttempts, studyPlans, user]);

  const activeTip = tips[tipIndex % tips.length];
  const displayMood: CompanionMood = clickedReact ? 'celebrate' : activeTip.mood;

  const handleAvatarClick = () => {
    setClickedReact(true);
    setTipIndex((i) => (i + 1) % tips.length);
    window.setTimeout(() => setClickedReact(false), 1200);
  };

  return (
    <section
      aria-label="AI Study Companion"
      className="surface-3d animate-stagger stagger-2 rounded-3xl p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <button
            type="button"
            onClick={handleAvatarClick}
            title="Tap your AI Companion for your next study tip"
            className="group cursor-pointer rounded-3xl transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
          >
            <StudyCompanionAvatar mood={displayMood} size="lg" use3D={true} alt="Your 3D AI Study Companion" />
          </button>

          <div key={tipIndex} className="companion-speech-enter min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#0F5132] dark:text-[#6EE7B7]">
                AI Study Companion
              </p>
              <span className="rounded-md bg-[#0F5132]/10 px-2 py-0.5 text-[10px] font-bold capitalize text-[#0F5132] dark:bg-[#6EE7B7]/14 dark:text-[#86EFAC]">
                {displayMood === 'welcome'
                  ? 'Ready'
                  : displayMood === 'celebrate'
                    ? 'Celebrating'
                    : displayMood}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-extrabold tracking-tight text-[#11241B] dark:text-[#F2EFE7] truncate">
              {activeTip.greeting}
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#465E52] dark:text-[#A9C2B5] max-w-2xl">
              {activeTip.message}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setTipIndex((i) => (i + 1) % tips.length)}
            className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap"
            aria-label="Next study tip"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Next Tip
          </button>
          {activeTip.ctaLabel && activeTip.ctaNav && (
            <button
              type="button"
              onClick={() => setActiveNav(activeTip.ctaNav!)}
              className="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              {activeTip.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

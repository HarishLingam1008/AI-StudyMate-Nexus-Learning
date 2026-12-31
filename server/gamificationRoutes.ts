import type { Express, Response } from 'express';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getFirebaseAdmin, verifyAdminBearerToken } from './firebaseAdmin.ts';

type SendApiErrorFn = (
  res: Response,
  status: number,
  error: string,
  errorCode: string,
  extra?: Record<string, unknown>
) => void;

type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

const LEVELS = [
  { level: 1, title: 'Beginner', minXp: 0 },
  { level: 2, title: 'Learner', minXp: 150 },
  { level: 3, title: 'Explorer', minXp: 400 },
  { level: 4, title: 'Achiever', minXp: 800 },
  { level: 5, title: 'Knowledge Seeker', minXp: 1400 },
  { level: 6, title: 'Scholar', minXp: 2200 },
  { level: 7, title: 'Expert', minXp: 3300 },
  { level: 8, title: 'Master', minXp: 4800 },
  { level: 9, title: 'Champion', minXp: 6800 },
  { level: 10, title: 'Grandmaster', minXp: 9500 },
] as const;

const XP_PER_CORRECT: Record<DifficultyLevel, number> = {
  Beginner: 10,
  Intermediate: 20,
  Advanced: 30,
  Expert: 50,
};

const QUIZ_COMPLETION_BONUS = 20;
const PERFECT_QUIZ_BONUS = 50;
const DAILY_ACTIVITY_BONUS = 10;

const ACTIVITY_TYPES = [
  'quiz',
  'document',
  'summary',
  'flashcard',
  'daily',
  'badge',
  'level',
  'tutor',
  'planner',
  'pyq',
  'evaluation',
  'youtube',
  'image',
  'mindmap',
  'audio',
  'social',
] as const;

type ActivityType = (typeof ACTIVITY_TYPES)[number];

// Strict server-side XP caps per non-quiz activity type (prevents arbitrary XP spoofing)
const ACTIVITY_XP_CAPS: Record<ActivityType, number> = {
  quiz: 0,
  daily: 0,
  badge: 0,
  level: 0,
  document: 10,
  summary: 10,
  flashcard: 10,
  tutor: 10,
  planner: 15,
  pyq: 15,
  evaluation: 15,
  youtube: 15,
  image: 10,
  mindmap: 15,
  audio: 15,
  social: 15,
};

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getLevelInfo(totalXp: number): { level: number; title: string } {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  for (const lvl of LEVELS) {
    if (totalXp >= lvl.minXp) current = lvl;
  }
  return { level: current.level, title: current.title };
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function evaluateBadges(params: {
  existingBadges: string[];
  totalQuizzes: number;
  totalQuestions: number;
  longestStreak: number;
  level: number;
  justScoredPerfect: boolean;
  distinctSubjectsCount: number;
  hasSubjectMastery: boolean;
}): string[] {
  const existing = new Set(params.existingBadges);
  const unlocked: string[] = [];
  const check = (id: string, condition: boolean) => {
    if (condition && !existing.has(id)) unlocked.push(id);
  };

  check('first-quiz', params.totalQuizzes >= 1);
  check('first-perfect', params.justScoredPerfect);
  check('q-100', params.totalQuestions >= 100);
  check('q-500', params.totalQuestions >= 500);
  check('q-1000', params.totalQuestions >= 1000);
  check('streak-5', params.longestStreak >= 5);
  check('streak-7', params.longestStreak >= 7);
  check('streak-30', params.longestStreak >= 30);
  check('subject-master', params.hasSubjectMastery);
  check('consistent-learner', params.totalQuizzes >= 10);
  check('quiz-champion', params.level >= 6);
  check('knowledge-explorer', params.distinctSubjectsCount >= 5);

  return unlocked;
}

function serializeProfile(uid: string, data: Record<string, unknown>) {
  return {
    uid,
    email: typeof data.email === 'string' ? data.email : '',
    displayName: typeof data.displayName === 'string' && data.displayName.trim() ? data.displayName.trim() : 'Learner',
    totalXp: Number(data.totalXp || 0),
    weeklyXp: Number(data.weeklyXp || 0),
    weekKey: String(data.weekKey || getIsoWeekKey()),
    level: Number(data.level || 1),
    streakDays: Number(data.streakDays || 0),
    longestStreak: Number(data.longestStreak || 0),
    lastActiveDate: String(data.lastActiveDate || ''),
    totalQuizzes: Number(data.totalQuizzes || 0),
    totalQuestions: Number(data.totalQuestions || 0),
    correctAnswers: Number(data.correctAnswers || 0),
    studyMinutes: Number(data.studyMinutes || 0),
    dailyGoalMinutes: Number(data.dailyGoalMinutes || 60),
    dailyGoalXp: Number(data.dailyGoalXp || 100),
    leaderboardVisible: Boolean(data.leaderboardVisible),
    theme: (['light', 'dark', 'system'].includes(String(data.theme)) ? String(data.theme) : 'system') as
      | 'light'
      | 'dark'
      | 'system',
    preferredLanguage: (['English', 'Tamil', 'Simple English'].includes(String(data.preferredLanguage))
      ? String(data.preferredLanguage)
      : 'English') as 'English' | 'Tamil' | 'Simple English',
    notificationsEnabled: data.notificationsEnabled !== false,
    selectedSubjects: Array.isArray(data.selectedSubjects) ? data.selectedSubjects.map(String).slice(0, 30) : [],
    badges: Array.isArray(data.badges) ? data.badges.map(String).slice(0, 30) : [],
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export const GAMIFICATION_API_METHODS: Record<string, string[]> = {
  '/api/gamification/quiz-complete': ['POST'],
  '/api/gamification/activity': ['POST'],
};

const quizCompleteSchema = z
  .object({
    subject: z.string().trim().min(1).max(120),
    topic: z.string().trim().min(1).max(160),
    difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Expert']),
    totalQuestions: z.number().int().min(1).max(50),
    correctCount: z.number().int().min(0).max(50),
    durationSeconds: z.number().int().min(1).max(14400),
    isDailyChallenge: z.boolean().default(false),
    sessionKey: z.string().trim().min(1).max(120).optional(),
  })
  .refine((v) => v.correctCount <= v.totalQuestions, {
    message: 'correctCount cannot exceed totalQuestions',
  });

const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  title: z.string().trim().min(1).max(180),
  detail: z.string().trim().max(300).default(''),
  xpEarned: z.number().int().min(0).max(200).default(0),
  studyMinutesAdd: z.number().int().min(0).max(180).default(0),
});

export function registerGamificationRoutes(app: Express, sendApiError: SendApiErrorFn): void {
  // 1. Server-authoritative quiz / daily-challenge completion
  app.post('/api/gamification/quiz-complete', async (req, res) => {
    const admin = getFirebaseAdmin();
    if (!admin) {
      sendApiError(
        res,
        503,
        'Server gamification service is not configured yet. Configure FIREBASE_SERVICE_ACCOUNT_JSON on the server to enable XP and leaderboard updates.',
        'ADMIN_NOT_CONFIGURED'
      );
      return;
    }

    const decoded = await verifyAdminBearerToken(req.headers.authorization);
    if (!decoded) {
      sendApiError(res, 401, 'Please sign in again to record quiz progress.', 'UNAUTHORIZED', {
        authRequired: true,
      });
      return;
    }

    const parsed = quizCompleteSchema.safeParse(req.body);
    if (!parsed.success) {
      sendApiError(res, 400, 'Invalid quiz completion payload.', 'INVALID_QUIZ_PAYLOAD');
      return;
    }

    const payload = parsed.data;
    const uid = decoded.uid;
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const currentWeek = getIsoWeekKey();
    const attemptId = payload.isDailyChallenge
      ? `daily-${today}`
      : sanitizeDocId(payload.sessionKey ? `quiz-${payload.sessionKey}` : `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const actId = sanitizeDocId(`act-${attemptId}`);

    try {
      const userRef = admin.db.collection('users').doc(uid);
      const attemptRef = userRef.collection('quizAttempts').doc(attemptId);
      const actRef = userRef.collection('activities').doc(actId);
      const lbRef = admin.db.collection('leaderboard').doc(uid);
      const attemptsCol = userRef.collection('quizAttempts');

      const result = await admin.db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
          throw Object.assign(new Error('PROFILE_NOT_FOUND'), { code: 'PROFILE_NOT_FOUND' });
        }
        const existingAttemptSnap = await tx.get(attemptRef);
        const userData = userSnap.data() || {};

        if (existingAttemptSnap.exists) {
          const prev = existingAttemptSnap.data() || {};
          return {
            alreadyRecorded: true,
            xpEarned: 0,
            leveledUp: false,
            newBadges: [] as string[],
            profile: serializeProfile(uid, userData),
            attempt: {
              id: attemptId,
              subject: String(prev.subject || payload.subject),
              topic: String(prev.topic || payload.topic),
              difficulty: (prev.difficulty || payload.difficulty) as DifficultyLevel,
              totalQuestions: Number(prev.totalQuestions || payload.totalQuestions),
              correctCount: Number(prev.correctCount || payload.correctCount),
              accuracy: Number(prev.accuracy || 0),
              xpEarned: Number(prev.xpEarned || 0),
              durationSeconds: Number(prev.durationSeconds || payload.durationSeconds),
              isDailyChallenge: Boolean(prev.isDailyChallenge),
              challengeDate: String(prev.challengeDate || today),
              createdAt: tsToIso(prev.createdAt),
            },
            activity: null,
          };
        }

        // Query prior attempts inside the transaction to compute badges accurately
        const priorAttemptsSnap = await tx.get(attemptsCol.where('ownerId', '==', uid).limit(200));
        const priorAttempts = priorAttemptsSnap.docs.map((d) => d.data());

        const prevLastActive = String(userData.lastActiveDate || '');
        const isFirstActivityToday = prevLastActive !== today;
        const questionXp = payload.correctCount * XP_PER_CORRECT[payload.difficulty];
        const completionBonus = QUIZ_COMPLETION_BONUS;
        const perfectBonus = payload.correctCount === payload.totalQuestions ? PERFECT_QUIZ_BONUS : 0;
        const dailyBonus = isFirstActivityToday ? DAILY_ACTIVITY_BONUS : 0;
        const totalEarned = Math.max(0, Math.min(1000, questionXp + completionBonus + perfectBonus + dailyBonus));

        const accuracy = Math.round((payload.correctCount / payload.totalQuestions) * 100);
        const prevLevel = Math.max(1, Math.min(10, Math.round(Number(userData.level || 1))));
        const totalXp = Math.max(0, Math.min(10000000, Math.round(Number(userData.totalXp || 0)) + totalEarned));
        const prevWeekKey = String(userData.weekKey || '');
        const weeklyXp = Math.max(
          0,
          Math.min(1000000, (prevWeekKey === currentWeek ? Math.round(Number(userData.weeklyXp || 0)) : 0) + totalEarned)
        );
        const levelInfo = getLevelInfo(totalXp);

        let streakDays = Math.max(0, Math.round(Number(userData.streakDays || 0)));
        if (prevLastActive !== today) {
          streakDays = prevLastActive === yesterday ? streakDays + 1 : 1;
        }
        streakDays = Math.min(3650, streakDays);
        const longestStreak = Math.min(3650, Math.max(Math.round(Number(userData.longestStreak || 0)), streakDays));

        const totalQuizzes = Math.min(100000, Math.round(Number(userData.totalQuizzes || 0)) + 1);
        const totalQuestions = Math.min(1000000, Math.round(Number(userData.totalQuestions || 0)) + payload.totalQuestions);
        const correctAnswers = Math.min(
          totalQuestions,
          Math.round(Number(userData.correctAnswers || 0)) + payload.correctCount
        );
        const studyMinutes = Math.min(
          1000000,
          Math.round(Number(userData.studyMinutes || 0)) + Math.max(1, Math.round(payload.durationSeconds / 60))
        );

        const subjectSet = new Set<string>([payload.subject]);
        const masteryCounts = new Map<string, number>();
        if (accuracy >= 90) masteryCounts.set(payload.subject, 1);
        for (const a of priorAttempts) {
          const s = typeof a.subject === 'string' ? a.subject : '';
          if (s) {
            subjectSet.add(s);
            if (Number(a.accuracy || 0) >= 90) {
              masteryCounts.set(s, (masteryCounts.get(s) || 0) + 1);
            }
          }
        }
        const hasSubjectMastery = Array.from(masteryCounts.values()).some((cnt) => cnt >= 3);

        const existingBadges = Array.isArray(userData.badges) ? userData.badges.map(String) : [];
        const newBadges = evaluateBadges({
          existingBadges,
          totalQuizzes,
          totalQuestions,
          longestStreak,
          level: levelInfo.level,
          justScoredPerfect: payload.correctCount === payload.totalQuestions,
          distinctSubjectsCount: subjectSet.size,
          hasSubjectMastery,
        });
        const mergedBadges = Array.from(new Set([...existingBadges, ...newBadges])).slice(0, 30);

        const displayName =
          typeof userData.displayName === 'string' && userData.displayName.trim()
            ? userData.displayName.trim().slice(0, 80)
            : 'Learner';
        const leaderboardVisible = Boolean(userData.leaderboardVisible);
        const lbAccuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

        const nowIso = new Date().toISOString();
        const attemptDoc = {
          ownerId: uid,
          subject: payload.subject,
          topic: payload.topic,
          difficulty: payload.difficulty,
          totalQuestions: payload.totalQuestions,
          correctCount: payload.correctCount,
          accuracy,
          xpEarned: totalEarned,
          durationSeconds: payload.durationSeconds,
          isDailyChallenge: payload.isDailyChallenge,
          challengeDate: today,
          createdAt: FieldValue.serverTimestamp(),
        };

        const activityTitle = payload.isDailyChallenge ? 'Daily Challenge Completed' : `${payload.subject} Quiz`;
        const activityDetail = `${payload.correctCount}/${payload.totalQuestions} correct (${accuracy}%) · ${payload.difficulty}`;
        const activityDoc = {
          ownerId: uid,
          type: payload.isDailyChallenge ? 'daily' : 'quiz',
          title: activityTitle.slice(0, 180),
          detail: activityDetail.slice(0, 300),
          xpEarned: totalEarned,
          createdAt: FieldValue.serverTimestamp(),
        };

        const updatedStats = {
          totalXp,
          weeklyXp,
          weekKey: currentWeek,
          level: levelInfo.level,
          streakDays,
          longestStreak,
          lastActiveDate: today,
          totalQuizzes,
          totalQuestions,
          correctAnswers,
          studyMinutes,
          badges: mergedBadges,
          updatedAt: FieldValue.serverTimestamp(),
        };

        tx.set(attemptRef, attemptDoc);
        tx.update(userRef, updatedStats);
        tx.set(lbRef, {
          uid,
          displayName,
          level: levelInfo.level,
          totalXp,
          weeklyXp,
          accuracy: lbAccuracy,
          streakDays,
          totalQuizzes,
          visible: leaderboardVisible,
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(actRef, activityDoc);

        return {
          alreadyRecorded: false,
          xpEarned: totalEarned,
          leveledUp: levelInfo.level > prevLevel,
          levelTitle: levelInfo.title,
          newBadges,
          profile: serializeProfile(uid, { ...userData, ...updatedStats, updatedAt: nowIso }),
          attempt: {
            id: attemptId,
            subject: payload.subject,
            topic: payload.topic,
            difficulty: payload.difficulty,
            totalQuestions: payload.totalQuestions,
            correctCount: payload.correctCount,
            accuracy,
            xpEarned: totalEarned,
            durationSeconds: payload.durationSeconds,
            isDailyChallenge: payload.isDailyChallenge,
            challengeDate: today,
            createdAt: nowIso,
          },
          activity: {
            id: actId,
            type: payload.isDailyChallenge ? 'daily' : 'quiz',
            title: activityTitle.slice(0, 180),
            detail: activityDetail.slice(0, 300),
            xpEarned: totalEarned,
            createdAt: nowIso,
          },
        };
      });

      res.json({ success: true, ...result });
    } catch (err) {
      if ((err as { code?: string })?.code === 'PROFILE_NOT_FOUND') {
        sendApiError(res, 404, 'User profile not found. Please sign in again.', 'PROFILE_NOT_FOUND');
        return;
      }
      console.error('[Gamification Quiz Error]', err instanceof Error ? err.message : String(err));
      sendApiError(res, 500, 'Could not record quiz progress.', 'GAMIFICATION_ERROR');
    }
  });

  // 2. Server-authoritative learning activity & bounded XP award
  app.post('/api/gamification/activity', async (req, res) => {
    const admin = getFirebaseAdmin();
    if (!admin) {
      sendApiError(
        res,
        503,
        'Server gamification service is not configured yet. Configure FIREBASE_SERVICE_ACCOUNT_JSON on the server to enable XP and leaderboard updates.',
        'ADMIN_NOT_CONFIGURED'
      );
      return;
    }

    const decoded = await verifyAdminBearerToken(req.headers.authorization);
    if (!decoded) {
      sendApiError(res, 401, 'Please sign in again to record activity.', 'UNAUTHORIZED', {
        authRequired: true,
      });
      return;
    }

    const parsed = activitySchema.safeParse(req.body);
    if (!parsed.success) {
      sendApiError(res, 400, 'Invalid activity payload.', 'INVALID_ACTIVITY_PAYLOAD');
      return;
    }

    const payload = parsed.data;
    const uid = decoded.uid;
    const cap = ACTIVITY_XP_CAPS[payload.type];
    const safeXp = Math.max(0, Math.min(cap, payload.xpEarned));
    const safeMins = Math.max(0, Math.min(180, payload.studyMinutesAdd));
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const currentWeek = getIsoWeekKey();
    const actId = sanitizeDocId(`act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);

    try {
      const userRef = admin.db.collection('users').doc(uid);
      const actRef = userRef.collection('activities').doc(actId);
      const lbRef = admin.db.collection('leaderboard').doc(uid);

      const result = await admin.db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
          throw Object.assign(new Error('PROFILE_NOT_FOUND'), { code: 'PROFILE_NOT_FOUND' });
        }
        const userData = userSnap.data() || {};
        const nowIso = new Date().toISOString();

        tx.set(actRef, {
          ownerId: uid,
          type: payload.type,
          title: payload.title,
          detail: payload.detail,
          xpEarned: safeXp,
          createdAt: FieldValue.serverTimestamp(),
        });

        let leveledUp = false;
        let levelTitle = getLevelInfo(Number(userData.totalXp || 0)).title;
        let newBadges: string[] = [];
        let updatedUserData = { ...userData };

        if (safeXp > 0 || safeMins > 0) {
          const prevLevel = Math.max(1, Math.min(10, Math.round(Number(userData.level || 1))));
          const totalXp = Math.max(0, Math.min(10000000, Math.round(Number(userData.totalXp || 0)) + safeXp));
          const prevWeekKey = String(userData.weekKey || '');
          const weeklyXp = Math.max(
            0,
            Math.min(1000000, (prevWeekKey === currentWeek ? Math.round(Number(userData.weeklyXp || 0)) : 0) + safeXp)
          );
          const levelInfo = getLevelInfo(totalXp);
          levelTitle = levelInfo.title;
          leveledUp = levelInfo.level > prevLevel;

          const prevLastActive = String(userData.lastActiveDate || '');
          let streakDays = Math.max(0, Math.round(Number(userData.streakDays || 0)));
          if (prevLastActive !== today) {
            streakDays = prevLastActive === yesterday ? streakDays + 1 : 1;
          }
          streakDays = Math.min(3650, streakDays);
          const longestStreak = Math.min(3650, Math.max(Math.round(Number(userData.longestStreak || 0)), streakDays));
          const studyMinutes = Math.min(1000000, Math.round(Number(userData.studyMinutes || 0)) + safeMins);

          const totalQuizzes = Math.round(Number(userData.totalQuizzes || 0));
          const totalQuestions = Math.round(Number(userData.totalQuestions || 0));
          const correctAnswers = Math.round(Number(userData.correctAnswers || 0));
          const existingBadges = Array.isArray(userData.badges) ? userData.badges.map(String) : [];

          newBadges = evaluateBadges({
            existingBadges,
            totalQuizzes,
            totalQuestions,
            longestStreak,
            level: levelInfo.level,
            justScoredPerfect: false,
            distinctSubjectsCount: 0,
            hasSubjectMastery: false,
          });
          const mergedBadges = Array.from(new Set([...existingBadges, ...newBadges])).slice(0, 30);

          const updatedStats = {
            totalXp,
            weeklyXp,
            weekKey: currentWeek,
            level: levelInfo.level,
            streakDays,
            longestStreak,
            lastActiveDate: today,
            studyMinutes,
            badges: mergedBadges,
            updatedAt: FieldValue.serverTimestamp(),
          };
          tx.update(userRef, updatedStats);

          const displayName =
            typeof userData.displayName === 'string' && userData.displayName.trim()
              ? userData.displayName.trim().slice(0, 80)
              : 'Learner';
          const lbAccuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

          tx.set(lbRef, {
            uid,
            displayName,
            level: levelInfo.level,
            totalXp,
            weeklyXp,
            accuracy: lbAccuracy,
            streakDays,
            totalQuizzes,
            visible: Boolean(userData.leaderboardVisible),
            updatedAt: FieldValue.serverTimestamp(),
          });

          updatedUserData = { ...userData, ...updatedStats, updatedAt: nowIso };
        }

        return {
          xpEarned: safeXp,
          leveledUp,
          levelTitle,
          newBadges,
          profile: serializeProfile(uid, updatedUserData),
          activity: {
            id: actId,
            type: payload.type,
            title: payload.title,
            detail: payload.detail,
            xpEarned: safeXp,
            createdAt: nowIso,
          },
        };
      });

      res.json({ success: true, ...result });
    } catch (err) {
      if ((err as { code?: string })?.code === 'PROFILE_NOT_FOUND') {
        sendApiError(res, 404, 'User profile not found. Please sign in again.', 'PROFILE_NOT_FOUND');
        return;
      }
      console.error('[Gamification Activity Error]', err instanceof Error ? err.message : String(err));
      sendApiError(res, 500, 'Could not record learning activity.', 'GAMIFICATION_ERROR');
    }
  });
}

import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateQuizXp,
  getLevelInfo,
  getTodayKey,
} from '../data/gamification';
import {
  SUBJECTS,
  customSubjectToSubjectInfo,
  type SubjectInfo,
} from '../data/subjects';
import { auth, googleProvider } from '../lib/firebase';
import { postJson } from '../lib/apiClient';
import {
  deleteFlashcardSet as fsDeleteFlashcardSet,
  deleteUserDocument as fsDeleteDoc,
  getOrCreateUserProfile,
  loadActivities,
  loadDocumentDetails,
  loadFlashcardSets,
  loadQuizAttempts,
  loadUserDocuments,
  logActivity,
  saveChatMessage,
  saveDocumentSummary,
  saveFlashcardSet as fsSaveFlashcardSet,
  saveStudyDocument,
  updateFlashcardSetCards as fsUpdateFlashcardSetCards,
  updateProfilePreferences as fsUpdatePrefs,
  wipeUserCloudData,
} from '../lib/firestoreStore';
import {
  deleteCustomSubject as fsDeleteCustomSubject,
  deleteReminder as fsDeleteReminder,
  loadAnswerEvaluations,
  loadCustomSubjects,
  loadReminders,
  loadStudyPlans,
  saveCustomSubject as fsSaveCustomSubject,
  saveReminder as fsSaveReminder,
  saveStudyPlan as fsSaveStudyPlan,
} from '../lib/extendedStore';
import {
  computeNextOccurrence,
  deliverBrowserNotification,
  formatReminderIst,
} from '../lib/reminders';
import type {
  ActivityLog,
  ActivityType,
  AnswerEvaluation,
  ChatMessage,
  CustomSubject,
  DifficultyLevel,
  DocumentSummary,
  FlashcardSet,
  NavSection,
  PendingAuthIntent,
  QuizAttempt,
  ReminderDraft,
  StudyDocument,
  StudyPlan,
  StudyReminder,
  SupportedLanguage,
  ThemePreference,
  UserProfile,
} from '../types/app';

const GUEST_DOCS_KEY = 'studymate_guest_docs_v1';
const SEEN_QUESTIONS_KEY = 'studymate_seen_questions_v1';
const GUEST_CUSTOM_SUBJECTS_KEY = 'studymate_custom_subjects_v1';
const GUEST_REMINDERS_KEY = 'studymate_reminders_v1';

interface LevelUpEvent {
  newLevel: number;
  title: string;
  xpEarned: number;
  newBadges: string[];
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  documents: StudyDocument[];
  activeDocId: string | null;
  setActiveDocId: (id: string | null) => void;
  openDocument: (id: string) => Promise<void>;
  addDocument: (docObj: StudyDocument) => Promise<void>;
  removeDocument: (id: string) => Promise<void>;
  addSummaryToDoc: (docId: string, summary: DocumentSummary) => Promise<void>;
  addMessageToDoc: (docId: string, message: ChatMessage) => Promise<void>;
  quizAttempts: QuizAttempt[];
  flashcardSets: FlashcardSet[];
  activities: ActivityLog[];
  studyPlans: StudyPlan[];
  setStudyPlans: React.Dispatch<React.SetStateAction<StudyPlan[]>>;
  evaluations: AnswerEvaluation[];
  setEvaluations: React.Dispatch<React.SetStateAction<AnswerEvaluation[]>>;
  toggleStudyTask: (planId: string, taskId: string) => Promise<void>;
  recordLearningActivity: (params: {
    type: ActivityType;
    title: string;
    detail: string;
    xpEarned?: number;
    studyMinutesAdd?: number;
  }) => Promise<void>;
  seenQuestions: string[];
  markQuestionsSeen: (questions: string[]) => void;
  recordQuizCompletion: (params: {
    subject: string;
    topic: string;
    difficulty: DifficultyLevel;
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
    isDailyChallenge?: boolean;
    sessionKey?: string;
    throwOnSyncError?: boolean;
  }) => Promise<{ xpEarned: number; leveledUp: boolean; newBadges: string[] }>;
  saveFlashcards: (setObj: FlashcardSet) => Promise<void>;
  updateFlashcardStatus: (setId: string, cardId: string, status: 'new' | 'learned' | 'revision') => Promise<void>;
  removeFlashcardSet: (setId: string) => Promise<void>;
  customSubjects: CustomSubject[];
  allSubjects: SubjectInfo[];
  saveCustomSubject: (subject: CustomSubject, isNew: boolean) => Promise<void>;
  removeCustomSubject: (subjectId: string) => Promise<void>;
  reminders: StudyReminder[];
  remindersLoading: boolean;
  remindersError: string | null;
  reminderDraft: ReminderDraft | null;
  setReminderDraft: (draft: ReminderDraft | null) => void;
  saveReminder: (reminder: StudyReminder, isNew: boolean) => Promise<void>;
  removeReminder: (reminderId: string) => Promise<void>;
  toggleReminderCompleted: (reminderId: string) => Promise<void>;
  toggleReminderEnabled: (reminderId: string) => Promise<void>;
  updatePreferences: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'theme'
        | 'preferredLanguage'
        | 'notificationsEnabled'
        | 'leaderboardVisible'
        | 'selectedSubjects'
        | 'dailyGoalMinutes'
        | 'dailyGoalXp'
      >
    >
  ) => Promise<void>;
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  preferredLanguage: SupportedLanguage;
  setPreferredLanguage: (lang: SupportedLanguage) => void;
  // Auth modal & intent restoration
  authModalOpen: boolean;
  authModalPrompt: string | null;
  pendingIntent: PendingAuthIntent | null;
  openAuthModal: (promptMessage?: string, intent?: PendingAuthIntent) => void;
  closeAuthModal: () => void;
  consumePendingQuestion: () => string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  // Quiz launch shortcut
  quizPreset: { subjectId?: string; topic?: string; difficulty?: DifficultyLevel; docId?: string } | null;
  setQuizPreset: (p: { subjectId?: string; topic?: string; difficulty?: DifficultyLevel; docId?: string } | null) => void;
  // Level up modal
  levelUpEvent: LevelUpEvent | null;
  clearLevelUpEvent: () => void;
  // Toast notification
  toast: string | null;
  showToast: (msg: string) => void;
  // Auth token getter for server routes
  getIdToken: () => Promise<string | null>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

function readGuestDocs(): StudyDocument[] {
  try {
    const raw = localStorage.getItem(GUEST_DOCS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestDocs(docs: StudyDocument[]) {
  try {
    // Store without large embedding arrays to stay safely within localStorage limits
    const compact = docs.slice(0, 8).map((d) => ({
      ...d,
      chunks: d.chunks.slice(0, 60).map(({ id, page, index, text }) => ({ id, page, index, text })),
      messages: d.messages.slice(-20),
    }));
    localStorage.setItem(GUEST_DOCS_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readGuestCustomSubjects(): CustomSubject[] {
  try {
    const raw = localStorage.getItem(GUEST_CUSTOM_SUBJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCustomSubjects(items: CustomSubject[]) {
  try {
    localStorage.setItem(GUEST_CUSTOM_SUBJECTS_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readGuestReminders(): StudyReminder[] {
  try {
    const raw = localStorage.getItem(GUEST_REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r): r is Partial<StudyReminder> => Boolean(r && typeof r === 'object' && r.id && r.title))
      .map((r) => {
        const parsedDate =
          typeof r.scheduledAt === 'string' && !Number.isNaN(new Date(r.scheduledAt).getTime())
            ? new Date(r.scheduledAt)
            : new Date();
        const iso = parsedDate.toISOString();
        const rawDateKey = typeof r.dateKey === 'string' ? r.dateKey.trim() : '';
        const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDateKey) ? rawDateKey : iso.slice(0, 10);
        const rawTimeKey = typeof r.timeKey === 'string' ? r.timeKey.trim() : '';
        const timeKey = /^\d{2}:\d{2}$/.test(rawTimeKey) ? rawTimeKey : '18:00';
        return {
          id: String(r.id),
          title: String(r.title),
          description: typeof r.description === 'string' ? r.description : '',
          category: (r.category || 'Study Session') as StudyReminder['category'],
          scheduledAt: iso,
          dateKey,
          timeKey,
          repeat: (['none', 'daily', 'weekly', 'monthly', 'custom'].includes(String(r.repeat))
            ? r.repeat
            : 'none') as StudyReminder['repeat'],
          ...(typeof r.customIntervalDays === 'number'
            ? { customIntervalDays: Math.max(1, Math.min(365, Math.round(r.customIntervalDays))) }
            : {}),
          enabled: r.enabled !== false,
          completed: Boolean(r.completed),
          ...(typeof r.lastNotifiedFor === 'string' && r.lastNotifiedFor
            ? { lastNotifiedFor: r.lastNotifiedFor }
            : {}),
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : iso,
          updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : iso,
        };
      });
  } catch {
    return [];
  }
}

function writeGuestReminders(items: StudyReminder[]) {
  try {
    localStorage.setItem(GUEST_REMINDERS_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [documents, setDocuments] = useState<StudyDocument[]>(() => readGuestDocs());
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [evaluations, setEvaluations] = useState<AnswerEvaluation[]>([]);
  const [customSubjects, setCustomSubjects] = useState<CustomSubject[]>(() => readGuestCustomSubjects());
  const [reminders, setReminders] = useState<StudyReminder[]>(() => readGuestReminders());
  const [remindersLoading, setRemindersLoading] = useState<boolean>(false);
  const [remindersError, setRemindersError] = useState<string | null>(null);
  const [reminderDraft, setReminderDraft] = useState<ReminderDraft | null>(null);
  const notifiedKeysRef = useRef<Set<string>>(new Set());
  const [seenQuestions, setSeenQuestions] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEEN_QUESTIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [rewardedSessions, setRewardedSessions] = useState<Set<string>>(new Set());
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem('studymate_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'system';
  });
  const [preferredLanguage, setPreferredLanguageState] = useState<SupportedLanguage>('English');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalPrompt, setAuthModalPrompt] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<PendingAuthIntent | null>(null);
  const [quizPreset, setQuizPreset] = useState<AppContextValue['quizPreset']>(null);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  // Apply Tailwind class-based dark theme cleanly
  useEffect(() => {
    const apply = () => {
      const isDark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', isDark);
    };
    apply();
    try {
      localStorage.setItem('studymate_theme', theme);
    } catch {
      // ignore
    }
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  const setTheme = useCallback(
    (t: ThemePreference) => {
      setThemeState(t);
      if (user && profile) {
        void fsUpdatePrefs(user.uid, { theme: t }, profile).catch(() => {});
        setProfile((p) => (p ? { ...p, theme: t } : p));
      }
    },
    [user, profile]
  );

  const setPreferredLanguage = useCallback(
    (lang: SupportedLanguage) => {
      setPreferredLanguageState(lang);
      if (user && profile) {
        void fsUpdatePrefs(user.uid, { preferredLanguage: lang }, profile).catch(() => {});
        setProfile((p) => (p ? { ...p, preferredLanguage: lang } : p));
      }
    },
    [user, profile]
  );

  const hydrateUserData = useCallback(async (fbUser: User) => {
    try {
      const p = await getOrCreateUserProfile(
        fbUser.uid,
        fbUser.email || '',
        fbUser.displayName || fbUser.email?.split('@')[0] || 'Learner'
      );
      setProfile(p);
      setThemeState(p.theme);
      setPreferredLanguageState(p.preferredLanguage);

      setRemindersLoading(true);
      setRemindersError(null);
      let remindersLoadFailed = false;
      const [cloudDocs, attempts, cards, acts, plans, evals, cloudSubjects, cloudReminders] = await Promise.all([
        loadUserDocuments(fbUser.uid).catch(() => []),
        loadQuizAttempts(fbUser.uid).catch(() => []),
        loadFlashcardSets(fbUser.uid).catch(() => []),
        loadActivities(fbUser.uid).catch(() => []),
        loadStudyPlans(fbUser.uid).catch(() => []),
        loadAnswerEvaluations(fbUser.uid).catch(() => []),
        loadCustomSubjects(fbUser.uid).catch(() => []),
        loadReminders(fbUser.uid).catch((err) => {
          remindersLoadFailed = true;
          console.error('Failed to load reminders from Firestore:', err);
          setRemindersError(
            'Could not load reminders from Firestore. Showing any locally saved reminders.'
          );
          return [] as StudyReminder[];
        }),
      ]);
      if (!remindersLoadFailed) setRemindersError(null);

      // Merge any guest documents into cloud so guest context is NEVER lost on sign-in
      const guestDocs = readGuestDocs();
      const cloudHashes = new Set(cloudDocs.map((d) => d.docHash));
      const mergedDocs: StudyDocument[] = [...cloudDocs];

      for (const gd of guestDocs) {
        if (!cloudHashes.has(gd.docHash)) {
          const synced: StudyDocument = { ...gd, syncedToCloud: true };
          mergedDocs.unshift(synced);
          void saveStudyDocument(fbUser.uid, synced).catch(() => {});
        } else {
          // Keep in-memory chunks/summaries if already open in guest mode
          const matchIdx = mergedDocs.findIndex((cd) => cd.docHash === gd.docHash);
          if (matchIdx >= 0 && mergedDocs[matchIdx].chunks.length === 0 && gd.chunks.length > 0) {
            mergedDocs[matchIdx] = { ...mergedDocs[matchIdx], chunks: gd.chunks };
          }
        }
      }

      // Merge any guest custom subjects into cloud so local work isn't lost on sign-in
      const guestSubjects = readGuestCustomSubjects();
      const cloudSubIds = new Set(cloudSubjects.map((s) => s.id));
      const mergedSubjects: CustomSubject[] = [...cloudSubjects];
      const unsyncedGuestSubjects: CustomSubject[] = [];
      for (const gs of guestSubjects) {
        if (!cloudSubIds.has(gs.id)) {
          try {
            await fsSaveCustomSubject(fbUser.uid, gs, true);
            mergedSubjects.unshift(gs);
          } catch {
            unsyncedGuestSubjects.push(gs);
          }
        }
      }
      if (guestSubjects.length > 0) {
        try {
          if (unsyncedGuestSubjects.length === 0) {
            localStorage.removeItem(GUEST_CUSTOM_SUBJECTS_KEY);
          } else {
            writeGuestCustomSubjects(unsyncedGuestSubjects);
          }
        } catch {
          // ignore
        }
      }

      // Merge any guest reminders into Firestore safely (only add to cloud state after write succeeds)
      const guestReminders = readGuestReminders();
      const cloudRemIds = new Set(cloudReminders.map((r) => r.id));
      const mergedReminders: StudyReminder[] = [...cloudReminders];
      const unsyncedGuestReminders: StudyReminder[] = [];
      for (const gr of guestReminders) {
        if (!cloudRemIds.has(gr.id)) {
          try {
            await fsSaveReminder(fbUser.uid, gr, true);
            mergedReminders.push(gr);
          } catch {
            unsyncedGuestReminders.push(gr);
          }
        }
      }
      mergedReminders.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
      if (guestReminders.length > 0) {
        try {
          if (unsyncedGuestReminders.length === 0) {
            localStorage.removeItem(GUEST_REMINDERS_KEY);
          } else {
            writeGuestReminders(unsyncedGuestReminders);
          }
        } catch {
          // ignore
        }
      }

      setDocuments(mergedDocs);
      setQuizAttempts(attempts);
      setFlashcardSets(cards);
      setActivities(acts);
      setStudyPlans(plans);
      setEvaluations(evals);
      setCustomSubjects(mergedSubjects);
      setReminders(mergedReminders);
      setRemindersLoading(false);
    } catch (err) {
      console.error('Failed to hydrate user data:', err);
      setRemindersLoading(false);
    }
  }, []);

  // Complete a Google redirect sign-in (mobile / installed-PWA fallback)
  // when the browser returns from accounts.google.com. Without this call a
  // redirect sign-in silently appears to do nothing.
  useEffect(() => {
    let cancelled = false;
    getRedirectResult(auth)
      .then((result) => {
        if (cancelled || !result?.user) return;
        try {
          const saved = sessionStorage.getItem('studymate_pending_auth_intent');
          if (saved) {
            setPendingIntent(JSON.parse(saved) as PendingAuthIntent);
            sessionStorage.removeItem('studymate_pending_auth_intent');
          }
        } catch {
          /* ignore malformed saved intent */
        }
        setAuthModalOpen(false);
        showToast('Signed in successfully.');
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('[Firebase Auth] Redirect sign-in failed:', err);
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        setAuthModalPrompt(
          code.includes('unauthorized-domain')
            ? `Google sign-in is blocked: add "${window.location.hostname}" in Firebase Console → Authentication → Settings → Authorized domains, then try again.`
            : 'Google sign-in could not be completed. Please try again.'
        );
        setAuthModalOpen(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        await hydrateUserData(fbUser);
      } else {
        setProfile(null);
        setQuizAttempts([]);
        setFlashcardSets([]);
        setActivities([]);
        setStudyPlans([]);
        setEvaluations([]);
        setDocuments(readGuestDocs());
        setCustomSubjects(readGuestCustomSubjects());
        setReminders(readGuestReminders());
        setRemindersError(null);
        setRemindersLoading(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [hydrateUserData]);

  // Restore pending intent right after sign-in
  useEffect(() => {
    if (user && pendingIntent && authReady) {
      if (pendingIntent.view) setActiveNav(pendingIntent.view);
      if (pendingIntent.docId) setActiveDocId(pendingIntent.docId);
      setAuthModalOpen(false);
    }
  }, [user, pendingIntent, authReady]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    await hydrateUserData(user);
  }, [user, hydrateUserData]);

  const openDocument = useCallback(
    async (id: string) => {
      setActiveDocId(id);
      const target = documents.find((d) => d.id === id);
      if (user && target && target.syncedToCloud && target.chunks.length === 0) {
        try {
          const details = await loadDocumentDetails(user.uid, id);
          setDocuments((prev) =>
            prev.map((d) =>
              d.id === id
                ? {
                    ...d,
                    chunks: details.chunks.length ? details.chunks : d.chunks,
                    summaries: details.summaries.length ? details.summaries : d.summaries,
                    messages: details.messages.length ? details.messages : d.messages,
                  }
                : d
            )
          );
        } catch (err) {
          console.error('Failed to load document details:', err);
        }
      }
    },
    [documents, user]
  );

  const addDocument = useCallback(
    async (docObj: StudyDocument) => {
      const nextDoc: StudyDocument = { ...docObj, syncedToCloud: Boolean(user) };
      setDocuments((prev) => {
        const updated = [nextDoc, ...prev.filter((d) => d.docHash !== nextDoc.docHash)];
        if (!user) writeGuestDocs(updated);
        return updated;
      });
      setActiveDocId(nextDoc.id);
      if (user) {
        try {
          await saveStudyDocument(user.uid, nextDoc);
          await logActivity(user.uid, {
            id: `act-${Date.now()}`,
            type: 'document',
            title: `Uploaded ${nextDoc.title}`,
            detail: `${nextDoc.pageCount} pages processed${nextDoc.hasOcr ? ' with OCR' : ''}`,
            xpEarned: 0,
            createdAt: new Date().toISOString(),
          });
          setActivities((prev) => [
            {
              id: `act-${Date.now()}`,
              type: 'document',
              title: `Uploaded ${nextDoc.title}`,
              detail: `${nextDoc.pageCount} pages processed${nextDoc.hasOcr ? ' with OCR' : ''}`,
              xpEarned: 0,
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ]);
        } catch (err) {
          console.error('Cloud doc save error:', err);
          setDocuments((prev) =>
            prev.map((d) => (d.id === nextDoc.id ? { ...d, syncedToCloud: false } : d))
          );
          showToast('Document opened locally, but cloud sync failed.');
        }
      }
    },
    [user, showToast]
  );

  const removeDocument = useCallback(
    async (id: string) => {
      setDocuments((prev) => {
        const next = prev.filter((d) => d.id !== id);
        if (!user) writeGuestDocs(next);
        return next;
      });
      setActiveDocId((prev) => (prev === id ? null : prev));
      if (user) {
        await fsDeleteDoc(user.uid, id).catch(() => {});
      }
      showToast('Document removed.');
    },
    [user, showToast]
  );

  const addSummaryToDoc = useCallback(
    async (docId: string, summary: DocumentSummary) => {
      setDocuments((prev) => {
        const next = prev.map((d) => {
          if (d.id !== docId) return d;
          const filtered = d.summaries.filter(
            (s) => !(s.mode === summary.mode && s.language === summary.language)
          );
          return { ...d, summaries: [summary, ...filtered] };
        });
        if (!user) writeGuestDocs(next);
        return next;
      });
      if (user) {
        await saveDocumentSummary(user.uid, docId, summary).catch(() => {});
      }
    },
    [user]
  );

  const addMessageToDoc = useCallback(
    async (docId: string, message: ChatMessage) => {
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, messages: [...d.messages, message] } : d))
      );
      if (user) {
        await saveChatMessage(user.uid, docId, message).catch(() => {});
      }
    },
    [user]
  );

  const markQuestionsSeen = useCallback((questions: string[]) => {
    setSeenQuestions((prev) => {
      const merged = Array.from(new Set([...questions, ...prev])).slice(0, 120);
      try {
        localStorage.setItem(SEEN_QUESTIONS_KEY, JSON.stringify(merged));
      } catch {
        // ignore
      }
      return merged;
    });
  }, []);

  const recordQuizCompletion: AppContextValue['recordQuizCompletion'] = useCallback(
    async (params) => {
      const today = getTodayKey();
      const isAlreadyRewarded = params.sessionKey ? rewardedSessions.has(params.sessionKey) : false;
      const isFirstActivityToday = profile ? profile.lastActiveDate !== today : true;

      const xpBreakdown = calculateQuizXp({
        difficulty: params.difficulty,
        correctCount: params.correctCount,
        totalQuestions: params.totalQuestions,
        isFirstActivityToday,
        alreadyRewardedSession: isAlreadyRewarded,
      });

      const markRewarded = () => {
        if (params.sessionKey && !isAlreadyRewarded) {
          setRewardedSessions((prev) => new Set(prev).add(params.sessionKey!));
        }
      };

      const accuracy =
        params.totalQuestions > 0 ? Math.round((params.correctCount / params.totalQuestions) * 100) : 0;

      const isDaily = Boolean(params.isDailyChallenge);
      // Prevent duplicate daily challenge submissions for the same UTC date
      if (isDaily && quizAttempts.some((a) => a.isDailyChallenge && a.challengeDate === today)) {
        return { xpEarned: 0, leveledUp: false, newBadges: [] };
      }

      const attemptId = isDaily ? `daily-${today}` : `quiz-${Date.now()}`;
      const attempt: QuizAttempt = {
        id: attemptId,
        subject: params.subject,
        topic: params.topic,
        difficulty: params.difficulty,
        totalQuestions: params.totalQuestions,
        correctCount: params.correctCount,
        accuracy,
        xpEarned: xpBreakdown.total,
        durationSeconds: Math.max(1, params.durationSeconds),
        isDailyChallenge: isDaily,
        challengeDate: today,
        createdAt: new Date().toISOString(),
      };

      const nextAttempts = [attempt, ...quizAttempts];

      if (!user || !profile) {
        setQuizAttempts(nextAttempts);
        markRewarded();
        return { xpEarned: xpBreakdown.total, leveledUp: false, newBadges: [] };
      }

      // Authenticated users record quiz completion strictly through the server-authoritative
      // Firebase Admin SDK endpoint (prevents client-side XP/level/streak/badge/leaderboard tampering
      // and handles Daily Challenge retries idempotently).
      try {
        const idToken = await user.getIdToken();
        const safeTotal = Math.max(1, Math.min(50, Math.round(params.totalQuestions)));
        const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(params.correctCount)));
        const resp = await postJson<{
          alreadyRecorded?: boolean;
          xpEarned: number;
          leveledUp: boolean;
          levelTitle?: string;
          newBadges: string[];
          profile: UserProfile;
          attempt: QuizAttempt;
          activity: ActivityLog | null;
        }>(
          '/api/gamification/quiz-complete',
          {
            subject: params.subject.slice(0, 120),
            topic: params.topic.slice(0, 160),
            difficulty: params.difficulty,
            totalQuestions: safeTotal,
            correctCount: safeCorrect,
            durationSeconds: Math.max(1, Math.min(14400, Math.round(params.durationSeconds))),
            isDailyChallenge: isDaily,
            ...(params.sessionKey ? { sessionKey: params.sessionKey.slice(0, 120) } : {}),
          },
          { headers: { Authorization: `Bearer ${idToken}` } }
        );

        markRewarded();
        setProfile(resp.profile);
        setQuizAttempts((prev) => [resp.attempt, ...prev.filter((a) => a.id !== resp.attempt.id)]);
        if (resp.activity) {
          setActivities((prev) => [resp.activity!, ...prev.filter((a) => a.id !== resp.activity!.id)]);
        }
        if (resp.leveledUp || (resp.newBadges && resp.newBadges.length > 0)) {
          setLevelUpEvent({
            newLevel: resp.profile.level,
            title: resp.levelTitle || getLevelInfo(resp.profile.totalXp).title,
            xpEarned: resp.xpEarned,
            newBadges: resp.newBadges || [],
          });
        }
        return {
          xpEarned: resp.xpEarned,
          leveledUp: resp.leveledUp,
          newBadges: resp.newBadges || [],
        };
      } catch (err) {
        console.error('Server quiz sync failed:', err);
        if (params.throwOnSyncError) {
          throw err;
        }
        showToast('Could not sync quiz XP to server right now.');
        return { xpEarned: 0, leveledUp: false, newBadges: [] };
      }
    },
    [user, profile, quizAttempts, rewardedSessions, showToast]
  );

  const recordLearningActivity: AppContextValue['recordLearningActivity'] = useCallback(
    async ({ type, title, detail, xpEarned = 0, studyMinutesAdd = 0 }) => {
      const safeXp = Math.max(0, Math.min(200, Math.round(xpEarned)));
      const safeMins = Math.max(0, Math.min(180, Math.round(studyMinutesAdd)));
      const localAct: ActivityLog = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type,
        title: title.slice(0, 180),
        detail: detail.slice(0, 300),
        xpEarned: user ? 0 : safeXp,
        createdAt: new Date().toISOString(),
      };

      if (!user || !profile) {
        setActivities((prev) => [localAct, ...prev]);
        return;
      }

      try {
        const idToken = await user.getIdToken();
        const resp = await postJson<{
          xpEarned: number;
          leveledUp: boolean;
          levelTitle?: string;
          newBadges: string[];
          profile: UserProfile;
          activity: ActivityLog;
        }>(
          '/api/gamification/activity',
          {
            type,
            title: title.slice(0, 180),
            detail: detail.slice(0, 300),
            xpEarned: safeXp,
            studyMinutesAdd: safeMins,
          },
          { headers: { Authorization: `Bearer ${idToken}` } }
        );
        setProfile(resp.profile);
        setActivities((prev) => [resp.activity, ...prev.filter((a) => a.id !== resp.activity.id)]);
        if (resp.leveledUp || (resp.newBadges && resp.newBadges.length > 0)) {
          setLevelUpEvent({
            newLevel: resp.profile.level,
            title: resp.levelTitle || getLevelInfo(resp.profile.totalXp).title,
            xpEarned: resp.xpEarned,
            newBadges: resp.newBadges || [],
          });
        }
      } catch (err) {
        console.error('Activity server sync failed:', err);
        // Fall back to a zero-XP activity log entry when server gamification is unavailable
        await logActivity(user.uid, { ...localAct, xpEarned: 0 }).catch(() => {});
        setActivities((prev) => [{ ...localAct, xpEarned: 0 }, ...prev]);
      }
    },
    [user, profile]
  );

  const toggleStudyTask = useCallback(
    async (planId: string, taskId: string) => {
      const targetPlan = studyPlans.find((p) => p.id === planId);
      if (!targetPlan) return;
      const targetTask = targetPlan.tasks.find((t) => t.id === taskId);
      if (!targetTask) return;
      const nowCompleted = !targetTask.completed;
      const updatedPlan: StudyPlan = {
        ...targetPlan,
        tasks: targetPlan.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: nowCompleted } : t
        ),
        updatedAt: new Date().toISOString(),
      };
      setStudyPlans((prev) => prev.map((p) => (p.id === planId ? updatedPlan : p)));
      if (user) {
        try {
          await fsSaveStudyPlan(user.uid, updatedPlan, false);
        } catch {
          showToast('Task updated locally, but syncing to your account failed.');
        }
      }
      if (nowCompleted) {
        await recordLearningActivity({
          type: 'planner',
          title: `Completed: ${targetTask.topic}`,
          detail: `${targetTask.subject} · ${targetTask.durationMinutes} min ${targetTask.taskType}`,
          xpEarned: 15,
          studyMinutesAdd: targetTask.durationMinutes,
        });
        showToast(`Task completed! +15 XP`);
      }
    },
    [studyPlans, user, recordLearningActivity, showToast]
  );

  const saveFlashcards = useCallback(
    async (setObj: FlashcardSet) => {
      setFlashcardSets((prev) => [setObj, ...prev.filter((s) => s.id !== setObj.id)]);
      if (user) {
        try {
          await fsSaveFlashcardSet(user.uid, setObj);
        } catch {
          showToast('Deck created locally, but saving to your account failed.');
          return;
        }
        await logActivity(user.uid, {
          id: `act-${Date.now()}`,
          type: 'flashcard',
          title: `Created Flashcards: ${setObj.title}`,
          detail: `${setObj.cards.length} cards ready to practice`,
          xpEarned: 0,
          createdAt: new Date().toISOString(),
        }).catch(() => {});
      }
      showToast('Flashcard deck saved.');
    },
    [user, showToast]
  );

  const updateFlashcardStatus = useCallback(
    async (setId: string, cardId: string, status: 'new' | 'learned' | 'revision') => {
      let updatedCards: FlashcardSet['cards'] = [];
      setFlashcardSets((prev) =>
        prev.map((s) => {
          if (s.id !== setId) return s;
          const cards = s.cards.map((c) => (c.id === cardId ? { ...c, status } : c));
          updatedCards = cards;
          return {
            ...s,
            cards,
            learnedCount: cards.filter((c) => c.status === 'learned').length,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      if (user && updatedCards.length > 0) {
        try {
          await fsUpdateFlashcardSetCards(user.uid, setId, updatedCards);
        } catch {
          showToast('Progress updated locally, but syncing to your account failed.');
        }
      }
    },
    [user, showToast]
  );

  const removeFlashcardSet = useCallback(
    async (setId: string) => {
      if (user) {
        try {
          await fsDeleteFlashcardSet(user.uid, setId);
        } catch {
          showToast('Unable to delete flashcard set from your account.');
          return;
        }
      }
      setFlashcardSets((prev) => prev.filter((s) => s.id !== setId));
      showToast('Flashcard set deleted.');
    },
    [user, showToast]
  );

  const allSubjects = useMemo<SubjectInfo[]>(
    () => [...customSubjects.map(customSubjectToSubjectInfo), ...SUBJECTS],
    [customSubjects]
  );

  const saveCustomSubject = useCallback(
    async (subject: CustomSubject, isNew: boolean) => {
      if (user) {
        await fsSaveCustomSubject(user.uid, subject, isNew);
      }
      setCustomSubjects((prev) => {
        const next = isNew
          ? [subject, ...prev.filter((s) => s.id !== subject.id)]
          : prev.map((s) => (s.id === subject.id ? subject : s));
        if (!user) writeGuestCustomSubjects(next);
        return next;
      });
      showToast(
        isNew
          ? user
            ? 'Custom subject saved to Firestore.'
            : 'Custom subject saved to local storage.'
          : user
            ? 'Subject updated in Firestore.'
            : 'Subject updated in local storage.'
      );
    },
    [user, showToast]
  );

  const removeCustomSubject = useCallback(
    async (subjectId: string) => {
      if (user) {
        await fsDeleteCustomSubject(user.uid, subjectId);
      }
      setCustomSubjects((prev) => {
        const next = prev.filter((s) => s.id !== subjectId);
        if (!user) writeGuestCustomSubjects(next);
        return next;
      });
      if (user && profile && profile.selectedSubjects.includes(subjectId)) {
        const cleaned = profile.selectedSubjects.filter((id) => id !== subjectId);
        setProfile({ ...profile, selectedSubjects: cleaned });
        void fsUpdatePrefs(user.uid, { selectedSubjects: cleaned }, profile).catch(() => {});
      }
      showToast('Custom subject deleted.');
    },
    [user, profile, showToast]
  );

  const saveReminder = useCallback(
    async (reminder: StudyReminder, isNew: boolean) => {
      if (user) {
        await fsSaveReminder(user.uid, reminder, isNew);
      }
      // Allow re-notification if the user edited the scheduled time
      if (!isNew) {
        for (const k of Array.from(notifiedKeysRef.current)) {
          if (k.startsWith(`${reminder.id}:`) && k !== `${reminder.id}:${reminder.scheduledAt}`) {
            notifiedKeysRef.current.delete(k);
          }
        }
      }
      setReminders((prev) => {
        const next = (
          isNew
            ? [reminder, ...prev.filter((r) => r.id !== reminder.id)]
            : prev.map((r) => (r.id === reminder.id ? reminder : r))
        ).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
        if (!user) writeGuestReminders(next);
        return next;
      });
      showToast(
        isNew
          ? user
            ? 'Reminder saved to Firestore.'
            : 'Reminder saved locally.'
          : user
            ? 'Reminder updated in Firestore.'
            : 'Reminder updated locally.'
      );
    },
    [user, showToast]
  );

  const removeReminder = useCallback(
    async (reminderId: string) => {
      if (user) {
        await fsDeleteReminder(user.uid, reminderId);
      }
      for (const k of Array.from(notifiedKeysRef.current)) {
        if (k.startsWith(`${reminderId}:`)) notifiedKeysRef.current.delete(k);
      }
      setReminders((prev) => {
        const next = prev.filter((r) => r.id !== reminderId);
        if (!user) writeGuestReminders(next);
        return next;
      });
      showToast('Reminder deleted.');
    },
    [user, showToast]
  );

  const toggleReminderCompleted = useCallback(
    async (reminderId: string) => {
      const target = reminders.find((r) => r.id === reminderId);
      if (!target) return;
      const updated: StudyReminder = {
        ...target,
        completed: !target.completed,
        updatedAt: new Date().toISOString(),
      };
      if (user) {
        await fsSaveReminder(user.uid, updated, false);
      }
      setReminders((prev) => {
        const next = prev.map((r) => (r.id === reminderId ? updated : r));
        if (!user) writeGuestReminders(next);
        return next;
      });
      showToast(updated.completed ? 'Reminder marked completed.' : 'Reminder reopened.');
    },
    [reminders, user, showToast]
  );

  const toggleReminderEnabled = useCallback(
    async (reminderId: string) => {
      const target = reminders.find((r) => r.id === reminderId);
      if (!target) return;
      const updated: StudyReminder = {
        ...target,
        enabled: !target.enabled,
        updatedAt: new Date().toISOString(),
      };
      if (user) {
        await fsSaveReminder(user.uid, updated, false);
      }
      setReminders((prev) => {
        const next = prev.map((r) => (r.id === reminderId ? updated : r));
        if (!user) writeGuestReminders(next);
        return next;
      });
      showToast(updated.enabled ? 'Reminder enabled.' : 'Reminder paused.');
    },
    [reminders, user, showToast]
  );

  // Single centralized scheduler checking due reminders without duplicate delivery
  const remindersRef = useRef<StudyReminder[]>(reminders);
  useEffect(() => {
    remindersRef.current = reminders;
  }, [reminders]);

  useEffect(() => {
    let active = true;
    let nextTimeout: ReturnType<typeof setTimeout> | null = null;

    const checkDueReminders = async () => {
      if (!active) return;
      const nowMs = Date.now();
      const due = remindersRef.current.filter((r) => {
        if (!r.enabled || r.completed) return false;
        const ms = new Date(r.scheduledAt).getTime();
        if (Number.isNaN(ms) || ms > nowMs) return false;
        const dedupeKey = `${r.id}:${r.scheduledAt}`;
        if (notifiedKeysRef.current.has(dedupeKey)) return false;
        if (r.lastNotifiedFor === r.scheduledAt) return false;
        return true;
      });

      for (const r of due) {
        const occurrenceIso = r.scheduledAt;
        const dedupeKey = `${r.id}:${occurrenceIso}`;
        notifiedKeysRef.current.add(dedupeKey);

        const bodyText =
          r.description.trim() ||
          `${r.category} · Scheduled for ${formatReminderIst(occurrenceIso)}`;

        void deliverBrowserNotification({
          title: `StudyMate: ${r.title}`,
          body: bodyText,
          tag: dedupeKey,
        });
        showToast(`Reminder: ${r.title}`);

        const nextOcc = computeNextOccurrence(r, nowMs);
        const updated: StudyReminder = nextOcc
          ? {
              ...r,
              scheduledAt: nextOcc.scheduledAt,
              dateKey: nextOcc.dateKey,
              timeKey: nextOcc.timeKey,
              lastNotifiedFor: occurrenceIso,
              updatedAt: new Date().toISOString(),
            }
          : {
              ...r,
              lastNotifiedFor: occurrenceIso,
              updatedAt: new Date().toISOString(),
            };

        setReminders((prev) => {
          const nextList = prev
            .map((item) => (item.id === r.id ? updated : item))
            .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
          if (!user) writeGuestReminders(nextList);
          return nextList;
        });

        if (user) {
          try {
            await fsSaveReminder(user.uid, updated, false);
          } catch {
            // Keep dedupe key in memory so we don't spam notifications even if sync hiccups
          }
        }
      }

      // Schedule a precise wake-up timeout for the soonest upcoming reminder within 1 hour
      if (nextTimeout) {
        clearTimeout(nextTimeout);
        nextTimeout = null;
      }
      const futureMs = remindersRef.current
        .filter((r) => r.enabled && !r.completed)
        .map((r) => new Date(r.scheduledAt).getTime())
        .filter((ms) => !Number.isNaN(ms) && ms > Date.now())
        .sort((a, b) => a - b)[0];

      if (futureMs && futureMs - Date.now() < 60 * 60 * 1000) {
        const delay = Math.max(1000, futureMs - Date.now() + 250);
        nextTimeout = setTimeout(() => {
          void checkDueReminders();
        }, delay);
      }
    };

    void checkDueReminders();
    const intervalId = setInterval(() => {
      void checkDueReminders();
    }, 15_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkDueReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      clearInterval(intervalId);
      if (nextTimeout) clearTimeout(nextTimeout);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [reminders, user, showToast]);

  const updatePreferences: AppContextValue['updatePreferences'] = useCallback(
    async (updates) => {
      if (updates.theme) setThemeState(updates.theme);
      if (updates.preferredLanguage) setPreferredLanguageState(updates.preferredLanguage);
      if (user && profile) {
        const prevProfile = profile;
        const nextProfile = { ...profile, ...updates };
        setProfile(nextProfile);
        try {
          await fsUpdatePrefs(user.uid, updates, prevProfile);
          showToast('Preferences saved.');
        } catch (err) {
          setProfile(prevProfile);
          throw err;
        }
      }
    },
    [user, profile, showToast]
  );

  const openAuthModal = useCallback((promptMessage?: string, intent?: PendingAuthIntent) => {
    setAuthModalPrompt(promptMessage || null);
    if (intent) setPendingIntent(intent);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalPrompt(null);
  }, []);

  const consumePendingQuestion = useCallback(() => {
    if (!pendingIntent?.pendingQuestion) return null;
    const q = pendingIntent.pendingQuestion;
    setPendingIntent(null);
    return q;
  }, [pendingIntent]);

  const signInWithGoogle = useCallback(async () => {
    // Popups are unreliable in installed PWAs and many mobile / in-app
    // browsers, so use a full-page redirect there. Desktop keeps the popup,
    // with redirect as an automatic fallback if the popup is blocked.
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent);
    const startRedirect = async () => {
      try {
        if (pendingIntent) {
          sessionStorage.setItem(
            'studymate_pending_auth_intent',
            JSON.stringify(pendingIntent)
          );
        }
      } catch {
        /* sessionStorage may be unavailable; sign-in still proceeds */
      }
      await signInWithRedirect(auth, googleProvider);
    };
    // Popup first on every device: redirect results get dropped by mobile
    // Chrome storage partitioning even with a same-origin authDomain.
    // Installed PWAs cannot open popups reliably, so they keep redirect.
    if (isStandalone) {
      await startRedirect();
      return;
    }
    void isMobile;
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.');
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const popupUnusable = [
        'auth/popup-blocked',
        'auth/operation-not-supported-in-this-environment',
        'auth/web-storage-unsupported',
        'auth/cancelled-popup-request',
      ].some((c) => code.includes(c));
      if (popupUnusable) {
        await startRedirect();
        return;
      }
      throw err;
    }
  }, [showToast, pendingIntent]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast('Welcome back!');
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateFirebaseAuthProfile(cred.user, { displayName: name.trim() });
      }
      await hydrateUserData(cred.user);
      showToast('Account created and ready!');
    },
    [hydrateUserData, showToast]
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logOut = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out.');
  }, [showToast]);

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    await wipeUserCloudData(user.uid);
    await deleteUser(user);
    showToast('Account deleted.');
  }, [user, showToast]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        profile,
        activeNav,
        setActiveNav,
        documents,
        activeDocId,
        setActiveDocId,
        openDocument,
        addDocument,
        removeDocument,
        addSummaryToDoc,
        addMessageToDoc,
        quizAttempts,
        flashcardSets,
        activities,
        studyPlans,
        setStudyPlans,
        evaluations,
        setEvaluations,
        toggleStudyTask,
        recordLearningActivity,
        seenQuestions,
        markQuestionsSeen,
        recordQuizCompletion,
        saveFlashcards,
        updateFlashcardStatus,
        removeFlashcardSet,
        customSubjects,
        allSubjects,
        saveCustomSubject,
        removeCustomSubject,
        reminders,
        remindersLoading,
        remindersError,
        reminderDraft,
        setReminderDraft,
        saveReminder,
        removeReminder,
        toggleReminderCompleted,
        toggleReminderEnabled,
        updatePreferences,
        theme,
        setTheme,
        preferredLanguage,
        setPreferredLanguage,
        authModalOpen,
        authModalPrompt,
        pendingIntent,
        openAuthModal,
        closeAuthModal,
        consumePendingQuestion,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        logOut,
        deleteAccount,
        quizPreset,
        setQuizPreset,
        levelUpEvent,
        clearLevelUpEvent: () => setLevelUpEvent(null),
        toast,
        showToast,
        getIdToken,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

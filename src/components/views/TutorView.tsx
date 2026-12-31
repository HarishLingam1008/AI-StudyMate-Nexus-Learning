import {
  Download,
  GraduationCap,
  MessageSquarePlus,
  Send,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ApiClientError, postJson } from '../../lib/apiClient';
import {
  deleteTutorThread,
  loadTutorThreads,
  saveTutorThread,
} from '../../lib/extendedStore';
import { exportMarkdownToPdf } from '../../lib/pdfExporter';
import type { SupportedLanguage, TutorMessage, TutorThread } from '../../types/app';
import { AIThinkingPanel } from '../companion/AIThinkingPanel';
import { StudyCompanionAvatar } from '../companion/StudyCompanion';
import { PageBanner } from '../layout/PageBanner';
import { MarkdownView } from '../MarkdownView';

const LEVELS: Array<'Beginner' | 'Intermediate' | 'Advanced'> = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

const QUICK_PROMPTS = [
  'Explain this concept step by step with an analogy',
  'Give me a worked numerical example',
  'How is this used in real-world engineering?',
  'Summarize key exam points to remember',
];

export const TutorView: React.FC = () => {
  const {
    user,
    allSubjects,
    customSubjects,
    preferredLanguage,
    openAuthModal,
    recordLearningActivity,
    showToast,
  } = useApp();

  const [threads, setThreads] = useState<TutorThread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [subject, setSubject] = useState<string>('Computer Science');
  const [customSubject, setCustomSubject] = useState('');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [language, setLanguage] = useState<SupportedLanguage>(preferredLanguage);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryWait, setRetryWait] = useState(0);
  const [exporting, setExporting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const persistedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setLanguage(preferredLanguage);
  }, [preferredLanguage]);

  useEffect(() => {
    if (!user) {
      setThreads([]);
      setActiveId(null);
      persistedIdsRef.current.clear();
      return;
    }
    let mounted = true;
    setLoadingThreads(true);
    loadTutorThreads(user.uid)
      .then((list) => {
        if (!mounted) return;
        persistedIdsRef.current = new Set(list.map((t) => t.id));
        setThreads(list);
        setActiveId((prev) => prev || list[0]?.id || null);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load saved tutor conversations right now.');
      })
      .finally(() => {
        if (mounted) setLoadingThreads(false);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (retryWait <= 0) return;
    const t = setTimeout(() => setRetryWait((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [retryWait]);

  const activeThread = threads.find((t) => t.id === activeId) || null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, loading]);

  const startNewChat = () => {
    setActiveId(null);
    setError(null);
    setInput('');
  };

  const handleSend = async (overrideText?: string) => {
    const question = (overrideText ?? input).trim();
    if (!question || loading || retryWait > 0) return;
    setError(null);

    const chosenSubject = (customSubject.trim() || subject).slice(0, 120);
    const nowIso = new Date().toISOString();
    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      createdAt: nowIso,
    };

    const workingThread: TutorThread = activeThread
      ? {
          ...activeThread,
          level,
          language,
          messages: [...activeThread.messages, userMsg],
          updatedAt: nowIso,
        }
      : {
          id: `tutor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: question.slice(0, 64),
          subject: chosenSubject,
          level,
          language,
          messages: [userMsg],
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    setThreads((prev) => [workingThread, ...prev.filter((t) => t.id !== workingThread.id)]);
    setActiveId(workingThread.id);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      const historyPayload = (activeThread?.messages || [])
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 3500) }));

      const data = await postJson<{ answer: string }>('/api/tutor', {
        subject: workingThread.subject,
        question,
        level,
        language,
        history: historyPayload,
      });

      const assistantMsg: TutorMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        createdAt: new Date().toISOString(),
      };

      const completedThread: TutorThread = {
        ...workingThread,
        messages: [...workingThread.messages, assistantMsg],
        updatedAt: assistantMsg.createdAt,
      };
      setThreads((prev) => [completedThread, ...prev.filter((t) => t.id !== completedThread.id)]);

      if (user) {
        const shouldCreate = !persistedIdsRef.current.has(completedThread.id);
        try {
          await saveTutorThread(user.uid, completedThread, shouldCreate);
          persistedIdsRef.current.add(completedThread.id);
        } catch {
          setError('Answer generated, but saving this conversation to your account failed.');
        }
      }
      await recordLearningActivity({
        type: 'tutor',
        title: `Tutor: ${completedThread.subject}`,
        detail: `${level} · ${language} · ${question.slice(0, 70)}`,
        xpEarned: 5,
        studyMinutesAdd: 2,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.retryAfterSeconds) {
        setRetryWait(err.retryAfterSeconds);
      }
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteThread = async (id: string) => {
    setError(null);
    const wasPersisted = persistedIdsRef.current.has(id);
    if (user && wasPersisted) {
      try {
        await deleteTutorThread(user.uid, id);
      } catch {
        setError('Unable to delete conversation from your account. Please try again.');
        return;
      }
    }
    persistedIdsRef.current.delete(id);
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (activeId === id) setActiveId(null);
    showToast('Conversation removed.');
  };

  const handleExportPdf = async () => {
    if (!activeThread || activeThread.messages.length === 0) return;
    setExporting(true);
    try {
      const md = activeThread.messages
        .map((m) => `## ${m.role === 'user' ? 'Student Question' : 'AI Tutor Explanation'}\n\n${m.content}`)
        .join('\n\n---\n\n');
      await exportMarkdownToPdf({
        title: activeThread.title,
        subtitle: `${activeThread.subject} · ${activeThread.level} · ${activeThread.language}`,
        fileNameBase: `Tutor_${activeThread.subject}`,
        markdown: md,
      });
      showToast('Tutor notes exported to PDF.');
    } catch {
      showToast('Failed to export PDF.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageBanner
        eyebrow="Interactive Mentoring Studio"
        title="AI Tutor"
        subtitle="Ask any academic question for step-by-step explanations, worked examples, and real-world applications in English or Tamil."
        image="tutor"
        accent="emerald"
        icon={GraduationCap}
        stageScene="tutor"
        actions={
          <>
            {activeThread && activeThread.messages.length > 0 && (
              <button
                onClick={() => void handleExportPdf()}
                disabled={exporting}
                className="btn-banner-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? 'Exporting…' : 'Export PDF'}
              </button>
            )}
            <button
              onClick={startNewChat}
              className="btn-banner-light inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              New Chat
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[270px_1fr]">
        {/* History & Controls Rail */}
        <aside className="space-y-4">
          <div className="surface-3d-static rounded-2xl p-4 space-y-3 ">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Subject</label>
              <select
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (customSubject) setCustomSubject('');
                }}
                disabled={Boolean(activeThread)}
                className="input-3d w-full rounded-xl px-3 py-2 text-sm text-[#11241B] outline-none disabled:opacity-60 dark:text-[#F2EFE7]"
              >
                {customSubjects.length > 0 && (
                  <optgroup label="My Custom Subjects">
                    {allSubjects
                      .filter((s) => s.isCustom)
                      .map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                  </optgroup>
                )}
                <optgroup label="Built-in Subjects">
                  {allSubjects
                    .filter((s) => !s.isCustom)
                    .map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                </optgroup>
              </select>
              {!activeThread && (
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Or type any custom subject…"
                  className="input-3d mt-2 w-full rounded-xl px-3 py-1.5 text-xs text-[#11241B] outline-none dark:text-[#F2EFE7]"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Explanation Level</label>
              <div className="surface-inset grid grid-cols-3 gap-1 rounded-xl p-1">
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setLevel(lv)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                      level === lv
                        ? 'btn-3d-primary'
                        : 'text-[#465E52] hover:text-[#0F5132] dark:text-[#9AB0A5] dark:hover:text-[#F2EFE7]'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="input-3d w-full rounded-xl px-3 py-2 text-xs font-medium text-[#11241B] outline-none dark:text-[#F2EFE7]"
              >
                <option value="English">English</option>
                <option value="Tamil">Tamil (தமிழ்)</option>
                <option value="Simple English">Simple English</option>
              </select>
            </div>
          </div>

          <div className="surface-3d-static rounded-2xl p-4 ">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Conversation History</p>
              <span className="font-mono text-[11px] text-[#71887D] tabular-nums">{threads.length}</span>
            </div>
            {!user && (
              <button
                onClick={() => openAuthModal('Sign in to save your AI Tutor conversations across devices.')}
                className="mb-2 w-full rounded-lg border border-[#0F5132]/20 bg-[#E6F2EC] px-3 py-2 text-left text-xs text-[#0A3B24] dark:border-[#2FB073]/30 dark:bg-[#198754]/16 dark:text-[#86EFAC]"
              >
                Sign in to persist chat history
              </button>
            )}
            {loadingThreads ? (
              <div className="space-y-2 py-2">
                <div className="skeleton-shimmer h-9 rounded-lg" />
                <div className="skeleton-shimmer h-9 rounded-lg" />
              </div>
            ) : threads.length === 0 ? (
              <p className="py-3 text-xs text-[#566E63] dark:text-[#71887D]">
                No conversations yet. Ask your first question!
              </p>
            ) : (
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {threads.map((t) => (
                  <div
                    key={t.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-all ${
                      activeId === t.id
                        ? 'nav-item-3d-active'
                        : 'hover:bg-[#0F5132]/[0.06] dark:hover:bg-[#1E362B]/60 text-[#2D4439] dark:text-[#B9CFC3]'
                    }`}
                  >
                    <button
                      onClick={() => {
                        setActiveId(t.id);
                        setLevel(t.level);
                        setLanguage(t.language);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold">{t.title}</p>
                      <p className="truncate text-[10px] text-[#566E63] dark:text-[#71887D]">
                        {t.subject} · {t.level}
                      </p>
                    </button>
                    <button
                      onClick={() => void handleDeleteThread(t.id)}
                      className="rounded p-1 text-[#71887D] opacity-70 hover:bg-[#FDECEA] hover:text-[#E34234] dark:hover:bg-red-950/40"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="flex min-h-[540px] flex-col surface-3d-static rounded-2xl ">
          <div className="border-b border-[#0F5132]/10 px-5 py-3.5 dark:border-[#78C8A0]/14">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="icon-3d-green flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <GraduationCap className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">
                    {activeThread ? activeThread.title : `New ${customSubject.trim() || subject} Session`}
                  </p>
                  <p className="text-[11px] text-[#566E63] dark:text-[#71887D]">
                    {activeThread ? activeThread.subject : customSubject.trim() || subject} · {level} · {language}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 max-h-[520px]">
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex justify-center">
                  <StudyCompanionAvatar mood="welcome" size="lg" alt="AI Tutor Companion ready to help" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
                  Ask anything, learn step by step
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-[#566E63] dark:text-[#71887D]">
                  Every response includes the core idea, structured steps, a worked example, and a real-world application. Ask follow-ups seamlessly with full conversation memory.
                </p>
                <div className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-1.5 text-xs text-[#2D4439] hover:border-[#198754] hover:text-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#9AB0A5] dark:hover:border-[#146C43]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeThread.messages.map((m) => (
                <div
                  key={m.id}
                  className={`animate-message-in flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm sm:max-w-[82%] ${
                      m.role === 'user'
                        ? 'icon-3d-green text-white'
                        : 'surface-3d-subtle text-[#1F362B] dark:text-[#F2EFE7]'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    ) : (
                      <MarkdownView content={m.content} className="text-sm" />
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="w-full max-w-md">
                  <AIThinkingPanel
                    compact
                    message="Preparing step-by-step explanation…"
                    subMessage={`Tailoring answer for ${level} level in ${language}`}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-4 py-2.5 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
                {error}
                {retryWait > 0 && <span className="ml-2 font-mono font-semibold">Retry in {retryWait}s</span>}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="border-t border-[#0F5132]/10 p-4 dark:border-[#78C8A0]/14"
          >
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={`Ask a ${customSubject.trim() || subject} question in ${language}…`}
                className="input-3d flex-1 resize-none rounded-xl px-3.5 py-2.5 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim() || retryWait > 0}
                className="btn-3d-primary inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

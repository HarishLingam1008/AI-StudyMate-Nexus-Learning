import {
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Circle,
  FileDown,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import { getTodayKey } from '../../data/gamification';
import { ApiClientError, postJson } from '../../lib/apiClient';
import { deleteStudyPlan, saveStudyPlan } from '../../lib/extendedStore';
import {
  formatReminderIst,
  formatRepeatLabel,
  getReminderBucket,
} from '../../lib/reminders';
import { exportStudyPlanToIcs, exportStudyPlanToPdf } from '../../lib/studyPlanExporter';
import type { PlannerSubjectInput, StudyPlan, StudyReminder, StudyTask } from '../../types/app';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const StudyPlannerView: React.FC = () => {
  const {
    user,
    preferredLanguage,
    studyPlans,
    setStudyPlans,
    toggleStudyTask,
    reminders,
    toggleReminderCompleted,
    setReminderDraft,
    setActiveNav,
    recordLearningActivity,
    showToast,
  } = useApp();

  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [daysCount, setDaysCount] = useState(7);
  const [reminderTime, setReminderTime] = useState('18:00');
  const [subjects, setSubjects] = useState<PlannerSubjectInput[]>([
    { name: 'Mathematics', topics: 'Calculus, Matrices, Probability', difficulty: 'Hard', examDate: addDaysIso(14) },
    { name: 'Computer Science', topics: 'Data Structures, DBMS, OS', difficulty: 'Medium', examDate: addDaysIso(21) },
  ]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(studyPlans[0]?.id || '');
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskTopic, setNewTaskTopic] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(getTodayKey());
  const [newTaskMins, setNewTaskMins] = useState(45);
  const [exportingPdf, setExportingPdf] = useState(false);

  const activePlan =
    studyPlans.find((p) => p.id === selectedPlanId) || studyPlans[0] || null;

  const updateSubject = (idx: number, patch: Partial<PlannerSubjectInput>) => {
    setSubjects((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addSubjectRow = () => {
    if (subjects.length >= 10) return;
    setSubjects((prev) => [
      ...prev,
      { name: '', topics: '', difficulty: 'Medium', examDate: addDaysIso(14) },
    ]);
  };

  const removeSubjectRow = (idx: number) => {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, i) => i !== idx));
  };

  const generateSchedule = async (useIncompleteOnly = false) => {
    const validSubjects = subjects.filter((s) => s.name.trim() && s.topics.trim());
    if (!validSubjects.length) {
      setError('Add at least one subject with topics and an exam date.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const incompleteTopics =
        useIncompleteOnly && activePlan
          ? activePlan.tasks.filter((t) => !t.completed).map((t) => `${t.subject}: ${t.topic}`)
          : [];

      const data = await postJson<{
        strategy: string;
        tasks: Array<{
          date: string;
          subject: string;
          topic: string;
          taskType: 'study' | 'revision' | 'practice';
          difficulty: 'Easy' | 'Medium' | 'Hard';
          priority: 'high' | 'medium' | 'low';
          durationMinutes: number;
          notes?: string;
        }>;
      }>('/api/planner/generate', {
        subjects: validSubjects,
        hoursPerDay,
        daysCount,
        startDate: getTodayKey(),
        incompleteTopics,
        language: preferredLanguage,
      });

      const now = new Date().toISOString();
      const tasks: StudyTask[] = (data.tasks || []).map((t, i) => ({
        id: `task-${Date.now()}-${i}`,
        date: t.date || getTodayKey(),
        subject: t.subject,
        topic: t.topic,
        taskType: t.taskType || 'study',
        difficulty: t.difficulty || 'Medium',
        priority: t.priority || 'medium',
        durationMinutes: Math.max(15, Math.min(180, Number(t.durationMinutes || 45))),
        notes: t.notes || '',
        completed: false,
      }));

      const plan: StudyPlan = {
        id: `plan-${Date.now()}`,
        title: `${validSubjects.map((s) => s.name).slice(0, 2).join(' & ')}${validSubjects.length > 2 ? ` +${validSubjects.length - 2}` : ''} Plan`,
        strategy: data.strategy,
        hoursPerDay,
        subjects: validSubjects,
        tasks,
        reminderTime,
        createdAt: now,
        updatedAt: now,
      };

      if (user) {
        try {
          await saveStudyPlan(user.uid, plan, true);
        } catch {
          setError('Schedule generated, but saving it to your account failed. Please check permissions and retry.');
          return;
        }
      }
      setStudyPlans((prev) => [plan, ...prev]);
      setSelectedPlanId(plan.id);
      await recordLearningActivity({
        type: 'planner',
        title: `Generated ${daysCount}-day Study Plan`,
        detail: `${tasks.length} tasks across ${validSubjects.length} subjects`,
        xpEarned: 15,
      });
      showToast('Personalized study schedule created!');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not generate study schedule right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddManualTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan || !newTaskTopic.trim()) return;
    const task: StudyTask = {
      id: `task-${Date.now()}`,
      date: newTaskDate || getTodayKey(),
      subject: newTaskSubject.trim() || activePlan.subjects[0]?.name || 'General',
      topic: newTaskTopic.trim(),
      taskType: 'study',
      difficulty: 'Medium',
      priority: 'medium',
      durationMinutes: Math.max(15, Math.min(180, newTaskMins)),
      completed: false,
    };
    const updated: StudyPlan = {
      ...activePlan,
      tasks: [...activePlan.tasks, task],
      updatedAt: new Date().toISOString(),
    };
    setError(null);
    setStudyPlans((prev) => prev.map((p) => (p.id === activePlan.id ? updated : p)));
    setNewTaskTopic('');
    if (user) {
      try {
        await saveStudyPlan(user.uid, updated, false);
      } catch {
        setError('Task added locally, but syncing to your account failed.');
        return;
      }
    }
    showToast('Task added to plan.');
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!activePlan) return;
    setError(null);
    const updated: StudyPlan = {
      ...activePlan,
      tasks: activePlan.tasks.filter((t) => t.id !== taskId),
      updatedAt: new Date().toISOString(),
    };
    setStudyPlans((prev) => prev.map((p) => (p.id === activePlan.id ? updated : p)));
    if (user) {
      try {
        await saveStudyPlan(user.uid, updated, false);
      } catch {
        setError('Task removed locally, but syncing the update failed.');
      }
    }
  };

  const handleDeletePlan = async (planId: string) => {
    setError(null);
    if (user) {
      try {
        await deleteStudyPlan(user.uid, planId);
      } catch {
        setError('Unable to delete study plan from your account. Please try again.');
        return;
      }
    }
    setStudyPlans((prev) => prev.filter((p) => p.id !== planId));
    if (selectedPlanId === planId) setSelectedPlanId('');
    showToast('Study plan deleted.');
  };

  const openReminderManager = (target?: StudyReminder, openForm = false) => {
    if (target) {
      setReminderDraft({ editId: target.id, openForm: true });
    } else if (openForm) {
      setReminderDraft({
        openForm: true,
        timeKey: reminderTime,
        title: activePlan ? `Study: ${activePlan.title}` : '',
      });
    } else {
      setReminderDraft(null);
    }
    setActiveNav('reminders');
  };

  const handleExportPdf = async () => {
    if (!activePlan) return;
    setError(null);
    setExportingPdf(true);
    try {
      const { fileName, pageCount } = await exportStudyPlanToPdf(activePlan);
      showToast(`Exported ${fileName} (${pageCount} page${pageCount === 1 ? '' : 's'}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export study plan as PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportIcs = () => {
    if (!activePlan) return;
    setError(null);
    try {
      const { fileName, taskCount, examCount } = exportStudyPlanToIcs(activePlan, reminderTime);
      const parts = [
        taskCount > 0 ? `${taskCount} session${taskCount === 1 ? '' : 's'}` : '',
        examCount > 0 ? `${examCount} exam date${examCount === 1 ? '' : 's'}` : '',
      ].filter(Boolean);
      showToast(`Downloaded ${fileName} (${parts.join(' & ')}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export calendar (.ics) file.');
    }
  };

  const groupedByDate = useMemo(() => {
    if (!activePlan) return [] as Array<{ date: string; tasks: StudyTask[] }>;
    const map = new Map<string, StudyTask[]>();
    for (const t of activePlan.tasks) {
      const list = map.get(t.date) || [];
      list.push(t);
      map.set(t.date, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, tasks]) => ({ date, tasks }));
  }, [activePlan]);

  const todayKey = getTodayKey();
  const todayTasks = activePlan ? activePlan.tasks.filter((t) => t.date === todayKey) : [];
  const totalCompleted = activePlan ? activePlan.tasks.filter((t) => t.completed).length : 0;
  const totalTasks = activePlan ? activePlan.tasks.length : 0;
  const overallPct = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

  const reminderStats = useMemo(() => {
    const now = Date.now();
    let upcoming = 0;
    let overdue = 0;
    let completed = 0;
    for (const r of reminders) {
      const b = getReminderBucket(r, now);
      if (b === 'completed') completed += 1;
      else if (b === 'overdue') overdue += 1;
      else upcoming += 1;
    }
    const preview = reminders
      .filter((r) => !r.completed)
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
      .slice(0, 3);
    return { upcoming, overdue, completed, preview };
  }, [reminders]);

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Schedule & Focus"
        title="AI Study Planner"
        subtitle="Generate prioritized daily and weekly study schedules with revision sessions tailored to exam dates and difficulty."
        image="planner"
        accent="teal"
        icon={CalendarDays}
        stageScene="planner"
        actions={
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              aria-label="Default reminder time (Asia/Kolkata)"
              className="rounded-xl border border-white/25 bg-white/14 px-2.5 py-2 text-xs font-medium text-[#FCFBF7] backdrop-blur-md [color-scheme:dark] focus:border-white/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => openReminderManager(undefined, true)}
              className="btn-banner-light inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" />
              Set Reminder
              {reminderStats.upcoming + reminderStats.overdue > 0 && (
                <span className="ml-0.5 font-mono text-[11px] opacity-80">
                  ({reminderStats.upcoming + reminderStats.overdue})
                </span>
              )}
            </button>
          </div>
        }
      />

      {/* Live Study Reminders Overview */}
      <section className="surface-3d-static rounded-2xl p-5 ">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Study Reminders
            </h2>
            <p className="text-xs text-[#566E63] dark:text-[#71887D]">
              {reminderStats.upcoming} upcoming · {reminderStats.overdue} overdue · {reminderStats.completed} completed · Asia/Kolkata (IST) · {user ? 'Firestore' : 'Local storage'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openReminderManager()}
            className="inline-flex items-center gap-1.5 rounded-xl btn-3d-primary px-3.5 py-2 text-xs font-semibold  "
          >
            <Plus className="h-3.5 w-3.5" />
            Manage Reminders
          </button>
        </div>

        {reminderStats.preview.length > 0 && (
          <div className="mt-3 divide-y divide-[#0F5132]/10 rounded-xl border border-[#0F5132]/10 dark:divide-[#78C8A0]/12 dark:border-[#78C8A0]/12">
            {reminderStats.preview.map((r) => {
              const isOverdue = getReminderBucket(r) === 'overdue';
              return (
                <div key={r.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => void toggleReminderCompleted(r.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <Circle className={`h-4 w-4 shrink-0 ${isOverdue ? 'text-red-500' : 'text-[#9AB0A5] dark:text-[#465E52]'}`} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#11241B] dark:text-[#F2EFE7]">
                        {r.title}
                      </p>
                      <p className={`text-[11px] font-mono tabular-nums ${isOverdue ? 'text-[#E34234] dark:text-[#FF8579]' : 'text-[#566E63] dark:text-[#71887D]'}`}>
                        {formatReminderIst(r.scheduledAt)} · {r.category} · {formatRepeatLabel(r.repeat, r.customIntervalDays)}
                        {!r.enabled ? ' · Paused' : ''}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => openReminderManager(r)}
                    className="shrink-0 text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
                  >
                    Edit
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Builder Card */}
      <section className="surface-3d-static rounded-2xl p-5 sm:p-6 ">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            Configure Subjects &amp; Exam Dates
          </h2>
          <button
            onClick={addSubjectRow}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Subject
          </button>
        </div>

        <div className="space-y-3">
          {subjects.map((sub, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#0F5132]/10 bg-[#F3EFE6] p-3 md:grid-cols-[1.1fr_1.6fr_0.75fr_0.85fr_auto] dark:border-[#78C8A0]/12 dark:bg-[#0E1A14]"
            >
              <input
                type="text"
                placeholder="Subject name"
                value={sub.name}
                onChange={(e) => updateSubject(idx, { name: e.target.value })}
                className="rounded-lg border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-2 text-xs text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#13221B] dark:text-[#F2EFE7]"
              />
              <input
                type="text"
                placeholder="Topics (comma separated)"
                value={sub.topics}
                onChange={(e) => updateSubject(idx, { topics: e.target.value })}
                className="rounded-lg border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-2 text-xs text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#13221B] dark:text-[#F2EFE7]"
              />
              <select
                value={sub.difficulty}
                onChange={(e) => updateSubject(idx, { difficulty: e.target.value as PlannerSubjectInput['difficulty'] })}
                className="rounded-lg border border-[#0F5132]/14 bg-[#FCFBF7] px-2.5 py-2 text-xs text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#13221B] dark:text-[#F2EFE7]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <input
                type="date"
                value={sub.examDate}
                onChange={(e) => updateSubject(idx, { examDate: e.target.value })}
                className="rounded-lg border border-[#0F5132]/14 bg-[#FCFBF7] px-2.5 py-2 text-xs text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#13221B] dark:text-[#F2EFE7]"
              />
              <button
                onClick={() => removeSubjectRow(idx)}
                disabled={subjects.length <= 1}
                className="rounded-lg p-2 text-[#71887D] hover:bg-[#FDECEA] hover:text-[#E34234] disabled:opacity-30 dark:hover:bg-red-950/40"
                aria-label="Remove subject"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#0F5132]/10 pt-4 sm:grid-cols-3 dark:border-[#78C8A0]/12">
          <div>
            <div className="flex justify-between text-xs text-[#465E52] dark:text-[#9AB0A5]">
              <span>Daily study hours</span>
              <span className="font-mono font-semibold tabular-nums">{hoursPerDay}h/day</span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              step={0.5}
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#0F5132]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs text-[#465E52] dark:text-[#9AB0A5]">
              <span>Schedule horizon</span>
              <span className="font-mono font-semibold tabular-nums">{daysCount} days</span>
            </div>
            <input
              type="range"
              min={3}
              max={14}
              value={daysCount}
              onChange={(e) => setDaysCount(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#0F5132]"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={() => void generateSchedule(false)}
              disabled={loading}
              className="flex-1 rounded-xl btn-3d-primary px-4 py-2.5 text-xs font-semibold   disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate AI Schedule'}
            </button>
            {activePlan && (
              <button
                onClick={() => void generateSchedule(true)}
                disabled={loading}
                title="Regenerate prioritizing unfinished tasks"
                className="rounded-xl border border-[#0F5132]/14 px-3 py-2.5 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] dark:border-[#78C8A0]/18 dark:text-[#DCE6E0] dark:hover:bg-[#1E362B]"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
            {error}
          </p>
        )}
      </section>

      {/* Active Plan */}
      {activePlan ? (
        <section className="space-y-4">
          <div className="surface-3d-static rounded-2xl p-5 ">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activePlan.id}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-2.5 py-1 text-sm font-bold text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
                  >
                    {studyPlans.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => void handleDeletePlan(activePlan.id)}
                    className="rounded p-1.5 text-[#71887D] hover:bg-[#FDECEA] hover:text-[#E34234] dark:hover:bg-red-950/40"
                    aria-label="Delete study plan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#465E52] dark:text-[#9AB0A5]">
                  {activePlan.strategy}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="mr-1 text-right">
                  <p className="font-mono text-lg font-bold tabular-nums text-[#0F5132] dark:text-[#6EE7B7]">
                    {overallPct}%
                  </p>
                  <p className="text-[11px] text-[#566E63] tabular-nums dark:text-[#71887D]">
                    {totalCompleted}/{totalTasks} done
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleExportPdf()}
                  disabled={exportingPdf || activePlan.tasks.length === 0}
                  title="Download formatted study plan as PDF"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-1.5 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] disabled:opacity-45 dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#DCE6E0] dark:hover:bg-[#1E362B] whitespace-nowrap"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {exportingPdf ? 'Exporting…' : 'Export PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleExportIcs}
                  disabled={
                    activePlan.tasks.length === 0 &&
                    activePlan.subjects.every((s) => !s.examDate)
                  }
                  title="Download study sessions and exam dates as a calendar (.ics) file"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-1.5 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] disabled:opacity-45 dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#DCE6E0] dark:hover:bg-[#1E362B] whitespace-nowrap"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Export ICS
                </button>
                <div className="flex rounded-xl border border-[#0F5132]/14 p-0.5 dark:border-[#78C8A0]/18">
                  <button
                    onClick={() => setViewMode('daily')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      viewMode === 'daily'
                        ? 'bg-[#0F5132] text-white'
                        : 'text-[#465E52] dark:text-[#9AB0A5]'
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    onClick={() => setViewMode('weekly')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      viewMode === 'weekly'
                        ? 'bg-[#0F5132] text-white'
                        : 'text-[#465E52] dark:text-[#9AB0A5]'
                    }`}
                  >
                    Weekly
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#ECE7DA] dark:bg-[#182B22]">
              <div
                className="h-full rounded-full bg-[#0F5132] transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>

            {/* Quick Add Manual Task */}
            <form onSubmit={handleAddManualTask} className="mt-4 grid grid-cols-1 gap-2 border-t border-[#0F5132]/10 pt-4 sm:grid-cols-[1fr_1.4fr_0.8fr_0.5fr_auto] dark:border-[#78C8A0]/12">
              <input
                type="text"
                placeholder="Subject"
                value={newTaskSubject}
                onChange={(e) => setNewTaskSubject(e.target.value)}
                className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
              />
              <input
                type="text"
                placeholder="Add custom task or revision topic…"
                value={newTaskTopic}
                onChange={(e) => setNewTaskTopic(e.target.value)}
                className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
              />
              <input
                type="date"
                value={newTaskDate}
                onChange={(e) => setNewTaskDate(e.target.value)}
                className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-2.5 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
              />
              <input
                type="number"
                min={15}
                max={180}
                value={newTaskMins}
                onChange={(e) => setNewTaskMins(Number(e.target.value))}
                className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-2.5 py-2 text-xs text-[#11241B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
              />
              <button
                type="submit"
                disabled={!newTaskTopic.trim()}
                className="btn-3d-primary rounded-lg px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Add
              </button>
            </form>
          </div>

          {viewMode === 'daily' ? (
            <div className="space-y-3">
              {groupedByDate.map((group) => {
                const isToday = group.date === todayKey;
                const mins = group.tasks.reduce((acc, t) => acc + t.durationMinutes, 0);
                return (
                  <div
                    key={group.date}
                    className={`surface-3d-static rounded-2xl border p-5 ${
                      isToday
                        ? 'border-[#0F5132]/35 dark:border-[#2FB073]/40'
                        : 'border-white/50 dark:border-[#78C8A0]/18'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-bold text-[#11241B] dark:text-[#F2EFE7]">
                        {isToday ? `Today · ${group.date}` : group.date}
                      </p>
                      <span className="font-mono text-xs tabular-nums text-[#566E63] dark:text-[#71887D]">
                        {group.tasks.filter((t) => t.completed).length}/{group.tasks.length} done · {mins}m
                      </span>
                    </div>
                    <div className="divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
                      {group.tasks.map((task) => (
                        <div key={task.id} className="flex items-start justify-between gap-3 py-2.5">
                          <button
                            onClick={() => void toggleStudyTask(activePlan.id, task.id)}
                            className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          >
                            {task.completed ? (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#146C43]" />
                            ) : (
                              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#9AB0A5] hover:text-[#146C43] dark:text-[#465E52]" />
                            )}
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium ${
                                  task.completed
                                    ? 'line-through text-[#71887D] dark:text-[#566E63]'
                                    : 'text-[#11241B] dark:text-[#F2EFE7]'
                                }`}
                              >
                                {task.topic}
                              </p>
                              <p className="mt-0.5 text-xs text-[#566E63] dark:text-[#71887D]">
                                {task.subject} · {task.taskType} · {task.difficulty} · {task.priority} priority · {task.durationMinutes} min
                              </p>
                              {task.notes && (
                                <p className="mt-0.5 text-xs text-[#566E63] italic dark:text-[#71887D]">
                                  {task.notes}
                                </p>
                              )}
                            </div>
                          </button>
                          <button
                            onClick={() => void handleDeleteTask(task.id)}
                            className="rounded p-1.5 text-[#71887D] hover:text-[#E34234]"
                            aria-label="Remove task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              {todayTasks.length === 0 && groupedByDate.length === 0 && (
                <p className="text-center text-sm text-[#566E63]">No tasks in this plan yet.</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {groupedByDate.map((group) => (
                <div
                  key={group.date}
                  className="surface-3d-static rounded-2xl p-4 "
                >
                  <div className="mb-2 flex items-center justify-between border-b border-[#0F5132]/10 pb-2 dark:border-[#78C8A0]/12">
                    <span className="text-xs font-bold text-[#11241B] dark:text-[#F2EFE7]">
                      {group.date === todayKey ? 'Today' : group.date.slice(5)}
                    </span>
                    <span className="font-mono text-[11px] text-[#566E63] tabular-nums">
                      {group.tasks.reduce((a, t) => a + t.durationMinutes, 0)}m
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {group.tasks.map((t) => (
                      <li key={t.id}>
                        <button
                          onClick={() => void toggleStudyTask(activePlan.id, t.id)}
                          className="flex w-full items-start gap-2 text-left"
                        >
                          {t.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#146C43]" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9AB0A5] dark:text-[#465E52]" />
                          )}
                          <span
                            className={`text-xs ${
                              t.completed ? 'line-through text-[#71887D]' : 'text-[#2D4439] dark:text-[#DCE6E0]'
                            }`}
                          >
                            <strong>{t.subject}:</strong> {t.topic}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="surface-3d-static rounded-2xl border-dashed border-[#0F5132]/25 dark:border-[#78C8A0]/25 px-6 py-14 text-center ">
          <CalendarDays className="mx-auto h-8 w-8 text-[#71887D]" />
          <p className="mt-3 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
            No study plans generated yet
          </p>
          <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
            Enter your subjects, topics, and exam dates above to build a prioritized schedule.
          </p>
        </div>
      )}
    </div>
  );
};

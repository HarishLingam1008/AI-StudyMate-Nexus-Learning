import { Activity, AlertTriangle, ArrowRight, CheckCircle2, TrendingUp } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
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
import type { DifficultyLevel } from '../../types/app';
import { EmptyStateIllustration } from '../companion/EmptyStateIllustration';
import { AnimatedNumber } from '../motion/AnimatedNumber';

export const AnalyticsView: React.FC = () => {
  const { allSubjects, quizAttempts, evaluations, studyPlans, setActiveNav, setQuizPreset } = useApp();
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');

  const daysBack = range === 'weekly' ? 7 : 30;

  const seriesData = useMemo(() => {
    const out: Array<{ label: string; quizzes: number; accuracy: number; xp: number }> = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label =
        range === 'weekly'
          ? d.toLocaleDateString(undefined, { weekday: 'short' })
          : `${d.getMonth() + 1}/${d.getDate()}`;
      const dayAttempts = quizAttempts.filter((a) => a.createdAt.slice(0, 10) === key);
      const avgAcc =
        dayAttempts.length > 0
          ? Math.round(dayAttempts.reduce((s, a) => s + a.accuracy, 0) / dayAttempts.length)
          : 0;
      out.push({
        label,
        quizzes: dayAttempts.length,
        accuracy: avgAcc,
        xp: dayAttempts.reduce((s, a) => s + a.xpEarned, 0),
      });
    }
    return out;
  }, [quizAttempts, daysBack, range]);

  const topicReport = useMemo(() => {
    const map = new Map<string, { subject: string; topic: string; totalQ: number; correctQ: number; count: number; evalPctSum: number; evalCount: number }>();
    for (const a of quizAttempts) {
      const key = `${a.subject}::${a.topic || 'General'}`;
      const cur = map.get(key) || {
        subject: a.subject,
        topic: a.topic || 'General',
        totalQ: 0,
        correctQ: 0,
        count: 0,
        evalPctSum: 0,
        evalCount: 0,
      };
      cur.totalQ += a.totalQuestions;
      cur.correctQ += a.correctCount;
      cur.count += 1;
      map.set(key, cur);
    }
    for (const ev of evaluations) {
      const key = `${ev.subject}::Written Answers`;
      const cur = map.get(key) || {
        subject: ev.subject,
        topic: 'Written Answers',
        totalQ: 0,
        correctQ: 0,
        count: 0,
        evalPctSum: 0,
        evalCount: 0,
      };
      cur.evalPctSum += ev.maxMarks > 0 ? (ev.score / ev.maxMarks) * 100 : 0;
      cur.evalCount += 1;
      map.set(key, cur);
    }
    const items = Array.from(map.values()).map((x) => {
      const quizAcc = x.totalQ > 0 ? (x.correctQ / x.totalQ) * 100 : null;
      const evalAcc = x.evalCount > 0 ? x.evalPctSum / x.evalCount : null;
      const combined =
        quizAcc !== null && evalAcc !== null
          ? (quizAcc + evalAcc) / 2
          : quizAcc ?? evalAcc ?? 0;
      return {
        ...x,
        score: Math.round(combined),
        label: x.topic === 'All Topics' ? x.subject : `${x.subject} · ${x.topic}`,
      };
    });
    const weak = items.filter((i) => i.score < 65).sort((a, b) => a.score - b.score);
    const moderate = items.filter((i) => i.score >= 65 && i.score < 80);
    const strong = items.filter((i) => i.score >= 80).sort((a, b) => b.score - a.score);
    return { items, weak, moderate, strong };
  }, [quizAttempts, evaluations]);

  const planCompletion = useMemo(() => {
    const allTasks = studyPlans.flatMap((p) => p.tasks);
    const completed = allTasks.filter((t) => t.completed).length;
    return { total: allTasks.length, completed, pct: allTasks.length ? Math.round((completed / allTasks.length) * 100) : 0 };
  }, [studyPlans]);

  const hasData = quizAttempts.length > 0 || evaluations.length > 0 || planCompletion.total > 0;

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Performance Insights"
        title="AI Weakness Detector & Analytics"
        subtitle="Real performance insights calculated strictly from your completed quizzes, answer evaluations, and study plans."
        image="analytics"
        accent="teal"
        icon={Activity}
        stageScene="analytics"
        actions={
          <div className="flex rounded-xl border border-white/25 bg-white/12 p-1 backdrop-blur-md">
            <button
              onClick={() => setRange('weekly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                range === 'weekly'
                  ? 'bg-[#FCFBF7] text-[#0F5132] shadow-sm'
                  : 'text-[#E9F1EC] hover:bg-white/10'
              }`}
            >
              Weekly (7d)
            </button>
            <button
              onClick={() => setRange('monthly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                range === 'monthly'
                  ? 'bg-[#FCFBF7] text-[#0F5132] shadow-sm'
                  : 'text-[#E9F1EC] hover:bg-white/10'
              }`}
            >
              Monthly (30d)
            </button>
          </div>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-3d animate-stagger stagger-1 rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">Quizzes Analyzed</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#11241B] dark:text-[#F2EFE7]">
            <AnimatedNumber value={quizAttempts.length} />
          </p>
        </div>
        <div className="surface-3d animate-stagger stagger-2 rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">Written Evaluations</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#11241B] dark:text-[#F2EFE7]">
            <AnimatedNumber value={evaluations.length} />
          </p>
        </div>
        <div className="surface-3d animate-stagger stagger-3 rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">Weak Topics (&lt;65%)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#E34234] dark:text-[#FF8579]">
            <AnimatedNumber value={topicReport.weak.length} />
          </p>
        </div>
        <div className="surface-3d animate-stagger stagger-4 rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">Plan Completion</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0F5132] dark:text-[#6EE7B7]">
            <AnimatedNumber value={planCompletion.pct} format={(v) => `${v}%`} />
          </p>
          <p className="text-[11px] text-[#566E63] tabular-nums dark:text-[#93ABA0]">
            {planCompletion.completed}/{planCompletion.total} tasks
          </p>
          <div className="progress-track-3d mt-2 h-1.5 w-full overflow-hidden rounded-full">
            <div
              className="progress-fill-3d bar-fill-animate h-full rounded-full transition-all duration-500"
              style={{ width: `${planCompletion.pct}%` }}
            />
          </div>
        </div>
      </div>

      {!hasData ? (
        <div className="surface-3d-static rounded-3xl px-6 py-14 text-center">
          <EmptyStateIllustration
            variant="progress"
            companionNote="Complete one quiz or study task and I’ll start tracking your real strengths and focus areas here."
          />
          <h2 className="mt-4 text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            No learning history yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#566E63] dark:text-[#93ABA0]">
            Complete a quiz, evaluate a written answer, or finish a study planner task to unlock real accuracy trends and weak-topic diagnostics.
          </p>
          <button
            onClick={() => setActiveNav('quizzes')}
            className="btn-3d-primary mt-5 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            Start Diagnostic Quiz <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="surface-3d-static rounded-2xl p-5">
              <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                XP Activity ({range === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'})
              </h2>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seriesData}>
                    <defs>
                      <linearGradient id="analyticsXpBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1E8A57" />
                        <stop offset="100%" stopColor="#0F5132" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,81,50,0.12)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#566E63' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#566E63' }} axisLine={false} tickLine={false} width={32} />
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
                      fill="url(#analyticsXpBar)"
                      radius={[7, 7, 0, 0]}
                      isAnimationActive
                      animationDuration={900}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-3d-static rounded-2xl p-5">
              <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Accuracy Trend (%)
              </h2>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={seriesData.filter((d) => d.quizzes > 0)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,81,50,0.12)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#566E63' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#566E63' }} axisLine={false} tickLine={false} width={32} />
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
                      name="Avg Accuracy %"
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
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="surface-3d-static rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="icon-3d-vermilion-soft flex h-8 w-8 items-center justify-center rounded-lg">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                  Weak Topics Needing Revision
                </h2>
              </div>
              {topicReport.weak.length === 0 ? (
                <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                  No weak topics detected under 65%. Keep up the steady momentum!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topicReport.weak.map((w) => (
                    <div
                      key={w.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E34234]/25 bg-[#FDECEA]/85 px-3.5 py-2.5 dark:border-[#E34234]/35 dark:bg-[#E34234]/15"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{w.label}</p>
                        <p className="text-xs text-[#B52B20] tabular-nums dark:text-[#FFA39B]">
                          {w.score}% average — review concepts and retry at Beginner level
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const found = allSubjects.find((s) => s.name === w.subject);
                          setQuizPreset({ subjectId: found?.id, topic: w.topic, difficulty: 'Beginner' as DifficultyLevel });
                          setActiveNav('quizzes');
                        }}
                        className="shrink-0 text-xs font-bold text-[#E34234] hover:underline dark:text-[#FF8579]"
                      >
                        Practice
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-3d-static rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="icon-3d-soft flex h-8 w-8 items-center justify-center rounded-lg">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                  Strong Topics (≥80%)
                </h2>
              </div>
              {topicReport.strong.length === 0 ? (
                <p className="text-xs text-[#566E63] dark:text-[#93ABA0]">
                  Score 80% or higher on a topic to highlight it here as a strength.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topicReport.strong.map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#0F5132]/20 bg-[#E6F2EC]/85 px-3.5 py-2.5 dark:border-[#2FB073]/30 dark:bg-[#198754]/15"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{s.label}</p>
                        <p className="text-xs text-[#0F5132] tabular-nums dark:text-[#86EFAC]">
                          {s.score}% average — ready for Advanced challenges
                        </p>
                      </div>
                      <TrendingUp className="h-4 w-4 shrink-0 text-[#0F5132] dark:text-[#6EE7B7]" />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

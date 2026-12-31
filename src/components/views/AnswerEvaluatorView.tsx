import { CheckSquare, Download, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { postJson } from '../../lib/apiClient';
import {
  deleteAnswerEvaluation,
  saveAnswerEvaluation,
} from '../../lib/extendedStore';
import { exportMarkdownToPdf } from '../../lib/pdfExporter';
import type { AnswerEvaluation } from '../../types/app';
import { AIThinkingPanel } from '../companion/AIThinkingPanel';
import { PageBanner } from '../layout/PageBanner';
import { MarkdownView } from '../MarkdownView';

const MARK_TIERS: Array<2 | 5 | 10 | 13> = [2, 5, 10, 13];

export const AnswerEvaluatorView: React.FC = () => {
  const {
    user,
    preferredLanguage,
    evaluations,
    setEvaluations,
    recordLearningActivity,
    showToast,
  } = useApp();

  const [subject, setSubject] = useState('Computer Science');
  const [maxMarks, setMaxMarks] = useState<2 | 5 | 10 | 13>(5);
  const [question, setQuestion] = useState('');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [weights, setWeights] = useState({
    correctness: 40,
    relevance: 20,
    completeness: 25,
    clarity: 15,
  });
  const [activeId, setActiveId] = useState<string | null>(evaluations[0]?.id || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = evaluations.find((e) => e.id === activeId) || evaluations[0] || null;

  const evaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 5 || studentAnswer.trim().length < 5) {
      setError('Enter both a question and your answer (at least 5 characters each).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await postJson<{
        score: number;
        maxMarks: number;
        verdict: string;
        modelAnswer: string;
        missingPoints: string[];
        factualMistakes: string[];
        improvementTips: string[];
        breakdown: AnswerEvaluation['breakdown'];
      }>('/api/evaluate-answer', {
        subject: subject.trim() || 'General',
        question: question.trim(),
        studentAnswer: studentAnswer.trim(),
        maxMarks,
        rubricWeights: weights,
        language: preferredLanguage,
      });

      const ev: AnswerEvaluation = {
        id: `ev-${Date.now()}`,
        subject: subject.trim() || 'General',
        question: question.trim(),
        studentAnswer: studentAnswer.trim(),
        maxMarks,
        score: Number(data.score || 0),
        verdict: data.verdict || '',
        modelAnswer: data.modelAnswer || '',
        missingPoints: data.missingPoints || [],
        factualMistakes: data.factualMistakes || [],
        improvementTips: data.improvementTips || [],
        breakdown: data.breakdown || { correctness: 0, relevance: 0, completeness: 0, clarity: 0 },
        createdAt: new Date().toISOString(),
      };
      setEvaluations((prev) => [ev, ...prev]);
      setActiveId(ev.id);
      if (user) {
        try {
          await saveAnswerEvaluation(user.uid, ev);
        } catch {
          setError('Answer graded, but saving the evaluation to your account failed.');
        }
      }
      await recordLearningActivity({
        type: 'evaluation',
        title: `Evaluated Answer (${ev.score}/${ev.maxMarks})`,
        detail: `${ev.subject} · ${ev.question.slice(0, 70)}`,
        xpEarned: 15,
        studyMinutesAdd: 4,
      });
      showToast(`Graded: ${ev.score}/${ev.maxMarks} marks`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Answer evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  const exportEvaluation = async (ev: AnswerEvaluation) => {
    const md = [
      `# Answer Evaluation — ${ev.subject}`,
      `**Score:** ${ev.score} / ${ev.maxMarks}`,
      `## Question\n${ev.question}`,
      `## Your Answer\n${ev.studentAnswer}`,
      `## Examiner Verdict\n${ev.verdict}`,
      `## Rubric Breakdown\n- Correctness: ${ev.breakdown.correctness}\n- Relevance: ${ev.breakdown.relevance}\n- Completeness: ${ev.breakdown.completeness}\n- Clarity: ${ev.breakdown.clarity}`,
      ev.missingPoints.length ? `## Missing Points\n${ev.missingPoints.map((p) => `- ${p}`).join('\n')}` : '',
      ev.factualMistakes.length ? `## Factual Mistakes\n${ev.factualMistakes.map((p) => `- ${p}`).join('\n')}` : '',
      ev.improvementTips.length ? `## Improvement Tips\n${ev.improvementTips.map((p) => `- ${p}`).join('\n')}` : '',
      `## Improved Model Answer\n${ev.modelAnswer}`,
    ].filter(Boolean).join('\n\n');

    await exportMarkdownToPdf({
      title: `Answer Evaluation (${ev.score}/${ev.maxMarks})`,
      subtitle: ev.subject,
      fileNameBase: `Evaluation_${ev.subject}`,
      markdown: md,
    });
    showToast('Evaluation exported to PDF.');
  };

  const pctScore = active ? Math.round((active.score / active.maxMarks) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Exam Rubric Studio"
        title="AI Answer Evaluator"
        subtitle="Submit written exam answers for 2, 5, 10, or 13 marks with customizable grading weights, missing-point checks, and model answers."
        image="evaluator"
        accent="vermilion"
        icon={CheckSquare}
        stageScene="planner"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Input Form */}
        <form
          onSubmit={(e) => void evaluate(e)}
          className="space-y-4 surface-3d-static rounded-2xl p-5 sm:p-6 "
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="input-3d w-full rounded-xl px-3 py-2 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">Mark Scheme</label>
              <div className="grid grid-cols-4 gap-1.5">
                {MARK_TIERS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setMaxMarks(m)}
                    className={`rounded-xl border py-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                      maxMarks === m
                        ? 'border-[#0F5132] bg-[#0F5132] text-white'
                        : 'border-[#0F5132]/14 bg-[#F3EFE6] text-[#2D4439] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#DCE6E0]'
                    }`}
                  >
                    {m}M
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Question
            </label>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter the exact exam question…"
              className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2.5 text-sm text-[#11241B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Your Written Answer
            </label>
            <textarea
              rows={6}
              value={studentAnswer}
              onChange={(e) => setStudentAnswer(e.target.value)}
              placeholder="Type your answer as you would write it in an exam…"
              className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2.5 text-sm text-[#11241B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            />
          </div>

          <div className="rounded-xl border border-[#0F5132]/10 bg-[#F3EFE6] p-3.5 dark:border-[#78C8A0]/12 dark:bg-[#0E1A14]">
            <p className="mb-2 text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Grading Rubric Weights (auto-normalized)
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(['correctness', 'relevance', 'completeness', 'clarity'] as const).map((k) => (
                <label key={k} className="block text-[11px] capitalize text-[#465E52] dark:text-[#9AB0A5]">
                  <div className="flex justify-between">
                    <span>{k}</span>
                    <span className="font-mono tabular-nums">{weights[k]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={weights[k]}
                    onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                    className="mt-1 w-full accent-[#0F5132]"
                  />
                </label>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl btn-3d-primary px-5 py-3 text-sm font-semibold   disabled:opacity-50"
          >
            {loading ? 'Grading Answer…' : `Evaluate Out of ${maxMarks} Marks`}
          </button>
        </form>

        {/* Result Panel */}
        <section className="space-y-4">
          {loading ? (
            <AIThinkingPanel
              message={`Evaluating your answer out of ${maxMarks} marks…`}
              subMessage="Scoring correctness, relevance, completeness, and clarity"
            />
          ) : active ? (
            <div className="surface-3d-static rounded-2xl p-5 sm:p-6 space-y-5 ">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#566E63] dark:text-[#71887D]">
                    {active.subject} · {active.maxMarks} Marks Rubric
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-bold tabular-nums text-[#0F5132] dark:text-[#6EE7B7]">
                      {active.score}/{active.maxMarks}
                    </span>
                    <span className="font-mono text-sm tabular-nums text-[#566E63] dark:text-[#71887D]">
                      ({pctScore}%)
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => void exportEvaluation(active)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F5132]/14 px-3 py-1.5 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] dark:border-[#78C8A0]/18 dark:text-[#DCE6E0]"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>

              <p className="text-sm leading-relaxed text-[#2D4439] dark:text-[#DCE6E0]">{active.verdict}</p>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(['correctness', 'relevance', 'completeness', 'clarity'] as const).map((k) => (
                  <div key={k} className="rounded-xl bg-[#F3EFE6] p-2.5 text-center dark:bg-[#0E1A14]">
                    <p className="text-[11px] capitalize text-[#566E63] dark:text-[#71887D]">{k}</p>
                    <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#11241B] dark:text-[#F2EFE7]">
                      {active.breakdown[k]}
                    </p>
                  </div>
                ))}
              </div>

              {active.missingPoints.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400">Missing Points</h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#2D4439] dark:text-[#9AB0A5]">
                    {active.missingPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                  </ul>
                </div>
              )}

              {active.factualMistakes.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#B52B20] dark:text-[#FF8579]">Factual Mistakes</h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#2D4439] dark:text-[#9AB0A5]">
                    {active.factualMistakes.map((pt, i) => <li key={i}>{pt}</li>)}
                  </ul>
                </div>
              )}

              {active.improvementTips.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#0F5132] dark:text-emerald-400">How to Improve</h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#2D4439] dark:text-[#9AB0A5]">
                    {active.improvementTips.map((pt, i) => <li key={i}>{pt}</li>)}
                  </ul>
                </div>
              )}

              <div className="border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
                <h3 className="mb-2 text-xs font-bold text-[#11241B] dark:text-[#F2EFE7]">Improved Model Answer</h3>
                <MarkdownView content={active.modelAnswer} className="text-xs leading-relaxed" />
              </div>
            </div>
          ) : (
            <div className="surface-3d-static rounded-2xl border-dashed border-[#0F5132]/25 dark:border-[#78C8A0]/25 px-6 py-16 text-center ">
              <CheckSquare className="mx-auto h-8 w-8 text-[#71887D]" />
              <p className="mt-3 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
                Evaluation report appears here
              </p>
              <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
                Submit a question and answer to get a rubric score, missing points, and model answer.
              </p>
            </div>
          )}

          {evaluations.length > 0 && (
            <div className="surface-3d-static rounded-2xl p-4 ">
              <p className="mb-2 text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
                Recent Evaluations ({evaluations.length})
              </p>
              <div className="max-h-52 space-y-1.5 overflow-y-auto">
                {evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 ${
                      active?.id === ev.id
                        ? 'bg-[#E6F2EC] dark:bg-[#198754]/18'
                        : 'hover:bg-[#F3EFE6] dark:hover:bg-[#1E362B]/50'
                    }`}
                  >
                    <button
                      onClick={() => setActiveId(ev.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-[#1F362B] dark:text-[#F2EFE7]">
                        {ev.question}
                      </p>
                      <p className="text-[10px] text-[#566E63] tabular-nums dark:text-[#71887D]">
                        {ev.subject} · {ev.score}/{ev.maxMarks} marks
                      </p>
                    </button>
                    <button
                      onClick={() => {
                        void (async () => {
                          setError(null);
                          if (user) {
                            try {
                              await deleteAnswerEvaluation(user.uid, ev.id);
                            } catch {
                              setError('Unable to delete evaluation from your account.');
                              return;
                            }
                          }
                          setEvaluations((prev) => prev.filter((x) => x.id !== ev.id));
                          if (activeId === ev.id) setActiveId(null);
                        })();
                      }}
                      className="p-1 text-[#71887D] hover:text-[#E34234]"
                      aria-label="Delete evaluation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

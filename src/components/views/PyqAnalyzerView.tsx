import {
  AlertCircle,
  Download,
  FileSearch,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { postJson } from '../../lib/apiClient';
import {
  deletePyqAnalysis,
  loadPyqAnalyses,
  savePyqAnalysis,
} from '../../lib/extendedStore';
import { exportMarkdownToPdf } from '../../lib/pdfExporter';
import { processPdfFile } from '../../lib/pdfProcessor';
import type { PyqAnalysis } from '../../types/app';

interface UploadedPaper {
  id: string;
  label: string;
  text: string;
  pageCount: number;
}

export const PyqAnalyzerView: React.FC = () => {
  const { user, preferredLanguage, recordLearningActivity, showToast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [subject, setSubject] = useState('Computer Science');
  const [papers, setPapers] = useState<UploadedPaper[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyses, setAnalyses] = useState<PyqAnalysis[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filterUnit, setFilterUnit] = useState('All');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setAnalyses([]);
      setActiveId(null);
      return;
    }
    let mounted = true;
    loadPyqAnalyses(user.uid)
      .then((list) => {
        if (!mounted) return;
        setAnalyses(list);
        setActiveId((prev) => prev || list[0]?.id || null);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load saved PYQ analyses right now.');
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  const active = analyses.find((a) => a.id === activeId) || analyses[0] || null;

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setExtracting(true);
    try {
      const next: UploadedPaper[] = [];
      const errors: string[] = [];
      for (const file of Array.from(files).slice(0, 6 - papers.length)) {
        const res = await processPdfFile(file, new Set());
        if (res.document) {
          const fullText = res.document.chunks.map((c) => c.text).join('\n').slice(0, 19500);
          next.push({
            id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            label: file.name.replace(/\.pdf$/i, ''),
            text: fullText,
            pageCount: res.document.pageCount,
          });
        } else if (res.duplicateHash) {
          errors.push(`${file.name}: Duplicate file skipped.`);
        } else {
          errors.push(`${file.name}: Could not extract text from this PDF.`);
        }
      }
      if (next.length > 0) {
        setPapers((prev) => [...prev, ...next].slice(0, 6));
        showToast(`Added ${next.length} question paper(s).`);
      }
      if (errors.length > 0) {
        setError(errors.join(' '));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read one of the PDF files.');
    } finally {
      setExtracting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const runAnalysis = async () => {
    if (!papers.length) {
      setError('Upload at least one previous year question paper PDF first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const data = await postJson<{
        overview: string;
        disclaimer: string;
        extractedQuestions: PyqAnalysis['extractedQuestions'];
        topicFrequency: PyqAnalysis['topicFrequency'];
        practiceQuestions: PyqAnalysis['practiceQuestions'];
      }>('/api/pyq/analyze', {
        subject: subject.trim() || 'General',
        papers: papers.map((p) => ({ label: p.label, text: p.text })),
        language: preferredLanguage,
      });

      const record: PyqAnalysis = {
        id: `pyq-${Date.now()}`,
        subject: subject.trim() || 'General',
        paperLabels: papers.map((p) => p.label),
        overview: data.overview || '',
        disclaimer:
          data.disclaimer ||
          'Historical frequency reflects only the uploaded papers and does not guarantee future exam questions.',
        extractedQuestions: data.extractedQuestions || [],
        topicFrequency: data.topicFrequency || [],
        practiceQuestions: data.practiceQuestions || [],
        createdAt: new Date().toISOString(),
      };
      setAnalyses((prev) => [record, ...prev]);
      setActiveId(record.id);
      if (user) {
        try {
          await savePyqAnalysis(user.uid, record);
        } catch {
          setError('Analysis completed, but saving it to your account failed.');
        }
      }
      await recordLearningActivity({
        type: 'pyq',
        title: `Analyzed ${papers.length} PYQ paper(s)`,
        detail: `${record.subject} · ${record.extractedQuestions.length} questions extracted`,
        xpEarned: 20,
        studyMinutesAdd: 5,
      });
      showToast('PYQ analysis completed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PYQ analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const exportPdf = async () => {
    if (!active) return;
    const md = [
      `# PYQ Historical Analysis — ${active.subject}`,
      `> ${active.disclaimer}`,
      `Papers analyzed: ${active.paperLabels.join(', ')}`,
      `## Overview\n${active.overview}`,
      `## Topic Frequency\n${active.topicFrequency.map((t) => `- **${t.topic}** (${t.unit}) — ${t.count} occurrence(s), ${t.importance} coverage`).join('\n')}`,
      `## Extracted Historical Questions\n${active.extractedQuestions.map((q, i) => `${i + 1}. **[${q.marks} marks | ${q.unit} | Seen ${q.frequency}x]** ${q.question} *(Papers: ${q.paperLabels.join(', ')})*`).join('\n')}`,
      `## Recommended Practice Questions (Not Exam Guarantees)\n${active.practiceQuestions.map((q, i) => `${i + 1}. **[${q.marks} marks | ${q.topic}]** ${q.question}\n   - Rationale: ${q.rationale}`).join('\n')}`,
    ].join('\n\n');
    await exportMarkdownToPdf({
      title: `PYQ Analysis - ${active.subject}`,
      subtitle: `${active.paperLabels.length} uploaded paper(s)`,
      fileNameBase: `PYQ_${active.subject}`,
      markdown: md,
    });
    showToast('PYQ report exported to PDF.');
  };

  const units = active
    ? ['All', ...Array.from(new Set(active.extractedQuestions.map((q) => q.unit || 'General')))]
    : ['All'];
  const filteredQs = active
    ? active.extractedQuestions.filter((q) => filterUnit === 'All' || q.unit === filterUnit)
    : [];

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Exam Intelligence"
        title="PYQ Analyzer"
        subtitle="Upload previous year question papers to extract actual questions, group repeated topics, and inspect historical frequency."
        image="library"
        accent="amber"
        icon={FileSearch}
        stageScene="library"
        actions={
          active ? (
            <button
              onClick={() => void exportPdf()}
              className="btn-banner-light inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export Analysis PDF
            </button>
          ) : undefined
        }
      />

      {/* Upload & Configure */}
      <section className="surface-3d-static rounded-2xl p-5 sm:p-6 ">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Subject Name
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Operating Systems, Engineering Mathematics"
              className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2.5 text-sm text-[#11241B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            />
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => void handleFilesSelected(e.target.files)}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={extracting || papers.length >= 6}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-4 py-2.5 text-sm font-semibold text-[#1F362B] hover:bg-[#ECE7DA] disabled:opacity-50 sm:w-auto dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            >
              <Upload className="h-4 w-4" />
              {extracting ? 'Reading PDFs…' : `Upload Papers (${papers.length}/6)`}
            </button>
          </div>
        </div>

        {papers.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {papers.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-1.5 text-xs dark:border-[#78C8A0]/18 dark:bg-[#0E1A14]"
              >
                <span className="max-w-[180px] truncate font-medium text-[#1F362B] dark:text-[#DCE6E0]">
                  {p.label}
                </span>
                <span className="text-[#71887D]">{p.pageCount}p</span>
                <button
                  onClick={() => setPapers((prev) => prev.filter((x) => x.id !== p.id))}
                  className="text-[#71887D] hover:text-[#E34234]"
                  aria-label="Remove paper"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
          <p className="text-xs text-[#566E63] dark:text-[#71887D]">
            Supports up to 6 PDFs per run. Historical frequency is computed strictly from uploaded papers.
          </p>
          <button
            onClick={() => void runAnalysis()}
            disabled={analyzing || extracting || papers.length === 0}
            className="rounded-xl btn-3d-primary px-5 py-2.5 text-xs font-semibold   disabled:opacity-40"
          >
            {analyzing ? 'Analyzing Papers…' : 'Analyze Question Papers'}
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
            {error}
          </p>
        )}
      </section>

      {/* Saved Results Selector + Active View */}
      {active ? (
        <div className="space-y-5">
          {analyses.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {analyses.map((a) => (
                <div key={a.id} className="flex items-center gap-1 rounded-xl border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-1.5 dark:border-[#78C8A0]/18 dark:bg-[#13221B]">
                  <button
                    onClick={() => { setActiveId(a.id); setFilterUnit('All'); }}
                    className={`text-xs font-semibold whitespace-nowrap ${
                      active.id === a.id ? 'text-[#0F5132] dark:text-[#6EE7B7]' : 'text-[#465E52] dark:text-[#9AB0A5]'
                    }`}
                  >
                    {a.subject} ({a.paperLabels.length})
                  </button>
                  <button
                    onClick={() => {
                      void (async () => {
                        setError(null);
                        if (user) {
                          try {
                            await deletePyqAnalysis(user.uid, a.id);
                          } catch {
                            setError('Unable to delete analysis from your account.');
                            return;
                          }
                        }
                        setAnalyses((prev) => prev.filter((x) => x.id !== a.id));
                        if (activeId === a.id) setActiveId(null);
                      })();
                    }}
                    className="ml-1 text-[#71887D] hover:text-[#E34234]"
                    aria-label="Delete analysis"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Honest Disclaimer Banner */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{active.disclaimer}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="surface-3d-static rounded-2xl p-5 ">
              <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Overview
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#465E52] dark:text-[#9AB0A5]">
                {active.overview}
              </p>
              <p className="mt-3 text-xs text-[#566E63] dark:text-[#71887D]">
                Papers analyzed: {active.paperLabels.join(' · ')}
              </p>
            </div>

            <div className="surface-3d-static rounded-2xl p-5 ">
              <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Historical Topic Frequency
              </h2>
              <div className="mt-3 h-52 w-full">
                {active.topicFrequency.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={active.topicFrequency.slice(0, 8)}>
                      <defs>
                        <linearGradient id="pyqFreqBar" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1E8A57" />
                          <stop offset="100%" stopColor="#0F5132" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,81,50,0.12)" vertical={false} />
                      <XAxis dataKey="topic" tick={{ fontSize: 11, fill: '#566E63' }} interval={0} angle={-18} textAnchor="end" height={54} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#566E63' }} width={28} />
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
                        dataKey="count"
                        name="Occurrences"
                        fill="url(#pyqFreqBar)"
                        radius={[7, 7, 0, 0]}
                        isAnimationActive
                        animationDuration={900}
                        animationEasing="ease-out"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="py-16 text-center text-xs text-[#566E63]">No topic frequency data extracted.</p>
                )}
              </div>
            </div>
          </div>

          {/* Extracted Historical Questions */}
          <section className="surface-3d-static rounded-2xl p-5 ">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
                Extracted Historical Questions ({filteredQs.length})
              </h2>
              <select
                value={filterUnit}
                onChange={(e) => setFilterUnit(e.target.value)}
                className="rounded-lg border border-[#0F5132]/14 bg-[#F3EFE6] px-2.5 py-1.5 text-xs text-[#1F362B] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
              >
                {units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="divide-y divide-[#0F5132]/10 dark:divide-[#78C8A0]/12">
              {filteredQs.map((q, idx) => (
                <div key={idx} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#566E63] dark:text-[#71887D]">
                    <span>{q.unit} · {q.topic} · {q.marks} marks</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0F5132] dark:text-[#6EE7B7]">
                      Seen {q.frequency}x
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#11241B] dark:text-[#F2EFE7]">
                    {q.question}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#566E63] dark:text-[#71887D]">
                    Sources: {q.paperLabels.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Clearly Separated Practice Recommendations */}
          <section className="surface-3d-static rounded-2xl p-5 ">
            <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Suggested Practice Questions
            </h2>
            <p className="mt-0.5 text-xs text-[#566E63] dark:text-[#71887D]">
              AI-suggested practice based on frequently tested themes — not guaranteed exam questions.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {active.practiceQuestions.map((pq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#0F5132]/10 bg-[#F3EFE6] p-3.5 dark:border-[#78C8A0]/12 dark:bg-[#0E1A14]"
                >
                  <p className="text-[11px] font-semibold text-[#0F5132] dark:text-[#6EE7B7]">
                    {pq.topic} · {pq.marks} marks
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#11241B] dark:text-[#F2EFE7]">
                    {pq.question}
                  </p>
                  <p className="mt-1.5 text-xs text-[#566E63] dark:text-[#71887D]">{pq.rationale}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="surface-3d-static rounded-2xl border-dashed border-[#0F5132]/25 dark:border-[#78C8A0]/25 px-6 py-14 text-center ">
          <FileSearch className="mx-auto h-8 w-8 text-[#71887D]" />
          <p className="mt-3 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
            Upload previous year papers to begin
          </p>
          <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
            PDF text extraction runs in your browser, then AI groups repeated questions and topic weightage.
          </p>
        </div>
      )}
    </div>
  );
};

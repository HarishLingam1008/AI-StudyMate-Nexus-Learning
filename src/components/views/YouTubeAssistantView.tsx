import {
  AlertCircle,
  CheckCircle2,
  Download,
  Send,
  XCircle,
  Youtube,
} from 'lucide-react';
import React, { useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import { postJson } from '../../lib/apiClient';
import { exportMarkdownToPdf } from '../../lib/pdfExporter';
import { MarkdownView } from '../MarkdownView';

interface YtQuizQ {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export const YouTubeAssistantView: React.FC = () => {
  const { preferredLanguage, recordLearningActivity, showToast } = useApp();

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [fetching, setFetching] = useState(false);
  const [unavailableNote, setUnavailableNote] = useState<string | null>(null);
  const [tab, setTab] = useState<'summary' | 'quiz' | 'qa'>('summary');
  const [analyzing, setAnalyzing] = useState(false);
  const [summaryData, setSummaryData] = useState<{
    summary: string;
    notes: string;
    concepts: string[];
  } | null>(null);
  const [quiz, setQuiz] = useState<YtQuizQ[]>([]);
  const [quizAns, setQuizAns] = useState<Record<number, string>>({});
  const [qaInput, setQaInput] = useState('');
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    setUnavailableNote(null);
    setFetching(true);
    try {
      const data = await postJson<{
        available?: boolean;
        videoId?: string;
        title?: string;
        transcript?: string;
        language?: string;
        reason?: string;
      }>('/api/youtube/transcript', { url: url.trim() });
      if (data.title) {
        setTitle(data.title);
      }
      if (data.available === false || !data.transcript) {
        setUnavailableNote(
          data.reason ||
            'No captions or transcripts were available for this video. Please paste the transcript manually to analyze it.'
        );
        return;
      }
      setTranscript(data.transcript);
      setSummaryData(null);
      setQuiz([]);
      setQaHistory([]);
      showToast(`Captions extracted (${data.language || 'auto'}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch video captions.';
      setUnavailableNote(msg);
    } finally {
      setFetching(false);
    }
  };

  const runSummary = async () => {
    if (transcript.trim().length < 30) {
      setError('Extract or paste a transcript (at least 30 characters) first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const data = await postJson<{
        summary: string;
        notes: string;
        concepts: string[];
      }>('/api/youtube/analyze', {
        title: title.trim() || 'YouTube Lecture',
        transcript: transcript.trim(),
        action: 'summary',
        language: preferredLanguage,
      });
      setSummaryData(data);
      setTab('summary');
      await recordLearningActivity({
        type: 'youtube',
        title: `Video Notes: ${title.trim() || 'Lecture'}`,
        detail: `${data.concepts.length} key concepts extracted`,
        xpEarned: 15,
        studyMinutesAdd: 5,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const runQuiz = async () => {
    if (transcript.trim().length < 30) {
      setError('Extract or paste a transcript first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const data = await postJson<{ questions: YtQuizQ[] }>('/api/youtube/analyze', {
        title: title.trim() || 'YouTube Lecture',
        transcript: transcript.trim(),
        action: 'quiz',
        language: preferredLanguage,
      });
      setQuiz(data.questions || []);
      setQuizAns({});
      setTab('quiz');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const askQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaInput.trim() || transcript.trim().length < 30) return;
    const q = qaInput.trim();
    setQaInput('');
    setAnalyzing(true);
    setError(null);
    try {
      const data = await postJson<{ answer: string }>('/api/youtube/analyze', {
        title: title.trim() || 'YouTube Lecture',
        transcript: transcript.trim(),
        action: 'qa',
        question: q,
        language: preferredLanguage,
      });
      setQaHistory((prev) => [...prev, { q, a: data.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not answer question.');
    } finally {
      setAnalyzing(false);
    }
  };

  const exportNotes = async () => {
    if (!summaryData) return;
    const md = [
      `# ${title || 'YouTube Video Notes'}`,
      `## Summary\n${summaryData.summary}`,
      `## Key Concepts\n${summaryData.concepts.map((c) => `- ${c}`).join('\n')}`,
      `## Structured Notes\n${summaryData.notes}`,
    ].join('\n\n');
    await exportMarkdownToPdf({
      title: title || 'YouTube Notes',
      subtitle: 'Transcript-grounded study guide',
      fileNameBase: 'YouTube_Notes',
      markdown: md,
    });
    showToast('Video notes exported to PDF.');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Video Learning"
        title="YouTube Learning Assistant"
        subtitle="Extract real video captions from YouTube URLs (or paste a transcript) to generate grounded summaries, notes, quizzes, and Q&A."
        image="youtube"
        accent="crimson"
        icon={Youtube}
        stageScene="analytics"
      />

      {/* URL & Transcript Input */}
      <section className="space-y-4 surface-3d-static rounded-2xl p-5 sm:p-6 ">
        <form onSubmit={(e) => void fetchTranscript(e)} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Youtube className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-red-500" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] py-2.5 pl-9 pr-3.5 text-sm text-[#11241B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            />
          </div>
          <button
            type="submit"
            disabled={fetching || !url.trim()}
            className="rounded-xl btn-3d-primary px-5 py-2.5 text-sm font-semibold   disabled:opacity-40 whitespace-nowrap"
          >
            {fetching ? 'Fetching Captions…' : 'Extract Transcript'}
          </button>
        </form>

        {unavailableNote && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Automatic caption extraction unavailable</p>
              <p className="mt-0.5">{unavailableNote}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video / lecture title (auto-filled when captions are extracted)"
            className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
          />
          <textarea
            rows={5}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Extracted captions appear here — or paste a transcript manually to analyze honestly without fabricated content…"
            className="rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2.5 text-xs leading-relaxed text-[#1F362B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[#566E63] tabular-nums dark:text-[#71887D]">
            {transcript.length.toLocaleString()} characters
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void runSummary()}
              disabled={analyzing || transcript.trim().length < 30}
              className="btn-3d-primary rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              {analyzing && tab === 'summary' ? 'Generating…' : 'Summarize & Notes'}
            </button>
            <button
              onClick={() => void runQuiz()}
              disabled={analyzing || transcript.trim().length < 30}
              className="rounded-xl border border-[#0F5132]/14 px-4 py-2 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] disabled:opacity-40 dark:border-[#78C8A0]/18 dark:text-[#DCE6E0] dark:hover:bg-[#1E362B]"
            >
              Generate Quiz
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
            {error}
          </p>
        )}
      </section>

      {/* Output Tabs */}
      {(summaryData || quiz.length > 0 || transcript.trim().length >= 30) && (
        <section className="surface-3d-static rounded-2xl p-5 sm:p-6 ">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#0F5132]/10 pb-3 dark:border-[#78C8A0]/12">
            <div className="flex gap-1.5">
              {(['summary', 'quiz', 'qa'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    tab === t
                      ? 'bg-[#0F5132] text-white'
                      : 'text-[#465E52] hover:bg-[#ECE7DA] dark:text-[#9AB0A5] dark:hover:bg-[#1E362B]'
                  }`}
                >
                  {t === 'qa' ? 'Transcript Q&A' : t}
                </button>
              ))}
            </div>
            {summaryData && (
              <button
                onClick={() => void exportNotes()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
              >
                <Download className="h-3.5 w-3.5" />
                Export PDF
              </button>
            )}
          </div>

          {tab === 'summary' && (
            summaryData ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#566E63] dark:text-[#71887D]">Summary</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2D4439] dark:text-[#DCE6E0]">{summaryData.summary}</p>
                </div>
                {summaryData.concepts.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#566E63] dark:text-[#71887D]">Key Concepts</h3>
                    <p className="mt-1.5 text-sm text-[#2D4439] dark:text-[#DCE6E0]">
                      {summaryData.concepts.join(' · ')}
                    </p>
                  </div>
                )}
                <div className="border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#566E63] dark:text-[#71887D]">Structured Notes</h3>
                  <MarkdownView content={summaryData.notes} className="text-sm" />
                </div>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-[#566E63]">Click "Summarize &amp; Notes" to analyze the transcript.</p>
            )
          )}

          {tab === 'quiz' && (
            quiz.length > 0 ? (
              <div className="space-y-4">
                {quiz.map((q, idx) => {
                  const chosen = quizAns[idx];
                  const ok = chosen === q.correctAnswer;
                  return (
                    <div key={idx} className="rounded-xl border border-[#0F5132]/14 p-4 dark:border-[#78C8A0]/12">
                      <p className="text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{idx + 1}. {q.question}</p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isSel = chosen === opt;
                          const isRight = opt === q.correctAnswer;
                          let cls = 'border-[#0F5132]/14 bg-[#F3EFE6] text-[#2D4439] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#DCE6E0]';
                          if (chosen) {
                            if (isRight) cls = 'border-emerald-500 bg-[#E6F2EC] text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                            else if (isSel) cls = 'border-red-500 bg-[#FDECEA] text-red-900 dark:bg-[#E34234]/16 dark:text-red-200';
                          }
                          return (
                            <button
                              key={opt}
                              disabled={Boolean(chosen)}
                              onClick={() => setQuizAns((prev) => ({ ...prev, [idx]: opt }))}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium ${cls}`}
                            >
                              <span>{opt}</span>
                              {chosen && isRight && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#146C43]" />}
                              {chosen && isSel && !isRight && <XCircle className="h-3.5 w-3.5 shrink-0 text-[#E34234]" />}
                            </button>
                          );
                        })}
                      </div>
                      {chosen && (
                        <p className={`mt-2 text-xs ${ok ? 'text-[#0F5132] dark:text-emerald-400' : 'text-[#B52B20] dark:text-[#FF8579]'}`}>
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-[#566E63]">Click "Generate Quiz" to create questions strictly from the transcript.</p>
            )
          )}

          {tab === 'qa' && (
            <div className="space-y-4">
              <div className="max-h-72 space-y-3 overflow-y-auto">
                {qaHistory.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#566E63]">Ask any question grounded in the transcript.</p>
                )}
                {qaHistory.map((item, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl bg-[#F3EFE6] p-3.5 dark:bg-[#0E1A14]">
                    <p className="text-xs font-bold text-[#0F5132] dark:text-[#6EE7B7]">Q: {item.q}</p>
                    <MarkdownView content={item.a} className="text-xs" />
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void askQuestion(e)} className="flex gap-2">
                <input
                  type="text"
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="Ask about a topic covered in this video…"
                  className="flex-1 rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
                />
                <button
                  type="submit"
                  disabled={analyzing || !qaInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl btn-3d-primary px-4 py-2 text-xs font-semibold   disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  Ask
                </button>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

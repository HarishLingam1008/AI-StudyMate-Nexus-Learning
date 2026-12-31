import { Download, Image as ImageIcon, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { postJson } from '../../lib/apiClient';
import { exportMarkdownToPdf } from '../../lib/pdfExporter';
import { AIThinkingPanel } from '../companion/AIThinkingPanel';
import { PageBanner } from '../layout/PageBanner';
import { MarkdownView } from '../MarkdownView';

type ImageTask = 'explain' | 'solve' | 'extract_notes';

export const ImageLearnView: React.FC = () => {
  const { preferredLanguage, recordLearningActivity, showToast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/jpeg');
  const [base64Data, setBase64Data] = useState<string | null>(null);
  const [task, setTask] = useState<ImageTask>('solve');
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setError('Image must be under 7 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      const applyRaw = () => {
        const b64 = url.split(',')[1] || '';
        setPreviewUrl(url);
        setMimeType(file.type as 'image/png' | 'image/jpeg' | 'image/webp');
        setBase64Data(b64);
        setResult(null);
      };

      // Keep requests safely under Vercel's 4.5 MB serverless body limit by compressing large images
      if (file.size <= 2 * 1024 * 1024) {
        applyRaw();
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxEdge = 1800;
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          applyRaw();
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
        const compressedB64 = compressedUrl.split(',')[1] || '';
        if (compressedB64.length > 4_000_000) {
          setError('Image is too large even after compression. Please upload a smaller or cropped image.');
          return;
        }
        setPreviewUrl(compressedUrl);
        setMimeType('image/jpeg');
        setBase64Data(compressedB64);
        setResult(null);
      };
      img.onerror = applyRaw;
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (!base64Data) return;
    setError(null);
    setLoading(true);
    try {
      const data = await postJson<{ result: string }>('/api/image-learn', {
        mimeType,
        data: base64Data,
        task,
        prompt: prompt.trim() || undefined,
        language: preferredLanguage,
      });
      setResult(data.result);
      await recordLearningActivity({
        type: 'image',
        title: `Image-to-Learning (${task.replace('_', ' ')})`,
        detail: prompt.trim() || 'Visual OCR & concept explanation',
        xpEarned: 15,
        studyMinutesAdd: 4,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const exportPdf = async () => {
    if (!result) return;
    await exportMarkdownToPdf({
      title: `Image-to-Learning (${task.replace('_', ' ')})`,
      subtitle: prompt.trim() || 'Multimodal visual study notes',
      fileNameBase: 'Image_Study_Notes',
      markdown: result,
    });
    showToast('Exported visual notes to PDF.');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Visual Study Lab"
        title="Image-to-Learning"
        subtitle="Upload photos of textbook pages, handwritten notes, diagrams, or exam questions for OCR, step-by-step solving, and structured notes."
        image="image"
        accent="teal"
        icon={ImageIcon}
        stageScene="analytics"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="space-y-4 surface-3d-static rounded-2xl p-5 sm:p-6 ">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#0F5132]/26 bg-gradient-to-b from-[#FAF8F2] to-[#F1ECE0] px-4 py-9 text-center transition-all hover:border-[#0F5132]/60 hover:bg-[#EBF4EE]/70 dark:border-[#78C8A0]/24 dark:from-[#122019] dark:to-[#0E1A14] dark:hover:border-[#6EE7B7]/45"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded study material preview"
                className="max-h-64 rounded-xl object-contain"
              />
            ) : (
              <>
                <Upload className="h-8 w-8 text-[#71887D]" />
                <p className="mt-2 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
                  Upload Textbook, Note, or Question Image
                </p>
                <p className="mt-0.5 text-xs text-[#566E63] dark:text-[#71887D]">
                  PNG, JPEG, or WebP · max 7 MB
                </p>
              </>
            )}
          </button>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Analysis Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'solve', label: 'Solve Problem' },
                { id: 'explain', label: 'Explain Diagram' },
                { id: 'extract_notes', label: 'Extract Notes' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setTask(m.id)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                    task === m.id
                      ? 'border-[#0F5132] bg-[#0F5132] text-white'
                      : 'border-[#0F5132]/14 bg-[#F3EFE6] text-[#2D4439] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#DCE6E0]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#465E52] dark:text-[#9AB0A5]">
              Optional Instruction
            </label>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Explain question 3 in Tamil with simple examples"
              className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3.5 py-2.5 text-sm text-[#11241B] outline-none focus:border-[#0F5132] dark:border-[#78C8A0]/18 dark:bg-[#0E1A14] dark:text-[#F2EFE7]"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
              {error}
            </p>
          )}

          <button
            onClick={() => void analyze()}
            disabled={loading || !base64Data}
            className="w-full rounded-xl btn-3d-primary px-5 py-3 text-sm font-semibold   disabled:opacity-40"
          >
            {loading ? 'Analyzing Image…' : 'Analyze with Vision AI'}
          </button>
        </section>

        <section className="surface-3d-static rounded-2xl p-5 sm:p-6 ">
          <div className="mb-3 flex items-center justify-between border-b border-[#0F5132]/10 pb-3 dark:border-[#78C8A0]/12">
            <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Extracted Output &amp; Explanation
            </h2>
            {result && (
              <button
                onClick={() => void exportPdf()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </button>
            )}
          </div>
          {loading ? (
            <div className="py-8">
              <AIThinkingPanel
                message="Analyzing your image…"
                subMessage="Reading diagrams, equations, or handwritten notes"
              />
            </div>
          ) : result ? (
            <MarkdownView content={result} className="text-sm leading-relaxed" />
          ) : (
            <div className="py-16 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-[#71887D]" />
              <p className="mt-3 text-sm font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
                Upload an image to start learning
              </p>
              <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
                Clear photos give the best OCR accuracy. Unreadable text is reported honestly.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

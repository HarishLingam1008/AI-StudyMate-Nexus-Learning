import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { SUBJECT_CATEGORIES, type SubjectCategory } from '../data/subjects';
import type { CustomSubject } from '../types/app';

interface CustomSubjectModalProps {
  open: boolean;
  initialSubject?: CustomSubject | null;
  isCloudSynced?: boolean;
  onClose: () => void;
  onSave: (subject: CustomSubject, isNew: boolean) => Promise<void>;
}

const MAX_TOPICS = 40;

export const CustomSubjectModal: React.FC<CustomSubjectModalProps> = ({
  open,
  initialSubject,
  isCloudSynced = false,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(initialSubject);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SubjectCategory>('Computer and Technology');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [topics, setTopics] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTopicInput('');
    setEditingIdx(null);
    setEditingText('');
    if (initialSubject) {
      setName(initialSubject.name);
      setCategory(
        (SUBJECT_CATEGORIES as string[]).includes(initialSubject.category)
          ? (initialSubject.category as SubjectCategory)
          : 'General Education'
      );
      setDescription(initialSubject.description);
      setNotes(initialSubject.notes || '');
      setTopics([...initialSubject.topics]);
    } else {
      setName('');
      setCategory('Computer and Technology');
      setDescription('');
      setNotes('');
      setTopics([]);
    }
  }, [open, initialSubject]);

  if (!open) return null;

  const addTopicsFromInput = () => {
    const rawItems = topicInput
      .split(/[\n,]+/)
      .map((t) => t.trim().slice(0, 100))
      .filter(Boolean);
    if (!rawItems.length) return;

    const existingLower = new Set(topics.map((t) => t.toLowerCase()));
    const next = [...topics];
    let skipped = 0;

    for (const item of rawItems) {
      if (next.length >= MAX_TOPICS) break;
      if (existingLower.has(item.toLowerCase())) {
        skipped += 1;
        continue;
      }
      existingLower.add(item.toLowerCase());
      next.push(item);
    }

    setTopics(next);
    setTopicInput('');
    if (skipped > 0) {
      setError(`Skipped ${skipped} duplicate topic(s).`);
    } else if (rawItems.length > 0 && next.length === MAX_TOPICS) {
      setError(`Reached the maximum of ${MAX_TOPICS} topics per subject.`);
    } else {
      setError(null);
    }
  };

  const moveTopic = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= topics.length) return;
    setTopics((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeTopic = (index: number) => {
    setTopics((prev) => prev.filter((_, i) => i !== index));
    if (editingIdx === index) {
      setEditingIdx(null);
      setEditingText('');
    }
  };

  const commitTopicEdit = (index: number) => {
    const trimmed = editingText.trim().slice(0, 100);
    if (!trimmed) return;
    const duplicate = topics.some(
      (t, i) => i !== index && t.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError('Another topic already uses that name.');
      return;
    }
    setTopics((prev) => prev.map((t, i) => (i === index ? trimmed : t)));
    setEditingIdx(null);
    setEditingText('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Enter a subject name (at least 2 characters).');
      return;
    }

    // Allow users who typed a topic without clicking Add to include it automatically
    let finalTopics = [...topics];
    if (topicInput.trim()) {
      const pending = topicInput
        .split(/[\n,]+/)
        .map((t) => t.trim().slice(0, 100))
        .filter(Boolean);
      const existingLower = new Set(finalTopics.map((t) => t.toLowerCase()));
      for (const item of pending) {
        if (finalTopics.length >= MAX_TOPICS) break;
        if (!existingLower.has(item.toLowerCase())) {
          existingLower.add(item.toLowerCase());
          finalTopics.push(item);
        }
      }
    }

    if (finalTopics.length === 0) {
      setError('Add at least one topic to personalize this subject.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const subject: CustomSubject = {
        id:
          initialSubject?.id ||
          `csub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName.slice(0, 100),
        category,
        description: description.trim().slice(0, 400),
        topics: finalTopics.slice(0, MAX_TOPICS),
        notes: notes.trim().slice(0, 2000),
        createdAt: initialSubject?.createdAt || now,
        updatedAt: now,
      };
      await onSave(subject, !isEditing);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save this subject right now. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#07160F]/60 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-subject-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="modal-3d max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 animate-scale-pop"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="custom-subject-modal-title"
              className="font-display text-xl font-bold text-[#11241B] dark:text-[#F2EFE7]"
            >
              {isEditing ? 'Edit Custom Subject' : 'Create Custom Subject'}
            </h2>
            <p className="mt-1 text-xs text-[#566E63] dark:text-[#93ABA0]">
              Add your syllabus topics once to practice them in Quizzes, Flashcards, and AI Tutor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn-3d-secondary rounded-xl p-1.5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1.35fr_0.95fr]">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
                Subject Name *
              </label>
              <input
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Compiler Design, Microeconomics II"
                className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SubjectCategory)}
                className="input-3d w-full rounded-xl px-3 py-2.5 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              >
                {SUBJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
              Short Description
            </label>
            <input
              type="text"
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of what this course or exam covers…"
              className="input-3d w-full rounded-xl px-3.5 py-2.5 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
            />
          </div>

          {/* Personalized Topic List Manager */}
          <div className="surface-inset rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#11241B] dark:text-[#F2EFE7]">
                Personalized Topic List * ({topics.length}/{MAX_TOPICS})
              </label>
              <span className="text-[11px] text-[#566E63] dark:text-[#93ABA0]">
                Separate multiple topics with commas
              </span>
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onPaste={(e) => {
                  const text = e.clipboardData.getData('text');
                  if (text.includes('\n')) {
                    e.preventDefault();
                    const normalized = text
                      .split(/\r?\n+/)
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .join(', ');
                    setTopicInput((prev) => (prev.trim() ? `${prev.trim()}, ${normalized}` : normalized));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTopicsFromInput();
                  }
                }}
                placeholder="e.g., Lexical Analysis, Parsing, Syntax Trees"
                className="input-3d flex-1 rounded-xl px-3.5 py-2 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              />
              <button
                type="button"
                onClick={addTopicsFromInput}
                disabled={!topicInput.trim() || topics.length >= MAX_TOPICS}
                className="btn-3d-primary inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {topics.length === 0 ? (
              <p className="mt-3 text-xs text-[#566E63] dark:text-[#93ABA0]">
                No topics added yet. Add your chapters, units, or exam concepts above.
              </p>
            ) : (
              <ul className="surface-3d-static mt-3 max-h-56 divide-y divide-[#0F5132]/10 overflow-y-auto rounded-xl dark:divide-[#78C8A0]/12">
                {topics.map((topic, idx) => (
                  <li
                    key={`${topic}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    {editingIdx === idx ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingText}
                          maxLength={100}
                          autoFocus
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitTopicEdit(idx);
                            } else if (e.key === 'Escape') {
                              setEditingIdx(null);
                            }
                          }}
                          className="input-3d flex-1 rounded-lg px-2.5 py-1 text-xs text-[#11241B] outline-none dark:text-[#F2EFE7]"
                        />
                        <button
                          type="button"
                          onClick={() => commitTopicEdit(idx)}
                          aria-label="Save topic"
                          className="rounded-lg p-1 text-[#0F5132] hover:bg-[#E6F2EC] dark:text-[#6EE7B7] dark:hover:bg-[#198754]/20"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#11241B] dark:text-[#E6F0EA]">
                        <span className="mr-2 font-mono text-[11px] text-[#566E63] tabular-nums dark:text-[#86A395]">
                          {idx + 1}.
                        </span>
                        {topic}
                      </span>
                    )}

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTopic(idx, -1)}
                        aria-label="Move topic up"
                        className="rounded-lg p-1 text-[#566E63] hover:bg-[#E6F2EC] hover:text-[#0F5132] disabled:opacity-30 dark:hover:bg-[#1E3A2D] dark:hover:text-[#F2EFE7]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === topics.length - 1}
                        onClick={() => moveTopic(idx, 1)}
                        aria-label="Move topic down"
                        className="rounded-lg p-1 text-[#566E63] hover:bg-[#E6F2EC] hover:text-[#0F5132] disabled:opacity-30 dark:hover:bg-[#1E3A2D] dark:hover:text-[#F2EFE7]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIdx(idx);
                          setEditingText(topic);
                        }}
                        aria-label="Edit topic"
                        className="rounded-lg p-1 text-[#566E63] hover:bg-[#E6F2EC] hover:text-[#0F5132] dark:hover:bg-[#1E3A2D] dark:hover:text-[#6EE7B7]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTopic(idx)}
                        aria-label="Remove topic"
                        className="rounded-lg p-1 text-[#566E63] hover:bg-[#FDECEA] hover:text-[#E34234] dark:hover:bg-[#E34234]/20 dark:hover:text-[#FF8579]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
                Study Notes / Key Context (Optional)
              </label>
              <span className="font-mono text-[11px] text-[#566E63] tabular-nums dark:text-[#86A395]">
                {notes.length}/2000
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste key formulas, syllabus objectives, or definitions so AI flashcards & quizzes stay tightly aligned…"
              className="input-3d w-full resize-none rounded-xl px-3.5 py-2 text-xs leading-relaxed text-[#11241B] outline-none dark:text-[#F2EFE7]"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[#E34234]/30 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#A6271C] dark:border-[#E34234]/40 dark:bg-[#E34234]/15 dark:text-[#FFA39B]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F5132]/10 pt-4 dark:border-[#78C8A0]/12">
            <span className="text-[11px] text-[#566E63] dark:text-[#93ABA0]">
              {isCloudSynced
                ? 'Saves to Firestore (synced to your account)'
                : 'Saves to local storage (this browser only)'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-3d-secondary rounded-xl px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-3d-primary rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Subject'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

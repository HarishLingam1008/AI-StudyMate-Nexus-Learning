import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { PageBanner } from '../layout/PageBanner';
import { useApp } from '../../context/AppContext';
import { postJson } from '../../lib/apiClient';
import type { FlashcardItem } from '../../types/app';
import { EmptyStateIllustration } from '../companion/EmptyStateIllustration';

export const FlashcardsView: React.FC = () => {
  const {
    flashcardSets,
    documents,
    allSubjects,
    customSubjects,
    saveFlashcards,
    updateFlashcardStatus,
    removeFlashcardSet,
    preferredLanguage,
    showToast,
  } = useApp();

  const [activeSetId, setActiveSetId] = useState<string | null>(flashcardSets[0]?.id || null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [swipeDir, setSwipeDir] = useState<'next' | 'prev'>('next');
  const [shuffledOrder, setShuffledOrder] = useState<number[] | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  // Generator state
  const [showGenerator, setShowGenerator] = useState(flashcardSets.length === 0);
  const [sourceType, setSourceType] = useState<'subject' | 'document'>('subject');
  const [subjectId, setSubjectId] = useState('computer-science');
  const [docId, setDocId] = useState(documents[0]?.id || '');
  const [count, setCount] = useState(8);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!docId && documents.length > 0) {
      setDocId(documents[0].id);
    }
  }, [documents, docId]);

  const activeSet = flashcardSets.find((s) => s.id === activeSetId) || flashcardSets[0] || null;
  const displayCards: FlashcardItem[] = activeSet
    ? shuffledOrder
      ? shuffledOrder.map((i) => activeSet.cards[i]).filter(Boolean)
      : activeSet.cards
    : [];
  const currentCard = displayCards[cardIdx] || null;

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      let title = '';
      let content = '';
      if (sourceType === 'document') {
        const d = documents.find((x) => x.id === docId) || documents[0];
        if (!d) throw new Error('Upload a PDF document first to generate document flashcards.');
        title = d.title;
        content = d.chunks.slice(0, 10).map((c) => c.text).join('\n\n').slice(0, 16000) || d.previewText;
      } else {
        const s = allSubjects.find((x) => x.id === subjectId) || allSubjects[0];
        title = s.name;
        content = s.starterNotes;
      }

      const data = await postJson<{ cards?: Array<{ front: string; back: string; hint?: string }> }>(
        '/api/flashcards/generate',
        { title, sourceType, content, count, language: preferredLanguage }
      );

      const cards: FlashcardItem[] = (data.cards || []).map(
        (c, idx: number) => ({
          id: `fc-${Date.now()}-${idx}`,
          front: c.front,
          back: c.back,
          hint: c.hint || '',
          status: 'new',
        })
      );

      if (!cards.length) throw new Error('No flashcards returned. Try again.');

      const newSet = {
        id: `set-${Date.now()}`,
        title,
        sourceType,
        learnedCount: 0,
        cards,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveFlashcards(newSet);
      setActiveSetId(newSet.id);
      setCardIdx(0);
      setFlipped(false);
      setShuffledOrder(null);
      setShowGenerator(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      setError(msg);
      showToast(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleShuffle = () => {
    if (!activeSet) return;
    const indices = activeSet.cards.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setShuffledOrder(indices);
    setCardIdx(0);
    setFlipped(false);
    showToast('Deck shuffled.');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        eyebrow="Active Recall Decks"
        title="Flashcards"
        subtitle="Active-recall study decks generated from any subject or uploaded PDF document."
        image="quiz"
        accent="amber"
        icon={Layers}
        stageScene="flashcards"
        actions={
          <button
            onClick={() => setShowGenerator((v) => !v)}
            className="btn-banner-light inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Deck
          </button>
        }
      />

      {showGenerator && (
        <div className="surface-3d-static animate-dropdown rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#11241B] dark:text-[#F2EFE7]">
            Generate Flashcard Set
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#566E63] dark:text-[#93ABA0]">
                Source Type
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as 'subject' | 'document')}
                className="input-3d w-full rounded-xl px-3 py-2 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              >
                <option value="subject">Subject Topic</option>
                <option value="document" disabled={documents.length === 0}>
                  Uploaded PDF ({documents.length})
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#566E63] dark:text-[#71887D]">
                {sourceType === 'subject' ? 'Subject' : 'Document'}
              </label>
              {sourceType === 'subject' ? (
                <select
                  value={allSubjects.some((s) => s.id === subjectId) ? subjectId : allSubjects[0]?.id || ''}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
                >
                  {customSubjects.length > 0 && (
                    <optgroup label="My Custom Subjects">
                      {allSubjects
                        .filter((s) => s.isCustom)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Built-in Subjects">
                    {allSubjects
                      .filter((s) => !s.isCustom)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </optgroup>
                </select>
              ) : (
                <select
                  value={docId}
                  onChange={(e) => setDocId(e.target.value)}
                  className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#566E63] dark:text-[#71887D]">
                Number of Cards
              </label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#0F5132]/14 bg-[#F3EFE6] px-3 py-2 text-sm text-[#11241B] outline-none dark:border-[#78C8A0]/18 dark:bg-[#182B22] dark:text-[#F2EFE7]"
              >
                {[5, 8, 12, 16].map((n) => (
                  <option key={n} value={n}>
                    {n} cards
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && (
            <p className="mt-3 rounded-xl border border-[#E34234]/28 bg-[#FDECEA] px-3.5 py-2 text-xs text-[#B52B20] dark:border-[#E34234]/35 dark:bg-[#E34234]/16 dark:text-[#FFA39B]">
              {error}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            {flashcardSets.length > 0 && (
              <button
                onClick={() => setShowGenerator(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#465E52] hover:bg-[#ECE7DA] dark:text-[#9AB0A5] dark:hover:bg-[#1E362B]"
              >
                Cancel
              </button>
            )}
            <button
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="rounded-xl btn-3d-primary px-4 py-2 text-xs font-semibold   disabled:opacity-60"
            >
              {generating ? 'Generating…' : 'Create Flashcards'}
            </button>
          </div>
        </div>
      )}

      {flashcardSets.length === 0 ? (
        <div className="surface-3d-static rounded-2xl px-6 py-14 text-center ">
          <EmptyStateIllustration
            variant="flashcards"
            companionNote="Pick any subject or uploaded PDF above and I’ll build a crisp active-recall deck for you."
          />
          <p className="mt-4 font-display text-base font-semibold text-[#1F362B] dark:text-[#DCE6E0]">
            No saved flashcard sets yet
          </p>
          <p className="mt-1 text-xs text-[#566E63] dark:text-[#71887D]">
            Generate your first set above from any subject or uploaded PDF.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          {/* Deck Selector */}
          <div className="space-y-2">
            {flashcardSets.map((s) => (
              <div
                key={s.id}
                onClick={() => {
                  setActiveSetId(s.id);
                  setSwipeDir('next');
                  setCardIdx(0);
                  setFlipped(false);
                  setShuffledOrder(null);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl p-3 transition-all ${
                  activeSet?.id === s.id
                    ? 'nav-item-3d-active'
                    : 'surface-3d-subtle hover:-translate-y-0.5'
                }`}
              >
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${activeSet?.id === s.id ? 'text-white' : 'text-[#11241B] dark:text-[#F2EFE7]'}`}>
                    {s.title}
                  </p>
                  <p className={`text-xs tabular-nums ${activeSet?.id === s.id ? 'text-white/80' : 'text-[#566E63] dark:text-[#93ABA0]'}`}>
                    {s.learnedCount}/{s.cards.length} learned · {s.sourceType}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void removeFlashcardSet(s.id);
                  }}
                  className="rounded-lg p-1.5 text-[#71887D] hover:bg-[#FDECEA] hover:text-[#E34234] dark:hover:bg-red-950/40"
                  aria-label="Delete deck"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Interactive 3D Flip Card Stage */}
          {activeSet && currentCard && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#566E63] dark:text-[#71887D]">
                <span className="tabular-nums font-medium">
                  Card {cardIdx + 1} of {displayCards.length} · {activeSet.learnedCount}/{activeSet.cards.length} Learned
                </span>
                <button
                  onClick={handleShuffle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F5132]/14 bg-[#FCFBF7] px-3 py-1.5 text-xs font-semibold text-[#2D4439] hover:bg-[#F3EFE6] dark:border-[#78C8A0]/18 dark:bg-[#101E17] dark:text-[#DCE6E0]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Shuffle
                </button>
              </div>

              <div
                key={currentCard.id}
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0]?.clientX ?? null;
                  didSwipeRef.current = false;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                  const dx = endX - touchStartXRef.current;
                  touchStartXRef.current = null;
                  if (Math.abs(dx) >= 55) {
                    didSwipeRef.current = true;
                    if (dx < 0 && cardIdx < displayCards.length - 1) {
                      setSwipeDir('next');
                      setFlipped(false);
                      setCardIdx((i) => Math.min(displayCards.length - 1, i + 1));
                    } else if (dx > 0 && cardIdx > 0) {
                      setSwipeDir('prev');
                      setFlipped(false);
                      setCardIdx((i) => Math.max(0, i - 1));
                    }
                  }
                }}
                onClick={() => {
                  if (didSwipeRef.current) {
                    didSwipeRef.current = false;
                    return;
                  }
                  setFlipped((f) => !f);
                }}
                className={`perspective-1000 h-72 cursor-pointer select-none sm:h-80 ${
                  swipeDir === 'prev' ? 'animate-card-swipe-prev' : 'animate-card-swipe-next'
                }`}
              >
                <div
                  className={`preserve-3d flashcard-spring relative h-full w-full ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="backface-hidden surface-3d-hero absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-8 text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#0F5132] dark:text-[#6EE7B7]">
                      Question · {currentCard.status === 'learned' ? 'Learned' : currentCard.status === 'revision' ? 'Marked for Revision' : 'Tap to flip'}
                    </p>
                    <h2 className="mt-4 max-w-xl font-display text-xl font-bold leading-snug text-[#11241B] dark:text-[#F2EFE7] sm:text-2xl">
                      {currentCard.front}
                    </h2>
                    {currentCard.hint && (
                      <p className="mt-4 text-xs text-[#566E63] dark:text-[#93ABA0]">
                        Hint: {currentCard.hint}
                      </p>
                    )}
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-[#0F5132]/40 bg-gradient-to-br from-[#167347] via-[#0F5132] to-[#0A3B24] p-8 text-center text-[#F8F6F0] shadow-2xl">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FFD0CB]">Answer</p>
                    <p className="mt-4 max-w-xl text-base leading-relaxed font-medium text-white sm:text-lg">
                      {currentCard.back}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    disabled={cardIdx === 0}
                    onClick={() => {
                      setSwipeDir('prev');
                      setFlipped(false);
                      setCardIdx((i) => Math.max(0, i - 1));
                    }}
                    className="btn-3d-secondary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    disabled={cardIdx >= displayCards.length - 1}
                    onClick={() => {
                      setSwipeDir('next');
                      setFlipped(false);
                      setCardIdx((i) => Math.min(displayCards.length - 1, i + 1));
                    }}
                    className="btn-3d-secondary inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => void updateFlashcardStatus(activeSet.id, currentCard.id, 'revision')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                      currentCard.status === 'revision'
                        ? 'btn-3d-accent'
                        : 'btn-3d-secondary'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Mark for Revision
                  </button>
                  <button
                    onClick={() => void updateFlashcardStatus(activeSet.id, currentCard.id, 'learned')}
                    className="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark as Learned
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

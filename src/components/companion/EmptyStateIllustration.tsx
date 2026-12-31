import { BookOpen } from 'lucide-react';
import React, { useState } from 'react';
import { STUDY_BOOKS_3D_ASSET, StudyCompanionAvatar } from './StudyCompanion';

export type EmptyVariant = 'pdfs' | 'quizzes' | 'progress' | 'flashcards' | 'groups';

interface EmptyStateIllustrationProps {
  variant: EmptyVariant;
  compact?: boolean;
  companionNote?: string;
}

export const EmptyStateIllustration: React.FC<EmptyStateIllustrationProps> = ({
  variant,
  compact = false,
  companionNote,
}) => {
  const [booksImgError, setBooksImgError] = useState(false);

  const renderArtwork = () => {
    if (variant === 'pdfs') {
      return (
        <div className={`relative mx-auto ${compact ? 'h-20 w-20' : 'h-28 w-28'}`}>
          <div
            aria-hidden="true"
            className="edu-bulb-glow pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-tr from-[#0F5132]/20 via-amber-200/20 to-[#E34234]/15 blur-lg"
          />
          <div className="edu-float-slow relative h-full w-full overflow-hidden rounded-3xl bg-[#F5F2EB] ring-1 ring-[#0F5132]/15 shadow-lg dark:ring-[#78C8A0]/25" style={{ '--edu-rot': '0deg', '--edu-dur': '5.8s' } as React.CSSProperties}>
            {booksImgError ? (
              <div className="flex h-full w-full items-center justify-center bg-[#E6F2EC] text-[#0F5132]">
                <BookOpen className="h-10 w-10" />
              </div>
            ) : (
              <img
                src={STUDY_BOOKS_3D_ASSET}
                alt="Stack of study books with graduation cap and glowing lightbulb"
                referrerPolicy="no-referrer"
                onError={() => setBooksImgError(true)}
                className="h-full w-full object-cover select-none"
              />
            )}
          </div>
        </div>
      );
    }

    if (variant === 'quizzes') {
      return (
        <div className={`relative mx-auto flex items-center justify-center ${compact ? 'h-20 w-24' : 'h-28 w-32'}`}>
          <div className="edu-float-slow" style={{ '--edu-rot': '-4deg', '--edu-dur': '6s' } as React.CSSProperties}>
            <svg width={compact ? 86 : 112} height={compact ? 74 : 96} viewBox="0 0 112 96" fill="none">
              <defs>
                <linearGradient id="quizBack" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1B7F50" />
                  <stop offset="100%" stopColor="#0F5132" />
                </linearGradient>
              </defs>
              <rect x="20" y="16" width="66" height="68" rx="14" transform="rotate(-8 20 16)" fill="#DCECE4" />
              <rect x="24" y="10" width="66" height="68" rx="14" fill="#FCFBF7" stroke="#0F5132" strokeOpacity="0.18" strokeWidth="2" />
              <rect x="36" y="24" width="38" height="6" rx="3" fill="#0F5132" fillOpacity="0.2" />
              <rect x="36" y="38" width="42" height="5" rx="2.5" fill="#0F5132" fillOpacity="0.12" />
              <rect x="36" y="50" width="32" height="5" rx="2.5" fill="#0F5132" fillOpacity="0.12" />
              <circle cx="84" cy="64" r="17" fill="url(#quizBack)" />
              <path d="M77 64.5L82 69.5L91.5 59" stroke="#F8F6F0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="30" cy="18" r="6" fill="#E34234" />
            </svg>
          </div>
        </div>
      );
    }

    if (variant === 'progress') {
      return (
        <div className={`relative mx-auto flex items-center justify-center ${compact ? 'h-16 w-24' : 'h-28 w-36'}`}>
          <div className="edu-float-slow" style={{ '--edu-rot': '0deg', '--edu-dur': '6.4s' } as React.CSSProperties}>
            <svg width={compact ? 88 : 124} height={compact ? 64 : 92} viewBox="0 0 124 92" fill="none">
              <defs>
                <linearGradient id="progBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#27A368" />
                  <stop offset="100%" stopColor="#0F5132" />
                </linearGradient>
              </defs>
              <rect x="10" y="10" width="104" height="72" rx="16" fill="#FCFBF7" stroke="#0F5132" strokeOpacity="0.16" strokeWidth="2" />
              <rect x="26" y="50" width="14" height="18" rx="5" fill="#DCECE4" />
              <rect x="46" y="38" width="14" height="30" rx="5" fill="#9FD3B8" />
              <rect x="66" y="28" width="14" height="40" rx="5" fill="url(#progBar)" />
              <rect x="86" y="42" width="14" height="26" rx="5" fill="#E34234" fillOpacity="0.82" />
              <path d="M26 42L52 30L74 21L96 30" stroke="#E34234" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="74" cy="21" r="4.5" fill="#E34234" stroke="#FCFBF7" strokeWidth="2" />
            </svg>
          </div>
        </div>
      );
    }

    if (variant === 'flashcards') {
      return (
        <div className={`relative mx-auto flex items-center justify-center ${compact ? 'h-20 w-24' : 'h-28 w-36'}`}>
          <div className="edu-float-slow" style={{ '--edu-rot': '2deg', '--edu-dur': '5.8s' } as React.CSSProperties}>
            <svg width={compact ? 88 : 124} height={compact ? 70 : 96} viewBox="0 0 124 96" fill="none">
              <defs>
                <linearGradient id="cardFront" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1B7F50" />
                  <stop offset="100%" stopColor="#0A3B24" />
                </linearGradient>
              </defs>
              <rect x="12" y="24" width="66" height="48" rx="12" transform="rotate(-12 12 24)" fill="#F0EBE0" stroke="#0F5132" strokeOpacity="0.16" strokeWidth="2" />
              <rect x="44" y="12" width="66" height="48" rx="12" transform="rotate(10 44 12)" fill="#E6F2EC" stroke="#0F5132" strokeOpacity="0.18" strokeWidth="2" />
              <rect x="26" y="22" width="72" height="52" rx="14" fill="url(#cardFront)" />
              <rect x="42" y="38" width="40" height="5.5" rx="2.75" fill="#F8F6F0" fillOpacity="0.9" />
              <rect x="48" y="49" width="28" height="4.5" rx="2.25" fill="#86EFAC" fillOpacity="0.6" />
              <circle cx="88" cy="30" r="5" fill="#E34234" />
            </svg>
          </div>
        </div>
      );
    }

    // 'groups'
    return (
      <div className={`relative mx-auto flex items-center justify-center ${compact ? 'h-20 w-24' : 'h-28 w-36'}`}>
        <div className="edu-float-slow" style={{ '--edu-rot': '0deg', '--edu-dur': '6.2s' } as React.CSSProperties}>
          <svg width={compact ? 88 : 124} height={compact ? 68 : 94} viewBox="0 0 124 94" fill="none">
            <path d="M36 52L62 32L88 52M36 52L88 52" stroke="#0F5132" strokeOpacity="0.22" strokeWidth="2.5" strokeDasharray="4 4" />
            <circle cx="62" cy="30" r="16" fill="#0F5132" />
            <circle cx="62" cy="26" r="5.5" fill="#F8F6F0" />
            <path d="M52 38C54.5 34.5 58 33.5 62 33.5C66 33.5 69.5 34.5 72 38" stroke="#F8F6F0" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="32" cy="56" r="13" fill="#E6F2EC" stroke="#0F5132" strokeOpacity="0.25" strokeWidth="2" />
            <circle cx="32" cy="53" r="4.2" fill="#0F5132" />
            <path d="M24 63C26 60 28.8 59 32 59C35.2 59 38 60 40 63" stroke="#0F5132" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="92" cy="56" r="13" fill="#FDECEA" stroke="#E34234" strokeOpacity="0.3" strokeWidth="2" />
            <circle cx="92" cy="53" r="4.2" fill="#E34234" />
            <path d="M84 63C86 60 88.8 59 92 59C95.2 59 98 60 100 63" stroke="#E34234" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center">
      {renderArtwork()}
      {companionNote && !compact && (
        <div className="mt-4 inline-flex max-w-md items-center gap-2.5 rounded-2xl border border-[#0F5132]/12 bg-[#F3EFE6]/85 px-3.5 py-2 text-left dark:border-[#78C8A0]/18 dark:bg-[#0E1A14]/80">
          <StudyCompanionAvatar mood={variant === 'pdfs' || variant === 'flashcards' ? 'studying' : 'welcome'} size="sm" />
          <p className="text-xs leading-relaxed text-[#3F574B] dark:text-[#A9C2B5]">
            {companionNote}
          </p>
        </div>
      )}
    </div>
  );
};

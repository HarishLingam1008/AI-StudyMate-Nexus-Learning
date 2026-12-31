import React from 'react';
import { StudyCompanionAvatar } from './StudyCompanion';

interface AIThinkingPanelProps {
  message?: string;
  subMessage?: string;
  compact?: boolean;
}

export const AIThinkingPanel: React.FC<AIThinkingPanelProps> = ({
  message = 'Thinking through a clear step-by-step explanation…',
  subMessage = 'Crafting a personalized answer for you',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-message-in flex items-center gap-4 rounded-2xl border border-[#0F5132]/15 bg-[#F3EFE6]/90 dark:border-[#78C8A0]/20 dark:bg-[#0E1A14]/90 ${
        compact ? 'px-4 py-3' : 'px-5 py-4'
      }`}
    >
      <StudyCompanionAvatar mood="thinking" size={compact ? 'sm' : 'md'} alt="AI Companion thinking" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">{message}</p>
        <p className="mt-0.5 text-xs text-[#566E63] dark:text-[#93ABA0]">{subMessage}</p>
        <div className="thinking-wave-bar mt-2.5 h-1.5 w-full max-w-xs rounded-full bg-[#0F5132]/12 dark:bg-[#78C8A0]/15" />
      </div>
    </div>
  );
};

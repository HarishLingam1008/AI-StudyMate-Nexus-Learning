import { Download, Share, Smartphone, X } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, bannerDismissed, dismissBanner, install } =
    usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || bannerDismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <div className="no-print surface-3d animate-stagger stagger-1 mb-5 flex flex-col gap-3 rounded-2xl px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="icon-3d-green flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-[#11241B] dark:text-[#F2EFE7]">
              Want to use AI StudyMate like a mobile app?
            </p>
            <p className="text-xs text-[#4A6156] dark:text-[#A9C2B5]">
              Install for full-screen standalone mode and offline access to cached lessons.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isInstallable ? (
            <button
              onClick={() => void install()}
              className="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Install Now
            </button>
          ) : (
            <button
              onClick={() => setShowIOSGuide(true)}
              className="btn-3d-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Share className="h-3.5 w-3.5" />
              Install Now
            </button>
          )}
          <button
            onClick={dismissBanner}
            className="btn-3d-secondary rounded-xl p-2"
            aria-label="Dismiss installation banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#07160F]/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-3d w-full max-w-sm rounded-3xl p-6 animate-scale-pop">
            <h3 className="font-display text-lg font-bold text-[#11241B] dark:text-[#F2EFE7]">
              Install on iPhone or iPad
            </h3>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#395246] dark:text-[#B9CFC3]">
              <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
              <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
              <li>3. Tap <strong>Add</strong> in the top-right corner to launch in standalone mode.</li>
            </ol>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="btn-3d-primary mt-5 w-full rounded-xl py-2.5 text-sm font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

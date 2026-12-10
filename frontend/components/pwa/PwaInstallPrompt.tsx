'use client';

import React, { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_STORAGE_KEY = 'bhomji_pwa_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosPrompt, setIsIosPrompt] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register Service Worker for PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Do not show install banner if already running in standalone app mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    // Respect user dismissal cooldown
    const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) {
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Detect iOS Safari where beforeinstallprompt is not supported
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (isIos && isSafari) {
      setIsIosPrompt(true);
      setIsVisible(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-18 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40 animate-in fade-in slide-in-from-bottom-3">
      <div className="bg-surface-container-lowest border border-primary/20 shadow-xl rounded-2xl p-3.5 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-white border border-surface-container p-1 shrink-0 overflow-hidden shadow-2xs">
          <img
            src="/icons/icon-192x192.png"
            alt="Bhomji Mart"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-extrabold text-primary truncate">
            Add Bhomji Mart Shortcut
          </p>
          <p className="text-[11px] text-on-surface-variant leading-snug mt-0.5">
            {isIosPrompt
              ? 'Tap Share and select "Add to Home Screen" for quick access.'
              : 'Install app shortcut on your home screen for faster shopping.'}
          </p>
        </div>

        {!isIosPrompt && deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold shrink-0 transition cursor-pointer shadow-2xs"
          >
            Install
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          className="w-7 h-7 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0 cursor-pointer"
          aria-label="Dismiss install prompt"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </div>
  );
};

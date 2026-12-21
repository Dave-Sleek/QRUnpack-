import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect standalone mode (already installed)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    // Detect iOS devices
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as an installed PWA, hide the button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="glass-primary-btn min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>Install App</span>
      </button>
    );
  }

  // iOS Safari flow (beforeinstallprompt is not supported by WebKit)
  if (isIOS) {
    const modalContent = showIOSGuide && typeof document !== 'undefined' ? ReactDOM.createPortal(
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/45 p-4 pt-20 pb-6 backdrop-blur-md overflow-y-auto">
        <div className="glass-modal w-full max-w-sm rounded-[28px] p-6 space-y-4 my-auto">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Install QRUnpack on iOS
            </h3>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="glass-control min-h-[36px] min-w-[36px] rounded-full text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white inline-flex items-center justify-center cursor-pointer"
              aria-label="Close guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            1. Tap the <strong className="text-slate-950 dark:text-white">Share</strong> button in your Safari toolbar below.<br />
            2. Scroll down and tap <strong className="text-slate-950 dark:text-white">Add to Home Screen</strong>.
          </p>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="glass-primary-btn w-full min-h-[46px] rounded-[16px] text-sm font-semibold cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>,
      document.body
    ) : null;

    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="glass-control min-h-[40px] px-3.5 py-2 rounded-full text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
        >
          <Smartphone className="w-4 h-4 text-[#007AFF] dark:text-[#64b5ff]" />
          <span>Install App</span>
        </button>

        {modalContent}
      </>
    );
  }

  return null;
};

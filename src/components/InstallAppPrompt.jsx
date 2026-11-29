import React, { useState, useEffect } from 'react';
import { Download, Share, PlusSquare, MoreVertical, X } from 'lucide-react';

export default function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [platform, setPlatform] = useState('other');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Hide completely once opened from the installed Home Screen app
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isAndroid = /Android/i.test(ua);

    if (!isIos && !isAndroid) return;
    setPlatform(isIos ? 'ios' : 'android');

    // Capture native Android Chrome install prompt if available
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Show automatically after 1.5s even on iOS Safari or browsers without native prompt
    const timer = setTimeout(() => {
      setVisible(true);
    }, 1500);

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      clearTimeout(timer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!visible) return null;

  return (
    <div className="fixed left-3 right-3 bottom-20 z-50 max-w-md mx-auto animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-card border border-border rounded-2xl p-3.5 shadow-xl flex items-start gap-3">
        <img
          src="/ukart-logo.webp"
          alt="Ukart"
          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-border"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-foreground leading-tight">
                Install the Ukart App
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Get 30-min Ajah &amp; Island delivery with one tap from your home screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVisible(false)}
              aria-label="Close install banner"
              className="p-1 -mr-1 -mt-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {deferredPrompt ? (
            <button
              type="button"
              onClick={handleInstallClick}
              className="mt-2.5 w-full py-2.5 px-3 rounded-xl bg-[#2E7D32] text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
            >
              <Download className="w-3.5 h-3.5" /> Install Ukart App
            </button>
          ) : platform === 'ios' ? (
            <div className="mt-2.5 bg-secondary/70 rounded-xl px-2.5 py-2 text-[11px] text-foreground flex items-center flex-wrap gap-1.5">
              <span>Tap</span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#2E7D32]">
                <Share className="w-3.5 h-3.5" /> Share
              </span>
              <span>then</span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#2E7D32]">
                <PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen
              </span>
            </div>
          ) : (
            <div className="mt-2.5 bg-secondary/70 rounded-xl px-2.5 py-2 text-[11px] text-foreground flex items-center flex-wrap gap-1.5">
              <span>Tap</span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#2E7D32]">
                <MoreVertical className="w-3.5 h-3.5" /> Menu (⋮)
              </span>
              <span>then</span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#2E7D32]">
                <Download className="w-3.5 h-3.5" /> Add to Home screen
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

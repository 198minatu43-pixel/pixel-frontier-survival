import React, { useState } from 'react';
import { Download, ExternalLink, Smartphone, X, WifiOff, Copy, Check } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    soundEngine.playUiClick();
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
    } else {
      setShowGuide(true);
    }
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '/';

  const handleCopy = async () => {
    soundEngine.playUiClick();
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-2 px-4 py-2 bg-[#0d1f18]/95 hover:bg-[#143326] border-2 border-[#4ade80]/70 rounded-xl text-xs font-pixel text-[#d1fae5] shadow-lg cursor-pointer whitespace-nowrap'
            : 'flex items-center justify-center gap-2.5 w-full px-5 py-3 bg-[#1b2936] hover:bg-[#243647] border-2 border-[#38bdf8]/60 text-[#e0f2fe] font-pixel text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 text-[#38bdf8] shrink-0" />
        <span>Install on Home Screen</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-[#161f27] border-2 border-[#c4a46c]/60 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#38bdf8]" />
                <h3 className="font-pixel text-base sm:text-lg text-[#fef3c7]">
                  Install Verdant Bastion
                </h3>
              </div>
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowGuide(false);
                }}
                aria-label="Close Install Guide"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Add this game to your phone or computer Home Screen to launch full-screen and play offline at home.
            </p>

            {isInIframe && (
              <div className="p-3 bg-[#10171d] border border-[#38bdf8]/40 space-y-2">
                <p className="text-xs text-[#bae6fd]">
                  Browsers block app installation inside a preview box. Open the game in Chrome or Safari directly first:
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 bg-[#0284c7] hover:bg-[#0ea5e9] border border-[#7dd3fc] text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open in New Tab
                  </a>
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-[#242f3a] hover:bg-[#31404e] border border-white/20 text-xs font-semibold text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#4ade80]" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-300 bg-[#10171d] p-3.5 border border-white/10">
              {isIOS ? (
                <>
                  <p className="font-semibold text-[#fef3c7]">iPhone / iPad (Safari):</p>
                  <p>1. Open the link in <strong>Safari</strong> (full browser tab).</p>
                  <p>2. Tap the <strong>Share</strong> icon, then tap <strong>Add to Home Screen</strong>.</p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#fef3c7]">Android (Chrome) &amp; PC:</p>
                  <p>1. Open the game in its own browser tab (using <strong>Open in New Tab</strong> above, or publish the app for a public link).</p>
                  <p>2. Tap Chrome&apos;s <strong>⋮</strong> menu → <strong>Add to Home screen</strong> → <strong>Install</strong> (or click the Install icon in the desktop address bar).</p>
                </>
              )}
            </div>

            <button
              onClick={() => {
                soundEngine.playUiClick();
                setShowGuide(false);
              }}
              className="w-full py-2.5 bg-[#2d6a4f] hover:bg-[#388060] border border-[#52b788] text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 px-3 py-1.5 bg-amber-950/95 border border-amber-400 text-xs font-medium text-amber-100 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 text-amber-300" />
      <span>Offline Mode — Playing locally</span>
    </div>
  );
};

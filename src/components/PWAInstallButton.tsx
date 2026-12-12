import React, { useState } from 'react';
import { Language } from '../types';
import { t } from '../i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, Share, Copy, Check, X } from 'lucide-react';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'navbar' | 'sidebar' | 'auth';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'navbar',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Suppress button when already running in standalone installed PWA mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition'
      : variant === 'auth'
      ? 'inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition'
      : 'flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm shadow-blue-500/20 transition shrink-0';

  return (
    <>
      <button onClick={handleClick} className={buttonClasses} title={t('installApp', lang)}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={variant === 'navbar' ? 'hidden sm:inline' : ''}>{t('installApp', lang)}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl text-slate-900">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="My Crypto Wallet"
                  className="w-12 h-12 rounded-2xl shadow-md shrink-0"
                />
                <div>
                  <h3 className="text-base font-black text-slate-900">{t('installModalTitle', lang)}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{t('installModalDesc', lang)}</p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900 transition shrink-0"
                aria-label={t('close', lang)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Share className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{t('installIOSGuideTitle', lang)}</span>
                </div>
                <p>{t('installIOSStep1', lang)}</p>
                <p>{t('installIOSStep2', lang)}</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{t('installBrowserGuideTitle', lang)}</span>
                </div>
                <p className="leading-relaxed">{t('installBrowserStep1', lang)}</p>
                <p className="leading-relaxed font-medium text-slate-800">{t('installBrowserStep2', lang)}</p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? window.location.origin : ''}
                    className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2 text-[11px] font-mono text-slate-600 truncate focus:outline-none"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 text-xs font-bold transition shrink-0"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? t('copied', lang) : t('copyAppUrl', lang)}</span>
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-2xl bg-slate-100 hover:bg-slate-200 py-2.5 text-xs font-bold text-slate-800 transition"
            >
              {t('close', lang)}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

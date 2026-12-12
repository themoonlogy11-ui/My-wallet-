import React from 'react';
import { Language } from '../types';
import { t } from '../i18n';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface OfflineIndicatorProps {
  lang: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-lg border border-amber-400">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse shrink-0" />
      <span>{t('offlineBanner', lang)}</span>
    </div>
  );
};

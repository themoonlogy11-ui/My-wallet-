import React from 'react';
import { Language, SessionInfo, User } from '../types';
import { t } from '../i18n';
import { ShieldCheck, KeyRound, Smartphone, Globe, Lock } from 'lucide-react';

interface SecurityViewProps {
  user: User;
  sessions: SessionInfo[];
  lang: Language;
  onToggle2FA: () => Promise<void>;
}

export const SecurityView: React.FC<SecurityViewProps> = ({ user, sessions, lang, onToggle2FA }) => {
  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xl space-y-6 overflow-hidden">
        <div className="flex items-center space-x-3 min-w-0">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">{t('menuSecurity', lang)}</h2>
            <p className="text-xs text-slate-500 truncate">HSM/KMS key protection, 2FA, and active session monitoring</p>
          </div>
        </div>

        {/* 2FA Card */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="flex items-start space-x-3 min-w-0">
            <KeyRound className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 text-sm">{t('twoFactorAuth', lang)}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Protects external withdrawals, address allowlisting, and login authentication.
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3 shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                user.twoFactorEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {user.twoFactorEnabled ? t('enabled', lang) : t('disabled', lang)}
            </span>
            <button
              onClick={onToggle2FA}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-sm"
            >
              {t('toggle2fa', lang)}
            </button>
          </div>
        </div>

        {/* KMS / Key Management Policy */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-start space-x-3 min-w-0">
          <Lock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-900 min-w-0">
            <div className="font-bold mb-0.5">HSM/KMS Hardware Custody Active</div>
            <p className="text-blue-700">
              Private keys are isolated inside hardware security modules and are never exposed to client browsers, mobile apps, or logs.
            </p>
          </div>
        </div>

        {/* Active Sessions */}
        <div>
          <h3 className="text-xs font-black text-slate-600 uppercase tracking-wider mb-3">{t('activeSessions', lang)}</h3>
          <div className="space-y-2.5">
            {sessions.map(ses => (
              <div
                key={ses.id}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <Smartphone className="w-5 h-5 text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-xs flex flex-wrap items-center gap-1.5">
                      <span className="truncate">{ses.device}</span>
                      {ses.current && (
                        <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[10px]">Current</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>IP: {ses.ip}</span>
                      <span>•</span>
                      <span className="inline-flex items-center"><Globe className="w-3 h-3 mr-1" />{ses.location}</span>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 font-mono shrink-0">
                  {new Date(ses.lastActive).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Language, User, WalletAddress } from '../types';
import { t } from '../i18n';
import { UserCircle, CheckCircle2, Clock, Mail, Phone, Shield } from 'lucide-react';

interface ProfileViewProps {
  user: User;
  addresses: WalletAddress[];
  lang: Language;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ user, addresses, lang }) => {
  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xl space-y-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 min-w-0">
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 shrink-0">
              <UserCircle className="w-8 h-8 sm:w-9 sm:h-9" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">{user.name}</h2>
              <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold mt-0.5 truncate">Role: {user.role}</div>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {user.kycStatus === 'verified' ? (
              <span className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3.5 py-1.5 rounded-full text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('kycVerified', lang)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1.5 bg-amber-50 text-amber-700 border border-amber-200 px-3.5 py-1.5 rounded-full text-xs font-bold">
                <Clock className="w-4 h-4" />
                <span>{t('kycPending', lang)}</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center space-x-3 min-w-0">
            <Mail className="w-5 h-5 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 font-semibold">{t('email', lang)}</div>
              <div className="text-xs font-bold text-slate-900 truncate">{user.email}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center space-x-3 min-w-0">
            <Phone className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 font-semibold">{t('phoneNumber', lang)}</div>
              <div className="text-xs font-bold text-slate-900 truncate">{user.phone}</div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-black text-slate-600 uppercase tracking-wider mb-3 flex items-center">
            <Shield className="w-4 h-4 mr-1.5 text-blue-600 shrink-0" />
            <span className="truncate">Assigned Custodial Derivation Paths</span>
          </h3>
          <div className="space-y-2">
            {addresses.map(addr => (
              <div
                key={addr.id}
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs min-w-0"
              >
                <div className="shrink-0">
                  <span className="font-bold text-slate-900 mr-2">{addr.asset}</span>
                  <span className="text-slate-500">({addr.network})</span>
                </div>
                <div className="font-mono text-slate-600 text-[11px] truncate min-w-0">
                  {addr.derivationPath || "m/44'/60'/0'/0/0"} • {addr.address}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

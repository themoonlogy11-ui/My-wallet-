import React from 'react';
import { Language, NavTab, User } from '../types';
import { t } from '../i18n';
import { Shield, Globe, Smartphone, Monitor, LogOut, Lock, Menu } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  user: User | null;
  lang: Language;
  onToggleLang: () => void;
  viewMode: 'web' | 'mobile';
  onToggleViewMode: () => void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenSidebar: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  lang,
  onToggleLang,
  viewMode,
  onToggleViewMode,
  activeTab,
  onSelectTab,
  onOpenSidebar,
  onLogout
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 text-slate-900 px-4 py-3 shadow-xs">
      <div className="max-w-full mx-auto flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          {user && (
            <button
              onClick={onOpenSidebar}
              className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition shrink-0"
              aria-label="Open Sidebar Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div
            className="flex items-center space-x-2.5 cursor-pointer min-w-0"
            onClick={() => onSelectTab('dashboard')}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-black text-sm sm:text-base tracking-tight text-slate-900 truncate">
                {t('appName', lang)}
              </h1>
              <p className="text-[10px] text-blue-600 font-mono tracking-widest font-semibold hidden sm:block truncate">
                {t('appSubtitle', lang)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <PWAInstallButton lang={lang} variant="navbar" />

          {/* Language Switcher */}
          <button
            onClick={onToggleLang}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200 transition"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{t('switchLang', lang)}</span>
          </button>

          {/* View Mode Switcher */}
          <button
            onClick={onToggleViewMode}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-200 transition hidden sm:flex"
            title={viewMode === 'web' ? t('viewModeMobile', lang) : t('viewModeWeb', lang)}
          >
            {viewMode === 'web' ? (
              <>
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('viewModeMobile', lang)}</span>
              </>
            ) : (
              <>
                <Monitor className="w-3.5 h-3.5 text-blue-600" />
                <span>{t('viewModeWeb', lang)}</span>
              </>
            )}
          </button>

          {user && (
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
              <div className="hidden md:block text-right">
                <div className="text-xs font-bold text-slate-900">{user.name}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{user.role}</div>
              </div>

              {user.role === 'admin' && (
                <button
                  onClick={() => onSelectTab(activeTab === 'admin' ? 'dashboard' : 'admin')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition hidden sm:inline-flex items-center ${
                    activeTab === 'admin'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                  }`}
                >
                  <Lock className="w-3 h-3 mr-1" />
                  {activeTab === 'admin' ? t('userDashboard', lang) : t('adminPanel', lang)}
                </button>
              )}

              <button
                onClick={onLogout}
                className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition"
                title={t('logout', lang)}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

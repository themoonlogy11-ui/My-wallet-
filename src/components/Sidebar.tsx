import React from 'react';
import { Language, NavTab, User } from '../types';
import { t } from '../i18n';
import {
  LayoutDashboard,
  CandlestickChart,
  Coins,
  ArrowDownLeft,
  Send,
  History,
  ShieldCheck,
  UserCircle,
  Lock,
  X,
  Shield,
  LogOut
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  user: User;
  lang: Language;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenReceive: () => void;
  onOpenSend: () => void;
  onLogout: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  lang,
  activeTab,
  onSelectTab,
  onOpenReceive,
  onOpenSend,
  onLogout,
  isMobileOpen,
  onCloseMobile
}) => {
  const mainItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; action?: () => void }> = [
    { id: 'dashboard', label: t('menuDashboard', lang), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'futures', label: t('menuFutures', lang), icon: <CandlestickChart className="w-4 h-4 text-indigo-600" /> },
    { id: 'assets', label: t('menuAssets', lang), icon: <Coins className="w-4 h-4" /> },
    {
      id: 'receive',
      label: t('menuReceive', lang),
      icon: <ArrowDownLeft className="w-4 h-4 text-emerald-600" />,
      action: () => {
        onOpenReceive();
        onCloseMobile();
      }
    },
    {
      id: 'send',
      label: t('menuSend', lang),
      icon: <Send className="w-4 h-4 text-blue-600" />,
      action: () => {
        onOpenSend();
        onCloseMobile();
      }
    },
    { id: 'transactions', label: t('menuTransactions', lang), icon: <History className="w-4 h-4" /> }
  ];

  const accountItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'security', label: t('menuSecurity', lang), icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'profile', label: t('menuProfile', lang), icon: <UserCircle className="w-4 h-4" /> }
  ];

  const renderMenuContent = () => (
    <div className="flex flex-col h-full bg-white text-slate-900">
      {/* Brand header inside drawer on mobile */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 lg:hidden">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-black text-sm text-slate-900">{t('appName', lang)}</div>
            <div className="text-[10px] text-blue-600 font-semibold">Custodial Vault</div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900 transition"
          aria-label="Close Menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {/* Main Wallet Menu */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {t('menuMainSection', lang)}
          </div>
          <nav className="space-y-1">
            {mainItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.action) {
                      item.action();
                    } else {
                      onSelectTab(item.id);
                      onCloseMobile();
                    }
                  }}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Security Section */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {t('menuAccountSection', lang)}
          </div>
          <nav className="space-y-1">
            {accountItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span className={isActive ? 'text-blue-600' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}

            {user.role === 'admin' && (
              <button
                onClick={() => {
                  onSelectTab('admin');
                  onCloseMobile();
                }}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'admin'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs'
                    : 'text-amber-700 hover:bg-amber-50/60 border border-transparent'
                }`}
              >
                <Lock className="w-4 h-4 text-amber-600" />
                <span>{t('menuAdmin', lang)}</span>
              </button>
            )}
          </nav>
        </div>
      </div>

      {/* Bottom Install & User Card */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
        <PWAInstallButton lang={lang} variant="sidebar" />

        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{user.name}</div>
            <div className="text-[10px] text-slate-500 truncate">{user.email}</div>
          </div>
          <button
            onClick={onLogout}
            className="p-2 rounded-xl bg-white border border-slate-200 text-red-600 hover:bg-red-50 transition shrink-0"
            title={t('logout', lang)}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 border-r border-slate-200 bg-white min-h-[calc(100vh-65px)]">
        {renderMenuContent()}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            {renderMenuContent()}
          </div>
        </div>
      )}
    </>
  );
};

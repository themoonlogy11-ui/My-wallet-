import React, { useState, useEffect, useCallback } from 'react';
import {
  ExternalWalletBookmark,
  Language,
  MarketData,
  NavTab,
  SessionInfo,
  User,
  WalletAddress,
  Transaction
} from './types';
import { t } from './i18n';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { WalletDashboard } from './components/WalletDashboard';
import { FuturesTradingView } from './components/FuturesTradingView';
import { AssetsView } from './components/AssetsView';
import { TransactionHistory } from './components/TransactionHistory';
import { SecurityView } from './components/SecurityView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthScreen } from './components/AuthScreen';
import { ReceiveModal } from './components/ReceiveModal';
import { SendModal } from './components/SendModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LayoutDashboard, CandlestickChart, Coins, History, ShieldCheck } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [lang, setLang] = useState<Language>('en');
  const [viewMode, setViewMode] = useState<'web' | 'mobile'>('web');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Wallet & Live Market State
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [market, setMarket] = useState<MarketData>({
    available: false,
    source: 'Loading...',
    prices: {},
    changes24h: {},
    updatedAt: new Date().toISOString()
  });
  const [refreshingPrices, setRefreshingPrices] = useState(false);
  const [addresses, setAddresses] = useState<WalletAddress[]>([]);
  const [externalWallets, setExternalWallets] = useState<ExternalWalletBookmark[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);

  // Admin State
  const [adminData, setAdminData] = useState<{
    stats: any;
    users: User[];
    pendingWithdrawals: Transaction[];
    auditLogs: any[];
  }>({
    stats: { totalUsers: 2, pendingWithdrawalsCount: 1, totalVolumeUSD: 154000, activeNodes: 4, systemHealth: '100% Operational' },
    users: [],
    pendingWithdrawals: [],
    auditLogs: []
  });

  // Modals
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [isSendOpen, setIsSendOpen] = useState(false);

  const fetchWalletData = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/v1/wallets', {
        headers: { 'x-user-id': user.id }
      });
      if (res.ok) {
        const data = await res.json();
        setBalances(data.balances);
        if (data.market) setMarket(data.market);
        setAddresses(data.addresses);
      }
    } catch (err) {
      console.error('Failed to fetch wallet:', err);
    }
  }, [user]);

  const fetchExternalWallets = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/v1/external-wallets', {
        headers: { 'x-user-id': user.id }
      });
      if (res.ok) {
        const data = await res.json();
        setExternalWallets(data.externalWallets || []);
      }
    } catch (err) {
      console.error('Failed to fetch external wallets:', err);
    }
  }, [user]);

  const fetchLivePrices = useCallback(async (force = false) => {
    try {
      setRefreshingPrices(true);
      const res = await fetch(`/api/v1/prices/live${force ? '?force=true' : ''}`);
      if (res.ok) {
        const data = await res.json();
        setMarket(data);
      }
    } catch (err) {
      console.error('Failed to fetch live prices:', err);
    } finally {
      setRefreshingPrices(false);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/v1/transactions', {
        headers: { 'x-user-id': user.id }
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions);
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    }
  }, [user]);

  const fetchSessions = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/v1/security/sessions', {
        headers: { 'x-user-id': user.id }
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    }
  }, [user]);

  const fetchAdminData = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/admin/dashboard');
      if (res.ok) {
        const data = await res.json();
        setAdminData(data);
      }
    } catch (err) {
      console.error('Failed to fetch admin dashboard:', err);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchWalletData();
      fetchExternalWallets();
      fetchTransactions();
      fetchSessions();
      if (user.role === 'admin') {
        fetchAdminData();
      }
    }
  }, [user, fetchWalletData, fetchExternalWallets, fetchTransactions, fetchSessions, fetchAdminData]);

  // Auto-refresh live Binance market prices every 4 seconds
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchLivePrices(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [user, fetchLivePrices]);

  // Poll confirming blockchain transactions so confirmations & final balance credits appear automatically
  const hasConfirming = transactions.some(tx => tx.status === 'confirming');
  useEffect(() => {
    if (!user || !hasConfirming) return;
    const timer = setInterval(() => {
      fetchTransactions();
      fetchWalletData();
    }, 2000);
    return () => clearInterval(timer);
  }, [user, hasConfirming, fetchTransactions, fetchWalletData]);

  const handleLogin = async (email: string, pass: string) => {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    setUser(data.user);
    setActiveTab('dashboard');
  };

  const handleRegister = async (email: string, name: string, phone: string, pass: string) => {
    const res = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, phone, password: pass })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    setUser(data.user);
    setActiveTab('dashboard');
  };

  const handleSend = async (payload: {
    asset: string;
    network: string;
    recipientAddress: string;
    amount: number;
    recipientLabel?: string;
    saveBookmark?: boolean;
    bookmarkProvider?: string;
    securityPin: string;
  }) => {
    const res = await fetch('/api/v1/transactions/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': user?.id || 'usr_user_1' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Transfer failed');
    await fetchWalletData();
    await fetchTransactions();
    await fetchExternalWallets();
    if (user?.role === 'admin') await fetchAdminData();
  };

  const handleToggle2FA = async () => {
    if (!user) return;
    const res = await fetch('/api/v1/security/2fa/toggle', {
      method: 'POST',
      headers: { 'x-user-id': user.id }
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  };

  const handleApproveWithdrawal = async (id: string) => {
    const res = await fetch(`/api/v1/admin/withdrawals/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      await fetchAdminData();
      await fetchTransactions();
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    const res = await fetch(`/api/v1/admin/withdrawals/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      await fetchAdminData();
      await fetchTransactions();
      await fetchWalletData();
    }
  };

  if (!user) {
    return (
      <AuthScreen
        onLogin={handleLogin}
        onRegister={handleRegister}
        lang={lang}
        onToggleLang={() => setLang(l => (l === 'en' ? 'km' : 'en'))}
      />
    );
  }

  const renderMainContent = () => {
    switch (activeTab) {
      case 'futures':
        return (
          <FuturesTradingView
            userId={user.id}
            market={market}
            availableUsdt={balances.USDT || 0}
            lang={lang}
            onOrderComplete={async () => {
              await fetchWalletData();
              await fetchTransactions();
            }}
          />
        );
      case 'assets':
        return (
          <AssetsView
            balances={balances}
            market={market}
            addresses={addresses}
            lang={lang}
            refreshingPrices={refreshingPrices}
            onRefreshPrices={() => fetchLivePrices(true)}
            onOpenReceive={() => setIsReceiveOpen(true)}
            onOpenSend={() => setIsSendOpen(true)}
          />
        );
      case 'transactions':
        return <TransactionHistory transactions={transactions} lang={lang} />;
      case 'security':
        return (
          <SecurityView
            user={user}
            sessions={sessions}
            lang={lang}
            onToggle2FA={handleToggle2FA}
          />
        );
      case 'profile':
        return <ProfileView user={user} addresses={addresses} lang={lang} />;
      case 'admin':
        return (
          <AdminDashboard
            stats={adminData.stats}
            users={adminData.users}
            pendingWithdrawals={adminData.pendingWithdrawals}
            auditLogs={adminData.auditLogs}
            onApproveWithdrawal={handleApproveWithdrawal}
            onRejectWithdrawal={handleRejectWithdrawal}
            lang={lang}
          />
        );
      case 'dashboard':
      default:
        return (
          <WalletDashboard
            balances={balances}
            market={market}
            addresses={addresses}
            transactions={transactions}
            lang={lang}
            refreshingPrices={refreshingPrices}
            onRefreshPrices={() => fetchLivePrices(true)}
            onOpenReceive={() => setIsReceiveOpen(true)}
            onOpenSend={() => setIsSendOpen(true)}
          />
        );
    }
  };

  const mobileNavItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t('menuDashboard', lang), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'futures', label: t('menuFutures', lang), icon: <CandlestickChart className="w-4 h-4" /> },
    { id: 'assets', label: t('menuAssets', lang), icon: <Coins className="w-4 h-4" /> },
    { id: 'transactions', label: t('history', lang), icon: <History className="w-4 h-4" /> },
    { id: 'security', label: t('menuSecurity', lang), icon: <ShieldCheck className="w-4 h-4" /> }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white overflow-x-hidden">
      <Navbar
        user={user}
        lang={lang}
        onToggleLang={() => setLang(l => (l === 'en' ? 'km' : 'en'))}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode(v => (v === 'web' ? 'mobile' : 'web'))}
        activeTab={activeTab}
        onSelectTab={tab => setActiveTab(tab)}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        onLogout={() => setUser(null)}
      />

      <div className="flex flex-1 min-w-0">
        <Sidebar
          user={user}
          lang={lang}
          activeTab={activeTab}
          onSelectTab={tab => setActiveTab(tab)}
          onOpenReceive={() => setIsReceiveOpen(true)}
          onOpenSend={() => setIsSendOpen(true)}
          onLogout={() => setUser(null)}
          isMobileOpen={isSidebarOpen}
          onCloseMobile={() => setIsSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 p-3 sm:p-4 md:p-8 max-w-6xl mx-auto w-full overflow-x-hidden">
          {viewMode === 'mobile' ? (
            <div className="flex justify-center my-2">
              <div className="w-full max-w-[390px] h-[820px] bg-slate-50 border-[8px] border-slate-800 rounded-[48px] shadow-2xl flex flex-col overflow-hidden relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-6 bg-slate-800 rounded-b-2xl z-20" />

                <div className="flex-1 overflow-y-auto overflow-x-hidden pt-8 pb-4 px-3 space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs font-bold text-slate-500">Live Wallet</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full font-bold font-mono">
                      HSM Secured
                    </span>
                  </div>

                  {renderMainContent()}
                </div>

                {/* Mobile Bottom Navigation */}
                <div className="bg-white border-t border-slate-200 px-2 py-2 flex items-center justify-around shrink-0">
                  {mobileNavItems.map(item => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`flex flex-col items-center space-y-0.5 px-1.5 py-1 rounded-xl transition min-w-0 ${
                          isActive ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {item.icon}
                        <span className="text-[9px] font-bold truncate max-w-[60px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            renderMainContent()
          )}
        </main>
      </div>

      {/* Modals */}
      <ReceiveModal
        isOpen={isReceiveOpen}
        onClose={() => setIsReceiveOpen(false)}
        addresses={addresses}
        lang={lang}
      />

      <SendModal
        isOpen={isSendOpen}
        onClose={() => setIsSendOpen(false)}
        balances={balances}
        externalWallets={externalWallets}
        onSend={handleSend}
        lang={lang}
      />

      <OfflineIndicator lang={lang} />
    </div>
  );
}

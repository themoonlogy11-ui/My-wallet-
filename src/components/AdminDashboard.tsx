import React from 'react';
import { Language, Transaction, User } from '../types';
import { t } from '../i18n';
import { CheckCircle, XCircle, Lock, AlertTriangle, FileText } from 'lucide-react';

interface AdminDashboardProps {
  stats: {
    totalUsers: number;
    pendingWithdrawalsCount: number;
    totalVolumeUSD: number;
    activeNodes: number;
    systemHealth: string;
  };
  users: User[];
  pendingWithdrawals: Transaction[];
  auditLogs: any[];
  onApproveWithdrawal: (id: string) => Promise<void>;
  onRejectWithdrawal: (id: string) => Promise<void>;
  lang: Language;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  stats,
  users,
  pendingWithdrawals,
  auditLogs,
  onApproveWithdrawal,
  onRejectWithdrawal,
  lang
}) => {
  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-gradient-to-r from-amber-50 via-white to-slate-50 border border-amber-200 rounded-3xl p-4 sm:p-6 md:p-8 shadow-xl overflow-hidden">
        <div className="flex items-center space-x-3 mb-6 min-w-0">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl border border-amber-200 shrink-0">
            <Lock className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{t('adminDashboardTitle', lang)}</h2>
            <p className="text-xs text-slate-500 truncate">High-privilege compliance, dual-approval withdrawal engine & node monitoring</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8 tabular-nums">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs min-w-0">
            <div className="text-xs text-slate-500 font-semibold mb-1 truncate">Total Users</div>
            <div className="text-2xl font-black text-slate-900">{stats.totalUsers}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs min-w-0">
            <div className="text-xs text-slate-500 font-semibold mb-1 truncate">Pending Approvals</div>
            <div className="text-2xl font-black text-amber-600">{pendingWithdrawals.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs min-w-0">
            <div className="text-xs text-slate-500 font-semibold mb-1 truncate">Active Nodes</div>
            <div className="text-2xl font-black text-emerald-600">{stats.activeNodes} / 4</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs min-w-0">
            <div className="text-xs text-slate-500 font-semibold mb-1 truncate">System Health</div>
            <div className="text-xs font-bold text-blue-600 mt-1 truncate">{stats.systemHealth}</div>
          </div>
        </div>

        {/* Pending Withdrawals Queue */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 mb-6 shadow-2xs overflow-hidden">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center">
            <AlertTriangle className="w-4 h-4 mr-2 text-amber-600 shrink-0" />
            <span className="truncate">{t('pendingWithdrawals', lang)} ({pendingWithdrawals.length})</span>
          </h3>

          {pendingWithdrawals.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">No pending withdrawals requiring manual compliance approval.</div>
          ) : (
            <div className="space-y-3">
              {pendingWithdrawals.map(tx => (
                <div key={tx.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm tabular-nums">{tx.amount} {tx.asset}</span>
                      <span className="text-[10px] font-mono bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">{tx.network}</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-1 break-all">To: {tx.toAddress}</div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => onApproveWithdrawal(tx.id)}
                      className="flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{t('approve', lang)}</span>
                    </button>
                    <button
                      onClick={() => onRejectWithdrawal(tx.id)}
                      className="flex items-center space-x-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-xl text-xs font-bold transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{t('reject', lang)}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audit Logs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-2xs overflow-hidden">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center">
            <FileText className="w-4 h-4 mr-2 text-blue-600 shrink-0" />
            <span className="truncate">{t('auditLogs', lang)}</span>
          </h3>

          <div className="space-y-2">
            {auditLogs.map(log => (
              <div key={log.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono min-w-0">
                <div className="min-w-0 break-words">
                  <span className="text-amber-700 font-bold mr-2">[{log.action}]</span>
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <div className="text-[10px] text-slate-400 shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Language, Transaction } from '../types';
import { t } from '../i18n';
import { ArrowDownLeft, ArrowUpRight, Clock, CheckCircle, XCircle, ExternalLink, RefreshCw } from 'lucide-react';
import { CoinLogo } from './CoinLogo';
import { getNetworkStandard } from '../utils/blockchain';

interface TransactionHistoryProps {
  transactions: Transaction[];
  lang: Language;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ transactions, lang }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xl overflow-hidden w-full min-w-0">
      <div className="flex items-center justify-between mb-5">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-900 truncate">{t('transactionsTitle', lang)}</h3>
          <p className="text-xs text-slate-500 truncate">
            Immutable double-entry ledger & on-chain block confirmation tracking
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {transactions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">No transactions recorded yet.</div>
        ) : (
          transactions.map(tx => {
            const isDeposit = tx.type === 'deposit';
            const isFutures = tx.type === 'futures_pnl';
            const isPositive = isDeposit || (isFutures && tx.toAddress.includes('+PnL'));
            const netStd = getNetworkStandard(tx.network);
            const reqConf = tx.requiredConfirmations || netStd.requiredConfirmations;
            const progressPct = Math.min(100, Math.round((tx.confirmations / Math.max(1, reqConf)) * 100));
            const explorerUrl =
              tx.txHash && !tx.txHash.startsWith('fut_')
                ? `${netStd.explorerTxUrl}${tx.txHash}`
                : null;

            return (
              <div
                key={tx.id}
                className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl p-3.5 sm:p-4 transition shadow-2xs overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-start space-x-3 min-w-0 flex-1">
                    <div className="relative shrink-0 mt-0.5">
                      <CoinLogo symbol={tx.asset} size={36} />
                      <div
                        className={`absolute -bottom-1 -right-1 p-0.5 rounded-full border-2 border-white ${
                          isPositive ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white'
                        }`}
                      >
                        {isPositive ? <ArrowDownLeft className="w-2.5 h-2.5" /> : <ArrowUpRight className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm capitalize">
                          {isFutures ? 'Futures Settlement' : tx.type === 'withdrawal' ? 'External Transfer' : tx.type}
                        </span>
                        <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold truncate max-w-[150px]">
                          {tx.asset} • {tx.network}
                        </span>
                        {tx.recipientLabel && (
                          <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-semibold truncate max-w-[140px]">
                            {tx.recipientLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-1 truncate">
                        {tx.type === 'withdrawal' ? `To: ${tx.toAddress}` : `From: ${tx.fromAddress}`}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-mono text-slate-400">
                        <span className="truncate max-w-[180px]">
                          {tx.txHash ? `Tx: ${tx.txHash.substring(0, 16)}...` : 'Awaiting signature broadcast'}
                        </span>
                        {explorerUrl && (
                          <a
                            href={explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center text-blue-600 hover:underline font-semibold shrink-0"
                          >
                            Explorer <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2 tabular-nums">
                    <div className={`text-xs sm:text-sm font-bold font-mono whitespace-nowrap ${isPositive ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {isPositive ? '+' : '-'}{tx.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} {tx.asset}
                    </div>
                    {tx.fee > 0 && (
                      <div className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                        Fee: {tx.fee} {tx.feeAsset || tx.asset}
                      </div>
                    )}
                    <div className="flex items-center justify-end space-x-1 mt-1 whitespace-nowrap">
                      {tx.status === 'completed' && (
                        <span className="flex items-center text-[10px] text-emerald-600 font-bold">
                          <CheckCircle className="w-3 h-3 mr-1" /> {t('completed', lang)} ({tx.confirmations}/{reqConf})
                        </span>
                      )}
                      {tx.status === 'confirming' && (
                        <span className="flex items-center text-[10px] text-blue-600 font-bold">
                          <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> {t('confirming', lang)} ({tx.confirmations}/{reqConf})
                        </span>
                      )}
                      {tx.status === 'pending_approval' && (
                        <span className="flex items-center text-[10px] text-amber-600 font-bold">
                          <Clock className="w-3 h-3 mr-1" /> {t('pending', lang)}
                        </span>
                      )}
                      {tx.status === 'rejected' && (
                        <span className="flex items-center text-[10px] text-red-600 font-bold">
                          <XCircle className="w-3 h-3 mr-1" /> {t('rejected', lang)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Block Confirmation Progress Bar */}
                {tx.status === 'confirming' && (
                  <div className="mt-3 pt-2 border-t border-slate-200/70">
                    <div className="flex justify-between text-[10px] font-mono text-blue-700 mb-1">
                      <span>On-Chain Block Confirmations</span>
                      <span>{progressPct}% ({tx.confirmations} / {reqConf} blocks)</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-500 rounded-full"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

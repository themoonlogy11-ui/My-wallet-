import React from 'react';
import { Language, MarketData, WalletAddress, Transaction } from '../types';
import { t } from '../i18n';
import { ArrowDownLeft, Send, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { TransactionHistory } from './TransactionHistory';
import { CoinLogo } from './CoinLogo';

interface WalletDashboardProps {
  balances: Record<string, number>;
  market: MarketData;
  addresses: WalletAddress[];
  transactions: Transaction[];
  lang: Language;
  refreshingPrices: boolean;
  onRefreshPrices: () => void;
  onOpenReceive: () => void;
  onOpenSend: () => void;
}

export const WalletDashboard: React.FC<WalletDashboardProps> = ({
  balances,
  market,
  transactions,
  lang,
  refreshingPrices,
  onRefreshPrices,
  onOpenReceive,
  onOpenSend
}) => {
  const totalUSD = market.available
    ? Object.entries(balances).reduce((sum, [asset, amount]) => {
        const price = market.prices[asset];
        return price !== undefined ? sum + amount * price : sum;
      }, 0)
    : null;

  const assetsConfig = [
    { name: 'Bitcoin (BTC)', symbol: 'BTC', network: 'BTC Network' },
    { name: 'Ethereum (ETH)', symbol: 'ETH', network: 'ERC20' },
    { name: 'BNB Smart Chain', symbol: 'BNB', network: 'BEP20' },
    { name: 'TRON (TRX)', symbol: 'TRX', network: 'TRC20' },
    { name: 'Tether USDT', symbol: 'USDT', network: 'TRC20 / ERC20' },
    { name: 'USD Coin USDC', symbol: 'USDC', network: 'ERC20 / BEP20' }
  ];

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Portfolio Overview Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-6 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                {t('totalBalance', lang)} • {t('liveLedger', lang)}
              </span>
              <button
                onClick={onRefreshPrices}
                disabled={refreshingPrices}
                className="inline-flex items-center space-x-1 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-0.5 rounded-full transition shrink-0"
                title={t('refreshPrices', lang)}
              >
                <RefreshCw className={`w-3 h-3 ${refreshingPrices ? 'animate-spin' : ''}`} />
                <span className="truncate max-w-[160px]">
                  {market.available ? market.source : t('priceUnavailable', lang)}
                </span>
              </button>
            </div>
            <div className="text-2xl sm:text-3xl md:text-5xl font-black text-slate-900 tracking-tight tabular-nums break-words">
              {totalUSD !== null ? (
                <>
                  ${totalUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                  <span className="text-sm sm:text-lg text-slate-500 font-semibold">USD</span>
                </>
              ) : (
                <span className="text-xl sm:text-2xl text-amber-600">{t('priceUnavailable', lang)}</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full md:w-auto md:min-w-[290px] shrink-0">
            <button
              onClick={onOpenReceive}
              className="flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 h-11 px-4 rounded-2xl font-bold text-xs sm:text-sm border border-slate-200 shadow-xs transition whitespace-nowrap"
            >
              <ArrowDownLeft className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('receive', lang)}</span>
            </button>

            <button
              onClick={onOpenSend}
              className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white h-11 px-4 rounded-2xl font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>{t('send', lang)}</span>
            </button>
          </div>
        </div>

        {/* Supported Assets List */}
        <div>
          <h3 className="text-xs font-black text-slate-600 uppercase tracking-widest mb-3">
            {t('supportedAssets', lang)}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {assetsConfig.map(asset => {
              const amt = balances[asset.symbol] || 0;
              const livePrice = market.available ? market.prices[asset.symbol] : undefined;
              const change24h = market.available ? market.changes24h[asset.symbol] : undefined;
              const usdVal = livePrice !== undefined ? amt * livePrice : null;

              return (
                <div
                  key={asset.symbol}
                  className="bg-slate-50 border border-slate-200 hover:border-blue-300 rounded-2xl p-3.5 flex items-center justify-between gap-2 transition shadow-2xs overflow-hidden min-w-0"
                >
                  <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                    <CoinLogo symbol={asset.symbol} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                        {asset.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        <span className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-semibold truncate max-w-[95px]">
                          {asset.network}
                        </span>
                        {livePrice !== undefined && (
                          <span className="text-[10px] font-mono font-bold text-slate-600 tabular-nums">
                            ${livePrice.toLocaleString(undefined, { maximumFractionDigits: livePrice < 1 ? 4 : 2 })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-1 tabular-nums">
                    <div className="text-xs sm:text-sm font-bold font-mono text-slate-900 whitespace-nowrap">
                      {amt.toLocaleString(undefined, { maximumFractionDigits: 4 })} {asset.symbol}
                    </div>
                    <div className="flex items-center justify-end space-x-1 mt-0.5 whitespace-nowrap">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {usdVal !== null
                          ? `≈ $${usdVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : t('priceUnavailable', lang)}
                      </span>
                      {change24h !== undefined && (
                        <span
                          className={`inline-flex items-center text-[9px] font-mono font-bold ${
                            change24h >= 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {change24h >= 0 ? (
                            <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                          ) : (
                            <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
                          )}
                          {change24h >= 0 ? '+' : ''}
                          {change24h.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 font-medium flex flex-col sm:flex-row sm:justify-between gap-1">
          <span className="break-words">{t('disclaimer', lang)}</span>
          <span className="font-mono text-slate-400 shrink-0">
            Updated: {new Date(market.updatedAt).toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Transaction History Section */}
      <TransactionHistory transactions={transactions} lang={lang} />
    </div>
  );
};

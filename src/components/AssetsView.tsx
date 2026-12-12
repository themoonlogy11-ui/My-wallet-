import React from 'react';
import { Language, MarketData, WalletAddress } from '../types';
import { t } from '../i18n';
import { CoinLogo } from './CoinLogo';
import { RefreshCw, TrendingUp, TrendingDown, Copy, Check, ArrowDownLeft, Send } from 'lucide-react';

interface AssetsViewProps {
  balances: Record<string, number>;
  market: MarketData;
  addresses: WalletAddress[];
  lang: Language;
  refreshingPrices: boolean;
  onRefreshPrices: () => void;
  onOpenReceive: () => void;
  onOpenSend: () => void;
}

export const AssetsView: React.FC<AssetsViewProps> = ({
  balances,
  market,
  addresses,
  lang,
  refreshingPrices,
  onRefreshPrices,
  onOpenReceive,
  onOpenSend
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const assetsMeta = [
    { symbol: 'BTC', name: 'Bitcoin', network: 'Bitcoin Network (SegWit)' },
    { symbol: 'ETH', name: 'Ethereum', network: 'Ethereum (ERC20)' },
    { symbol: 'BNB', name: 'BNB Smart Chain', network: 'BNB Chain (BEP20)' },
    { symbol: 'TRX', name: 'TRON', network: 'TRON (TRC20)' },
    { symbol: 'USDT', name: 'Tether USD', network: 'TRC20 / ERC20 / BEP20' },
    { symbol: 'USDC', name: 'USD Coin', network: 'ERC20 / BEP20' }
  ];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">{t('supportedAssets', lang)}</h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {market.available ? `Source: ${market.source}` : t('priceUnavailable', lang)} •{' '}
              {new Date(market.updatedAt).toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={onRefreshPrices}
            disabled={refreshingPrices}
            className="flex items-center space-x-2 px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition self-start shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${refreshingPrices ? 'animate-spin' : ''}`} />
            <span>{t('refreshPrices', lang)}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assetsMeta.map(asset => {
            const amount = balances[asset.symbol] || 0;
            const livePrice = market.available ? market.prices[asset.symbol] : undefined;
            const change24h = market.available ? market.changes24h[asset.symbol] : undefined;
            const usdValue = livePrice !== undefined ? amount * livePrice : null;
            const addrObj = addresses.find(a => a.asset === asset.symbol);

            return (
              <div
                key={asset.symbol}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3.5 hover:border-blue-300 transition overflow-hidden min-w-0"
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <CoinLogo symbol={asset.symbol} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 text-sm sm:text-base truncate">{asset.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">{asset.network}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs sm:text-sm font-black font-mono text-slate-900 whitespace-nowrap">
                      {amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} {asset.symbol}
                    </div>
                    <div className="text-xs font-mono text-slate-600 whitespace-nowrap">
                      {usdValue !== null
                        ? `$${usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : t('priceUnavailable', lang)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 text-xs">
                  <div className="tabular-nums">
                    <span className="text-slate-500 mr-1.5">{t('livePrice', lang)}:</span>
                    <span className="font-mono font-bold text-slate-900">
                      {livePrice !== undefined
                        ? `$${livePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: livePrice < 1 ? 4 : 2 })}`
                        : t('priceUnavailable', lang)}
                    </span>
                  </div>
                  {change24h !== undefined && (
                    <span
                      className={`inline-flex items-center font-mono font-bold px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                        change24h >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {change24h >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                      {change24h >= 0 ? '+' : ''}
                      {change24h.toFixed(2)}%
                    </span>
                  )}
                </div>

                {addrObj && (
                  <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2 min-w-0">
                    <span className="text-[11px] font-mono text-slate-600 truncate min-w-0 flex-1">{addrObj.address}</span>
                    <button
                      onClick={() => handleCopy(addrObj.id, addrObj.address)}
                      className="text-blue-600 hover:text-blue-700 text-[11px] font-bold flex items-center shrink-0"
                    >
                      {copiedId === addrObj.id ? <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                      {copiedId === addrObj.id ? t('copied', lang) : t('copyAddress', lang)}
                    </button>
                  </div>
                )}

                <div className="flex space-x-2">
                  <button
                    onClick={onOpenReceive}
                    className="flex-1 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center space-x-1 transition"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('receive', lang)}</span>
                  </button>
                  <button
                    onClick={onOpenSend}
                    className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center space-x-1 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t('send', lang)}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

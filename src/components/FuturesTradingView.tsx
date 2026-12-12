import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FuturesMarketData, FuturesPosition, KlineCandle, Language, MarketData } from '../types';
import { t } from '../i18n';
import { CoinLogo } from './CoinLogo';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle
} from 'lucide-react';

interface FuturesTradingViewProps {
  userId: string;
  market: MarketData;
  availableUsdt: number;
  lang: Language;
  onOrderComplete: () => Promise<void>;
}

const CONTRACTS = [
  { symbol: 'BTCUSDT', base: 'BTC', label: 'BTC / USDT' },
  { symbol: 'ETHUSDT', base: 'ETH', label: 'ETH / USDT' },
  { symbol: 'BNBUSDT', base: 'BNB', label: 'BNB / USDT' },
  { symbol: 'TRXUSDT', base: 'TRX', label: 'TRX / USDT' }
];

const INTERVALS = ['1m', '5m', '15m', '1h', '4h'];

export const FuturesTradingView: React.FC<FuturesTradingViewProps> = ({
  userId,
  market,
  availableUsdt,
  lang,
  onOrderComplete
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [interval, setIntervalVal] = useState('15m');
  const [futuresMarket, setFuturesMarket] = useState<FuturesMarketData | null>(null);
  const [positions, setPositions] = useState<FuturesPosition[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);

  // Price flash indicator on tick
  const prevPriceRef = useRef<number | null>(null);
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);

  // Order Form State
  const [side, setSide] = useState<'LONG' | 'SHORT'>('LONG');
  const [leverage, setLeverage] = useState<number>(10);
  const [marginUsdt, setMarginUsdt] = useState<string>('100');
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [posTab, setPosTab] = useState<'OPEN' | 'CLOSED'>('OPEN');

  // Hover candle state
  const [hoveredCandle, setHoveredCandle] = useState<KlineCandle | null>(null);

  const fetchFuturesMarket = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoadingChart(true);
      const res = await fetch(`/api/v1/futures/market?symbol=${selectedSymbol}&interval=${interval}`);
      if (res.ok) {
        const data: FuturesMarketData = await res.json();
        setFuturesMarket(data);
        if (data.markPrice !== null) {
          if (prevPriceRef.current !== null && data.markPrice !== prevPriceRef.current) {
            setPriceFlash(data.markPrice > prevPriceRef.current ? 'up' : 'down');
            setTimeout(() => setPriceFlash(null), 700);
          }
          prevPriceRef.current = data.markPrice;
        }
      }
    } catch {
      // handled gracefully
    } finally {
      if (showSpinner) setLoadingChart(false);
    }
  }, [selectedSymbol, interval]);

  const fetchPositions = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/futures/positions', {
        headers: { 'x-user-id': userId }
      });
      if (res.ok) {
        const data = await res.json();
        setPositions(data.positions || []);
      }
    } catch {
      // ignore
    }
  }, [userId]);

  useEffect(() => {
    fetchFuturesMarket(true);
    fetchPositions();
  }, [fetchFuturesMarket, fetchPositions]);

  // Live 3-second Binance chart & price refresh
  useEffect(() => {
    const timer = window.setInterval(() => {
      fetchFuturesMarket(false);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [fetchFuturesMarket]);

  const baseAsset = selectedSymbol.replace('USDT', '');
  const liveMarkPrice =
    (market.available && market.prices[baseAsset]) || futuresMarket?.markPrice || null;

  const numMargin = Number(marginUsdt) || 0;
  const notionalUsdt = numMargin * leverage;
  const estFee = notionalUsdt * 0.0004;
  const estSize = liveMarkPrice && liveMarkPrice > 0 ? notionalUsdt / liveMarkPrice : 0;
  const estLiqPrice =
    liveMarkPrice && liveMarkPrice > 0
      ? side === 'LONG'
        ? Math.max(0, liveMarkPrice * (1 - 1 / leverage + 0.005))
        : liveMarkPrice * (1 + 1 / leverage - 0.005)
      : 0;

  const handleOpenOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderFeedback(null);
    if (numMargin < 10) {
      setOrderFeedback({ type: 'error', msg: 'Minimum margin is 10 USDT.' });
      return;
    }
    if (numMargin + estFee > availableUsdt) {
      setOrderFeedback({ type: 'error', msg: 'Insufficient USDT balance for margin + fee.' });
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/v1/futures/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
        body: JSON.stringify({
          symbol: selectedSymbol,
          side,
          leverage,
          marginUsdt: numMargin,
          takeProfit: takeProfit ? Number(takeProfit) : null,
          stopLoss: stopLoss ? Number(stopLoss) : null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order failed');
      setOrderFeedback({
        type: 'success',
        msg: `Opened ${side} ${selectedSymbol} (${leverage}x) @ $${data.position.entryPrice.toLocaleString()}`
      });
      setTakeProfit('');
      setStopLoss('');
      await fetchPositions();
      await onOrderComplete();
    } catch (err: any) {
      setOrderFeedback({ type: 'error', msg: err.message || 'Order failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClosePosition = async (posId: string) => {
    try {
      setClosingId(posId);
      const res = await fetch(`/api/v1/futures/positions/${posId}/close`, {
        method: 'POST',
        headers: { 'x-user-id': userId }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Close failed');
      const pnl = data.position.realizedPnl ?? 0;
      setOrderFeedback({
        type: 'success',
        msg: `Closed ${data.position.symbol} • Realized PnL: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} USDT`
      });
      await fetchPositions();
      await onOrderComplete();
    } catch (err: any) {
      setOrderFeedback({ type: 'error', msg: err.message || 'Failed to close position' });
    } finally {
      setClosingId(null);
    }
  };

  const openPositions = positions.filter(p => p.status === 'OPEN');
  const closedPositions = positions.filter(p => p.status === 'CLOSED');

  // Render Binance SVG Candlestick Chart
  const renderCandlestickChart = () => {
    const candles = futuresMarket?.klines || [];
    if (candles.length === 0) {
      return (
        <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
          <Activity className="w-8 h-8 mb-2 text-slate-300" />
          <span>{loadingChart ? 'Loading Binance klines...' : t('priceUnavailable', lang)}</span>
        </div>
      );
    }

    const width = 680;
    const height = 250;
    const padTop = 18;
    const padBottom = 24;
    const padLeft = 10;
    const padRight = 68;

    const minPrice = Math.min(...candles.map(c => c.low));
    const maxPrice = Math.max(...candles.map(c => c.high));
    const range = maxPrice - minPrice || 1;
    const plotH = height - padTop - padBottom;
    const plotW = width - padLeft - padRight;
    const stepX = plotW / candles.length;
    const candleW = Math.max(4, stepX * 0.62);

    const yForPrice = (p: number) => padTop + ((maxPrice - p) / range) * plotH;
    const latestClose = candles[candles.length - 1].close;
    const latestY = yForPrice(latestClose);

    const gridLevels = [0, 0.25, 0.5, 0.75, 1];

    return (
      <div className="relative bg-slate-50 border border-slate-200 rounded-2xl p-3">
        {hoveredCandle && (
          <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-600 mb-2 px-1">
            <span>O: <b className="text-slate-900">{hoveredCandle.open}</b></span>
            <span>H: <b className="text-emerald-600">{hoveredCandle.high}</b></span>
            <span>L: <b className="text-red-600">{hoveredCandle.low}</b></span>
            <span>C: <b className="text-slate-900">{hoveredCandle.close}</b></span>
            <span>{new Date(hoveredCandle.openTime).toLocaleTimeString()}</span>
          </div>
        )}

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-60 select-none">
          {/* Gridlines */}
          {gridLevels.map((lvl, idx) => {
            const y = padTop + lvl * plotH;
            const priceAtLvl = maxPrice - lvl * range;
            return (
              <g key={idx}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text
                  x={width - padRight + 6}
                  y={y + 3}
                  fill="#64748b"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {priceAtLvl < 1 ? priceAtLvl.toFixed(4) : priceAtLvl.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Candles */}
          {candles.map((c, idx) => {
            const xCenter = padLeft + idx * stepX + stepX / 2;
            const isGreen = c.close >= c.open;
            const color = isGreen ? '#10b981' : '#ef4444';
            const yHigh = yForPrice(c.high);
            const yLow = yForPrice(c.low);
            const yTop = yForPrice(Math.max(c.open, c.close));
            const yBot = yForPrice(Math.min(c.open, c.close));
            const bodyH = Math.max(2, yBot - yTop);

            return (
              <g
                key={c.openTime}
                onMouseEnter={() => setHoveredCandle(c)}
                onMouseLeave={() => setHoveredCandle(null)}
                className="cursor-crosshair"
              >
                <line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth="1.5" />
                <rect
                  x={xCenter - candleW / 2}
                  y={yTop}
                  width={candleW}
                  height={bodyH}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Live Price Line */}
          <line
            x1={padLeft}
            y1={latestY}
            x2={width - padRight}
            y2={latestY}
            stroke="#2563eb"
            strokeWidth="1"
            strokeDasharray="4 2"
          />
          <rect x={width - padRight + 2} y={latestY - 9} width="64" height="18" rx="4" fill="#2563eb" />
          <text
            x={width - padRight + 6}
            y={latestY + 4}
            fill="#ffffff"
            fontSize="10"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {latestClose < 1 ? latestClose.toFixed(4) : latestClose.toFixed(2)}
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Contract Ticker Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xl overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 min-w-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center space-x-2 truncate">
              <Activity className="w-5 h-5 text-blue-600 shrink-0" />
              <span className="truncate">{t('futuresTitle', lang)}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {t('futuresSubtitle', lang)} • {futuresMarket?.source || 'Binance Live API'}
            </p>
          </div>

          {/* Contract Selector Pills */}
          <div className="flex flex-wrap gap-2">
            {CONTRACTS.map(c => (
              <button
                key={c.symbol}
                onClick={() => {
                  prevPriceRef.current = null;
                  setSelectedSymbol(c.symbol);
                }}
                className={`flex items-center space-x-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl text-xs font-bold border transition ${
                  selectedSymbol === c.symbol
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CoinLogo symbol={c.base} size={18} />
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Market Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 pt-4 tabular-nums">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500 font-semibold truncate">{t('markPrice', lang)}</div>
            <div
              className={`text-base sm:text-xl font-black font-mono transition-colors truncate ${
                priceFlash === 'up'
                  ? 'text-emerald-600'
                  : priceFlash === 'down'
                  ? 'text-red-600'
                  : 'text-slate-900'
              }`}
            >
              {liveMarkPrice !== null
                ? `$${liveMarkPrice.toLocaleString(undefined, { maximumFractionDigits: liveMarkPrice < 1 ? 4 : 2 })}`
                : t('priceUnavailable', lang)}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-500 font-semibold truncate">{t('change24h', lang)}</div>
            <div
              className={`text-xs sm:text-sm font-bold font-mono mt-1 flex items-center ${
                (futuresMarket?.change24h ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {(futuresMarket?.change24h ?? 0) >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 mr-1 shrink-0" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 mr-1 shrink-0" />
              )}
              {(futuresMarket?.change24h ?? 0) >= 0 ? '+' : ''}
              {(futuresMarket?.change24h ?? 0).toFixed(2)}%
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-500 font-semibold truncate">{t('high24h', lang)}</div>
            <div className="text-xs sm:text-sm font-bold font-mono text-slate-800 mt-1 truncate">
              {futuresMarket?.high24h ? `$${futuresMarket.high24h.toLocaleString()}` : '--'}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-500 font-semibold truncate">{t('low24h', lang)}</div>
            <div className="text-xs sm:text-sm font-bold font-mono text-slate-800 mt-1 truncate">
              {futuresMarket?.low24h ? `$${futuresMarket.low24h.toLocaleString()}` : '--'}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-500 font-semibold truncate">{t('fundingRate', lang)}</div>
            <div className="text-xs sm:text-sm font-bold font-mono text-amber-600 mt-1 truncate">
              {((futuresMarket?.fundingRate ?? 0.0001) * 100).toFixed(4)}%
            </div>
          </div>
        </div>
      </div>

      {/* Main Trading Workspace: Chart + Order Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Live Binance Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col justify-between space-y-4 overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-center space-x-2 min-w-0">
              <CoinLogo symbol={baseAsset} size={24} />
              <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">{selectedSymbol} Perpetual</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded-full shrink-0">
                LIVE BINANCE
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {INTERVALS.map(tf => (
                <button
                  key={tf}
                  onClick={() => setIntervalVal(tf)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                    interval === tf
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tf}
                </button>
              ))}
              <button
                onClick={() => fetchFuturesMarket(true)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 ml-1"
                title="Refresh Chart"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingChart ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {renderCandlestickChart()}
        </div>

        {/* Right: Perpetual Order Form */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xl">
          {/* Long / Short Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-4">
            <button
              type="button"
              onClick={() => setSide('LONG')}
              className={`py-2.5 rounded-xl text-xs font-black transition ${
                side === 'LONG'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('longBuy', lang)}
            </button>
            <button
              type="button"
              onClick={() => setSide('SHORT')}
              className={`py-2.5 rounded-xl text-xs font-black transition ${
                side === 'SHORT'
                  ? 'bg-red-600 text-white shadow-md shadow-red-500/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('shortSell', lang)}
            </button>
          </div>

          {orderFeedback && (
            <div
              className={`mb-4 rounded-2xl p-3 text-xs font-semibold flex items-start space-x-2 border ${
                orderFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {orderFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{orderFeedback.msg}</span>
            </div>
          )}

          <form onSubmit={handleOpenOrder} className="space-y-4">
            {/* Leverage Slider */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-slate-600">{t('leverage', lang)}</label>
                <span className="text-xs font-black font-mono text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {leverage}x
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={leverage}
                onChange={e => setLeverage(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between gap-1.5 mt-1.5">
                {[1, 5, 10, 20, 50].map(lev => (
                  <button
                    type="button"
                    key={lev}
                    onClick={() => setLeverage(lev)}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition ${
                      leverage === lev
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {lev}x
                  </button>
                ))}
              </div>
            </div>

            {/* Margin Input */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-600">{t('marginUsdt', lang)}</label>
                <span className="text-[11px] text-slate-500 font-mono">
                  {t('availableMargin', lang)}: <b className="text-slate-900">{availableUsdt.toFixed(2)} USDT</b>
                </span>
              </div>
              <input
                type="number"
                step="any"
                min="10"
                value={marginUsdt}
                onChange={e => setMarginUsdt(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <div className="flex gap-1.5 mt-1.5">
                {[0.25, 0.5, 0.75, 0.95].map(pct => (
                  <button
                    type="button"
                    key={pct}
                    onClick={() => setMarginUsdt(Math.max(0, Math.floor(availableUsdt * pct * 100) / 100).toString())}
                    className="flex-1 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold transition"
                  >
                    {Math.round(pct * 100)}%
                  </button>
                ))}
              </div>
            </div>

            {/* Optional TP / SL */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">{t('takeProfit', lang)}</label>
                <input
                  type="number"
                  step="any"
                  placeholder="USD"
                  value={takeProfit}
                  onChange={e => setTakeProfit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">{t('stopLoss', lang)}</label>
                <input
                  type="number"
                  step="any"
                  placeholder="USD"
                  value={stopLoss}
                  onChange={e => setStopLoss(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Summary Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>{t('positionSize', lang)}</span>
                <span className="font-mono font-bold text-slate-900">
                  {estSize.toFixed(4)} {baseAsset} (${notionalUsdt.toLocaleString()})
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('estLiqPrice', lang)}</span>
                <span className="font-mono font-bold text-amber-600">
                  ${estLiqPrice.toLocaleString(undefined, { maximumFractionDigits: estLiqPrice < 1 ? 4 : 2 })}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('tradingFee', lang)}</span>
                <span className="font-mono font-bold text-slate-800">{estFee.toFixed(3)} USDT</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !liveMarkPrice}
              className={`w-full py-3.5 rounded-2xl text-xs font-black text-white shadow-lg transition ${
                side === 'LONG'
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/25'
                  : 'bg-red-600 hover:bg-red-500 shadow-red-500/25'
              } disabled:opacity-50`}
            >
              {submitting
                ? 'Executing Order...'
                : side === 'LONG'
                ? `${t('longBuy', lang)} ${baseAsset} (${leverage}x)`
                : `${t('shortSell', lang)} ${baseAsset} (${leverage}x)`}
            </button>
          </form>
        </div>
      </div>

      {/* Positions & History */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xl">
        <div className="flex items-center space-x-2 mb-5 border-b border-slate-100 pb-3">
          <button
            onClick={() => setPosTab('OPEN')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              posTab === 'OPEN'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('openPositions', lang)} ({openPositions.length})
          </button>
          <button
            onClick={() => setPosTab('CLOSED')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              posTab === 'CLOSED'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('closedHistory', lang)} ({closedPositions.length})
          </button>
        </div>

        {posTab === 'OPEN' ? (
          openPositions.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No open futures positions. Place a Long or Short order above using live Binance prices.
            </div>
          ) : (
            <div className="space-y-3">
              {openPositions.map(pos => {
                const currentMark =
                  (market.available && market.prices[pos.baseAsset]) || pos.entryPrice;
                const diff =
                  pos.side === 'LONG' ? currentMark - pos.entryPrice : pos.entryPrice - currentMark;
                const unrealizedPnl = diff * pos.sizeAsset;
                const roePct = (unrealizedPnl / pos.marginUsdt) * 100;

                return (
                  <div
                    key={pos.id}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden min-w-0"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <CoinLogo symbol={pos.baseAsset} size={36} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-black text-slate-900 text-sm">{pos.symbol}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              pos.side === 'LONG'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {pos.side} {pos.leverage}x
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate tabular-nums">
                          Size: {pos.sizeAsset.toFixed(4)} {pos.baseAsset} • Margin: {pos.marginUsdt.toFixed(2)} USDT
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 text-xs font-mono tabular-nums min-w-0">
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400 truncate">{t('entryPrice', lang)}</div>
                        <div className="font-bold text-slate-800 truncate">${pos.entryPrice.toLocaleString()}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400 truncate">{t('markPrice', lang)}</div>
                        <div className="font-bold text-blue-600 truncate">${currentMark.toLocaleString()}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400 truncate">{t('unrealizedPnl', lang)}</div>
                        <div className={`font-black truncate ${unrealizedPnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {unrealizedPnl >= 0 ? '+' : ''}
                          {unrealizedPnl.toFixed(2)} ({roePct >= 0 ? '+' : ''}
                          {roePct.toFixed(1)}%)
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleClosePosition(pos.id)}
                      disabled={closingId === pos.id}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shrink-0 flex items-center justify-center space-x-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{closingId === pos.id ? 'Closing...' : t('closePosition', lang)}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : closedPositions.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">No closed futures history yet.</div>
        ) : (
          <div className="space-y-2.5">
            {closedPositions.map(pos => {
              const pnl = pos.realizedPnl ?? 0;
              return (
                <div
                  key={pos.id}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <CoinLogo symbol={pos.baseAsset} size={32} />
                    <div>
                      <div className="font-bold text-slate-900">
                        {pos.symbol} • {pos.side} {pos.leverage}x
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Entry ${pos.entryPrice.toLocaleString()} → Close ${(pos.closePrice ?? 0).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className={`font-black ${pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {t('realizedPnl', lang)}: {pnl >= 0 ? '+' : ''}
                      {pnl.toFixed(2)} USDT
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {pos.closedAt ? new Date(pos.closedAt).toLocaleString() : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

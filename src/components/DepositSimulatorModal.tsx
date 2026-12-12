import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { t } from '../i18n';
import { X, ArrowDownLeft, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import { CoinLogo } from './CoinLogo';
import { ASSET_NETWORKS, getNetworkStandard } from '../utils/blockchain';

interface DepositSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulate: (payload: {
    asset: string;
    network: string;
    amount: number;
    externalTxHash?: string;
  }) => Promise<void>;
  lang: Language;
}

export const DepositSimulatorModal: React.FC<DepositSimulatorModalProps> = ({
  isOpen,
  onClose,
  onSimulate,
  lang
}) => {
  const [asset, setAsset] = useState<string>('USDT');
  const [network, setNetwork] = useState<string>('TRON (TRC20)');
  const [amount, setAmount] = useState<string>('500');
  const [externalTxHash, setExternalTxHash] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<boolean>(false);

  useEffect(() => {
    const allowed = ASSET_NETWORKS[asset] || ['Ethereum (ERC20)'];
    if (!allowed.includes(network)) {
      setNetwork(allowed[0]);
    }
  }, [asset, network]);

  if (!isOpen) return null;

  const allowedNetworks = ASSET_NETWORKS[asset] || ['Ethereum (ERC20)'];
  const netStd = getNetworkStandard(network);
  const contractAddr = netStd.contracts[asset] || null;

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmt = Number(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      setError('Deposit amount must be greater than 0.');
      return;
    }

    try {
      setLoading(true);
      await onSimulate({
        asset,
        network,
        amount: numAmt,
        externalTxHash: externalTxHash.trim() || undefined
      });
      setLoading(false);
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        setExternalTxHash('');
        onClose();
      }, 1500);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'Deposit monitoring failed');
    }
  };

  const assets = ['BTC', 'ETH', 'TRX', 'BNB', 'USDT', 'USDC'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-5 sm:p-6 text-slate-900 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-5 pr-8">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-200 shrink-0">
            <Zap className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">{t('simulateDeposit', lang)}</h3>
            <p className="text-xs text-slate-500 truncate">
              Standard on-chain deposit monitor ({netStd.requiredConfirmations} block confirmations)
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-2xl p-3 flex items-start space-x-2 text-red-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-blue-600 animate-bounce" />
            <h4 className="text-base font-bold text-slate-900">Deposit Broadcast Detected!</h4>
            <p className="text-xs text-slate-500">
              Confirming blocks (1/{netStd.requiredConfirmations}). Balance will credit automatically on finality.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSimulate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">{t('selectAsset', lang)}</label>
              <div className="grid grid-cols-3 gap-2">
                {assets.map(a => (
                  <button
                    type="button"
                    key={a}
                    onClick={() => setAsset(a)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-1.5 ${
                      asset === a
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CoinLogo symbol={a} size={18} />
                    <span>{a}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('selectNetwork', lang)}</label>
              <select
                value={network}
                onChange={e => setNetwork(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
              >
                {allowedNetworks.map(net => (
                  <option key={net} value={net}>
                    {net} ({getNetworkStandard(net).requiredConfirmations} blocks)
                  </option>
                ))}
              </select>
              {contractAddr && (
                <div className="mt-1.5 text-[10px] font-mono text-slate-500 break-all bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                  Contract: {contractAddr}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('amount', lang)}</label>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                External TxHash (Optional — prevents duplicate deposits)
              </label>
              <input
                type="text"
                placeholder="Auto-generate valid blockchain TxHash if blank"
                value={externalTxHash}
                onChange={e => setExternalTxHash(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-bold py-3.5 rounded-2xl text-xs shadow-lg shadow-amber-500/25 transition flex items-center justify-center space-x-1.5"
              >
                <ArrowDownLeft className="w-4 h-4 mr-1" />
                <span>{loading ? 'Submitting to Deposit Monitor...' : 'Broadcast Incoming Deposit'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { ExternalWalletBookmark, Language } from '../types';
import { t } from '../i18n';
import {
  X,
  Send,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Bookmark,
  Lock
} from 'lucide-react';
import { CoinLogo } from './CoinLogo';
import {
  ASSET_NETWORKS,
  calculateNetworkFee,
  getNetworkStandard,
  validateBlockchainAddress
} from '../utils/blockchain';

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
  balances: Record<string, number>;
  externalWallets: ExternalWalletBookmark[];
  onSend: (payload: {
    asset: string;
    network: string;
    recipientAddress: string;
    amount: number;
    recipientLabel?: string;
    saveBookmark?: boolean;
    bookmarkProvider?: string;
    securityPin: string;
  }) => Promise<void>;
  lang: Language;
}

export const SendModal: React.FC<SendModalProps> = ({
  isOpen,
  onClose,
  balances,
  externalWallets,
  onSend,
  lang
}) => {
  const [asset, setAsset] = useState<string>('USDT');
  const [network, setNetwork] = useState<string>('TRON (TRC20)');
  const [recipientAddress, setRecipientAddress] = useState<string>('');
  const [recipientLabel, setRecipientLabel] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [securityPin, setSecurityPin] = useState<string>('123456');
  const [saveBookmark, setSaveBookmark] = useState<boolean>(false);
  const [bookmarkProvider, setBookmarkProvider] = useState<string>('MetaMask / Trust Wallet');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const allowed = ASSET_NETWORKS[asset] || ['Ethereum (ERC20)'];
    if (!allowed.includes(network)) {
      setNetwork(allowed[0]);
    }
  }, [asset, network]);

  if (!isOpen) return null;

  const availableBalance = balances[asset] || 0;
  const allowedNetworks = ASSET_NETWORKS[asset] || ['Ethereum (ERC20)'];
  const netStd = getNetworkStandard(network);
  const feeInfo = calculateNetworkFee(asset, network);
  const contractAddr = netStd.contracts[asset] || null;
  const addrValidation = recipientAddress
    ? validateBlockchainAddress(network, recipientAddress)
    : { valid: false, reason: '' };

  const compatibleBookmarks = externalWallets.filter(w => w.network === network);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const addrCheck = validateBlockchainAddress(network, recipientAddress);
    if (!addrCheck.valid) {
      setError(addrCheck.reason || 'Invalid external blockchain address.');
      return;
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    const totalRequired = feeInfo.feeAsset === asset ? numAmount + feeInfo.fee : numAmount;
    if (totalRequired > availableBalance) {
      setError(`Insufficient ${asset}. Need ${totalRequired} ${asset} (including ${feeInfo.fee} ${feeInfo.feeAsset} fee).`);
      return;
    }
    if (feeInfo.feeAsset !== asset && (balances[feeInfo.feeAsset] || 0) < feeInfo.fee) {
      setError(`Insufficient ${feeInfo.feeAsset} balance for network gas fee (${feeInfo.fee} ${feeInfo.feeAsset}).`);
      return;
    }
    if (!securityPin || securityPin.trim().length < 4) {
      setError('Please enter your 2FA / Security PIN (minimum 4 digits).');
      return;
    }

    try {
      setLoading(true);
      await onSend({
        asset,
        network,
        recipientAddress: recipientAddress.trim(),
        amount: numAmount,
        recipientLabel: recipientLabel.trim() || undefined,
        saveBookmark,
        bookmarkProvider,
        securityPin: securityPin.trim()
      });
      setLoading(false);
      setAmount('');
      setRecipientAddress('');
      setRecipientLabel('');
      onClose();
    } catch (err: any) {
      setLoading(false);
      setError(err.message || 'External transfer failed');
    }
  };

  const assets = ['BTC', 'ETH', 'TRX', 'BNB', 'USDT', 'USDC'];
  const maxSendable =
    feeInfo.feeAsset === asset
      ? Math.max(0, Number((availableBalance - feeInfo.fee).toFixed(6)))
      : availableBalance;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-5 sm:p-6 text-slate-900 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-5 pr-8">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shrink-0">
            <Send className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">{t('sendCrypto', lang)}</h3>
            <p className="text-xs text-slate-500 truncate">
              Standard on-chain broadcast to external self-custody or exchange wallets
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-2xl p-3 flex items-start space-x-2 text-red-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span className="break-words">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Asset Picker */}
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
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <CoinLogo symbol={a} size={18} />
                  <span>{a}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Blockchain Network Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('selectNetwork', lang)}</label>
            <select
              value={network}
              onChange={e => setNetwork(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {allowedNetworks.map(net => (
                <option key={net} value={net}>
                  {net} (Req. {getNetworkStandard(net).requiredConfirmations} confirmations)
                </option>
              ))}
            </select>
            {contractAddr && (
              <div className="mt-1.5 text-[10px] font-mono text-slate-500 break-all bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                {t('tokenContract', lang)}: {contractAddr}
              </div>
            )}
          </div>

          {/* Saved External Wallets Quick Select */}
          {compatibleBookmarks.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 flex items-center">
                <Bookmark className="w-3 h-3 mr-1 text-blue-600" />
                {t('savedExternalWallets', lang)}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {compatibleBookmarks.map(bm => (
                  <button
                    type="button"
                    key={bm.id}
                    onClick={() => {
                      setRecipientAddress(bm.address);
                      setRecipientLabel(bm.label);
                    }}
                    className="text-[11px] px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold transition truncate max-w-full"
                  >
                    {bm.label} ({bm.provider})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* External Recipient Address */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-slate-600">{t('recipientAddress', lang)}</label>
              {recipientAddress && (
                <span
                  className={`text-[10px] font-bold flex items-center ${
                    addrValidation.valid ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {addrValidation.valid ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Valid {netStd.shortTag} Address
                    </>
                  ) : (
                    'Invalid Format'
                  )}
                </span>
              )}
            </div>
            <input
              type="text"
              placeholder={netStd.addressExample}
              value={recipientAddress}
              onChange={e => setRecipientAddress(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono text-blue-700 focus:outline-none focus:border-blue-600"
            />
            {recipientAddress && !addrValidation.valid && (
              <p className="text-[10px] text-red-600 mt-1">{addrValidation.reason}</p>
            )}
          </div>

          {/* Amount */}
          <div>
            <div className="flex justify-between items-center mb-1 gap-2">
              <label className="text-xs font-semibold text-slate-600">{t('amount', lang)}</label>
              <button
                type="button"
                onClick={() => setAmount(String(maxSendable))}
                className="text-[11px] text-blue-600 font-bold hover:underline tabular-nums truncate"
              >
                Max: {maxSendable} {asset}
              </button>
            </div>
            <div className="relative">
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-3.5 pr-16 py-2.5 text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <div className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-500">{asset}</div>
            </div>
          </div>

          {/* Optional Save Bookmark */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveBookmark}
                onChange={e => setSaveBookmark(e.target.checked)}
                className="rounded accent-blue-600"
              />
              <span>{t('saveExternalWallet', lang)}</span>
            </label>
            {saveBookmark && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Label (e.g. My Binance)"
                  value={recipientLabel}
                  onChange={e => setRecipientLabel(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Wallet (MetaMask, Trust...)"
                  value={bookmarkProvider}
                  onChange={e => setBookmarkProvider(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs"
                />
              </div>
            )}
          </div>

          {/* 2FA / Security PIN Confirmation */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center">
              <Lock className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              {t('securityPinLabel', lang)}
            </label>
            <input
              type="password"
              value={securityPin}
              onChange={e => setSecurityPin(e.target.value)}
              placeholder="Enter 2FA / PIN to authorize HSM signature"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Fee & Blockchain Standard Breakdown */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between gap-2 text-slate-600">
              <span>{t('networkFee', lang)}</span>
              <span className="font-mono font-bold text-slate-800 text-right tabular-nums">
                {feeInfo.fee} {feeInfo.feeAsset}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-[11px] text-slate-500">
              <span>Gas / Bandwidth</span>
              <span className="font-mono text-right">{feeInfo.gasDetails}</span>
            </div>
            <div className="flex justify-between gap-2 text-[11px] text-slate-500">
              <span>{t('requiredConfirmations', lang)}</span>
              <span className="font-mono text-right">{netStd.requiredConfirmations} Blocks</span>
            </div>
            <div className="flex justify-between gap-2 text-slate-600 border-t border-slate-200 pt-2">
              <span>Security Signer</span>
              <span className="text-emerald-600 font-bold flex items-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" /> HSM Vault KMS
              </span>
            </div>
          </div>

          <div className="flex space-x-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-2xl text-xs font-bold transition"
            >
              {t('cancel', lang)}
            </button>
            <button
              type="submit"
              disabled={loading || !addrValidation.valid}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-3 rounded-2xl text-xs font-bold shadow-lg shadow-blue-500/25 transition flex items-center justify-center space-x-1 disabled:opacity-50"
            >
              <span>{loading ? 'Broadcasting...' : t('confirmSend', lang)}</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

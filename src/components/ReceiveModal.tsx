import React, { useState } from 'react';
import { Language, WalletAddress } from '../types';
import { t } from '../i18n';
import { X, Copy, Check, QrCode, ShieldAlert } from 'lucide-react';
import { CoinLogo } from './CoinLogo';
import { ASSET_NETWORKS, getNetworkStandard, normalizeNetworkKey } from '../utils/blockchain';

interface ReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  addresses: WalletAddress[];
  lang: Language;
}

export const ReceiveModal: React.FC<ReceiveModalProps> = ({ isOpen, onClose, addresses, lang }) => {
  const [selectedAsset, setSelectedAsset] = useState<string>('USDT');
  const [selectedNetwork, setSelectedNetwork] = useState<string>('TRON (TRC20)');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const availableNetworks = ASSET_NETWORKS[selectedAsset] || ['Ethereum (ERC20)'];
  const activeNetwork = availableNetworks.includes(selectedNetwork) ? selectedNetwork : availableNetworks[0];
  const netStd = getNetworkStandard(activeNetwork);
  const contractAddr = netStd.contracts[selectedAsset] || null;

  const currentAddressObj =
    addresses.find(
      a => a.asset === selectedAsset && normalizeNetworkKey(a.network) === activeNetwork
    ) ||
    addresses.find(a => normalizeNetworkKey(a.network) === activeNetwork) ||
    addresses[0];

  const addressText = currentAddressObj?.address || netStd.addressExample;

  const handleCopy = () => {
    navigator.clipboard.writeText(addressText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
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
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shrink-0">
            <QrCode className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">{t('receiveCrypto', lang)}</h3>
            <p className="text-xs text-slate-500 truncate">{t('scanQr', lang)}</p>
          </div>
        </div>

        {/* Asset Selector */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-600 mb-2">{t('selectAsset', lang)}</label>
          <div className="grid grid-cols-3 gap-2">
            {assets.map(asset => (
              <button
                key={asset}
                onClick={() => {
                  setSelectedAsset(asset);
                  setSelectedNetwork((ASSET_NETWORKS[asset] || ['Ethereum (ERC20)'])[0]);
                }}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-1.5 ${
                  selectedAsset === asset
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <CoinLogo symbol={asset} size={18} />
                <span>{asset}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Blockchain Network Selector */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('selectNetwork', lang)}</label>
          <select
            value={activeNetwork}
            onChange={e => setSelectedNetwork(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-600"
          >
            {availableNetworks.map(net => (
              <option key={net} value={net}>
                {net} ({getNetworkStandard(net).requiredConfirmations} confirmations)
              </option>
            ))}
          </select>
        </div>

        {/* QR Code Box */}
        <div className="bg-slate-50 p-4 rounded-3xl flex flex-col items-center justify-center my-4 border border-slate-200 shadow-inner">
          <div className="w-44 h-44 bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-900 relative overflow-hidden p-4 text-center shadow-sm">
            <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#2563eb_1px,transparent_1px)] [background-size:12px_12px]"></div>
            <CoinLogo symbol={selectedAsset} size={34} className="mb-1.5" />
            <QrCode className="w-20 h-20 text-slate-800 mb-1.5" />
            <span className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full font-bold truncate max-w-full">
              {netStd.shortTag}
            </span>
          </div>
        </div>

        {/* Address Display */}
        <div className="mb-3">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Deposit Address ({selectedAsset} • {activeNetwork})
          </label>
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl p-3 font-mono text-xs text-blue-700 gap-2 min-w-0">
            <span className="truncate min-w-0 flex-1">{addressText}</span>
            <button
              onClick={handleCopy}
              className="flex items-center space-x-1 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition shadow-sm"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t('copied', lang) : t('copyAddress', lang)}</span>
            </button>
          </div>
        </div>

        {contractAddr && (
          <div className="mb-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-mono text-slate-600 break-all">
            <span className="font-bold text-slate-700">{t('tokenContract', lang)}: </span>
            {contractAddr}
          </div>
        )}

        <div className="flex items-start space-x-2.5 bg-amber-50 border border-amber-200 rounded-2xl p-3 text-amber-800 text-xs font-medium">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Send only {selectedAsset} via {activeNetwork}. Requires {netStd.requiredConfirmations} block confirmations before ledger credit.
          </span>
        </div>
      </div>
    </div>
  );
};

export interface NetworkStandard {
  id: string;
  label: string;
  shortTag: string;
  chainId: string;
  nativeAsset: string;
  requiredConfirmations: number;
  avgBlockTimeSec: number;
  explorerTxUrl: string;
  addressExample: string;
  contracts: Record<string, string>;
}

export const NETWORK_STANDARDS: Record<string, NetworkStandard> = {
  Bitcoin: {
    id: 'Bitcoin',
    label: 'Bitcoin Network',
    shortTag: 'BTC',
    chainId: 'btc-mainnet',
    nativeAsset: 'BTC',
    requiredConfirmations: 3,
    avgBlockTimeSec: 600,
    explorerTxUrl: 'https://mempool.space/tx/',
    addressExample: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    contracts: {}
  },
  'Ethereum (ERC20)': {
    id: 'Ethereum (ERC20)',
    label: 'Ethereum (ERC20)',
    shortTag: 'ERC20',
    chainId: '1',
    nativeAsset: 'ETH',
    requiredConfirmations: 12,
    avgBlockTimeSec: 12,
    explorerTxUrl: 'https://etherscan.io/tx/',
    addressExample: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    contracts: {
      USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'
    }
  },
  'TRON (TRC20)': {
    id: 'TRON (TRC20)',
    label: 'TRON (TRC20)',
    shortTag: 'TRC20',
    chainId: 'tron-mainnet',
    nativeAsset: 'TRX',
    requiredConfirmations: 19,
    avgBlockTimeSec: 3,
    explorerTxUrl: 'https://tronscan.org/#/transaction/',
    addressExample: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW',
    contracts: {
      USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
      USDC: 'TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8'
    }
  },
  'BNB Smart Chain (BEP20)': {
    id: 'BNB Smart Chain (BEP20)',
    label: 'BNB Smart Chain (BEP20)',
    shortTag: 'BEP20',
    chainId: '56',
    nativeAsset: 'BNB',
    requiredConfirmations: 15,
    avgBlockTimeSec: 3,
    explorerTxUrl: 'https://bscscan.com/tx/',
    addressExample: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    contracts: {
      USDT: '0x55d398326f99059fF775485246999027B3197955',
      USDC: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d'
    }
  }
};

export const ASSET_NETWORKS: Record<string, string[]> = {
  BTC: ['Bitcoin'],
  ETH: ['Ethereum (ERC20)'],
  BNB: ['BNB Smart Chain (BEP20)'],
  TRX: ['TRON (TRC20)'],
  USDT: ['TRON (TRC20)', 'Ethereum (ERC20)', 'BNB Smart Chain (BEP20)'],
  USDC: ['Ethereum (ERC20)', 'BNB Smart Chain (BEP20)', 'TRON (TRC20)']
};

export function normalizeNetworkKey(network: string): string {
  const n = network.toLowerCase();
  if (n.includes('bitcoin') || n === 'btc') return 'Bitcoin';
  if (n.includes('ethereum') || n.includes('erc20')) return 'Ethereum (ERC20)';
  if (n.includes('tron') || n.includes('trc20')) return 'TRON (TRC20)';
  if (n.includes('bnb') || n.includes('bep20') || n.includes('bsc')) return 'BNB Smart Chain (BEP20)';
  return network;
}

export function getNetworkStandard(network: string): NetworkStandard {
  const key = normalizeNetworkKey(network);
  return NETWORK_STANDARDS[key] || NETWORK_STANDARDS['Ethereum (ERC20)'];
}

export function validateBlockchainAddress(
  network: string,
  address: string
): { valid: boolean; reason?: string } {
  const trimmed = (address || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'Recipient address is required.' };
  }

  const key = normalizeNetworkKey(network);

  if (key === 'Bitcoin') {
    const btcRegex = /^(bc1[ac-hj-np-z02-9]{25,62}|tb1[ac-hj-np-z02-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/;
    if (!btcRegex.test(trimmed)) {
      return {
        valid: false,
        reason: 'Invalid Bitcoin address. Must start with bc1, 1, or 3 (26–62 characters).'
      };
    }
    return { valid: true };
  }

  if (key === 'Ethereum (ERC20)' || key === 'BNB Smart Chain (BEP20)') {
    const evmRegex = /^0x[a-fA-F0-9]{40}$/;
    if (!evmRegex.test(trimmed)) {
      return {
        valid: false,
        reason: `Invalid ${key} address. Must be a 42-character hex address starting with 0x.`
      };
    }
    return { valid: true };
  }

  if (key === 'TRON (TRC20)') {
    const tronRegex = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
    if (!tronRegex.test(trimmed)) {
      return {
        valid: false,
        reason: 'Invalid TRON (TRC20) address. Must be 34 Base58 characters starting with T.'
      };
    }
    return { valid: true };
  }

  return { valid: false, reason: 'Unsupported blockchain network.' };
}

export function calculateNetworkFee(asset: string, network: string): { fee: number; feeAsset: string; gasDetails: string } {
  const key = normalizeNetworkKey(network);
  const sym = asset.toUpperCase();

  if (key === 'Bitcoin') {
    return { fee: 0.00015, feeAsset: 'BTC', gasDetails: '~18 sat/vB (SegWit Standard)' };
  }
  if (key === 'Ethereum (ERC20)') {
    if (sym === 'ETH') {
      return { fee: 0.0018, feeAsset: 'ETH', gasDetails: '21,000 Gas • ~24 Gwei' };
    }
    return { fee: 4.5, feeAsset: sym, gasDetails: '65,000 Gas (ERC20 Contract) • ~24 Gwei' };
  }
  if (key === 'TRON (TRC20)') {
    if (sym === 'TRX') {
      return { fee: 1.1, feeAsset: 'TRX', gasDetails: '268 Bandwidth' };
    }
    return { fee: 1.0, feeAsset: sym, gasDetails: '64,285 Energy + 345 Bandwidth' };
  }
  if (key === 'BNB Smart Chain (BEP20)') {
    if (sym === 'BNB') {
      return { fee: 0.0003, feeAsset: 'BNB', gasDetails: '21,000 Gas • 3 Gwei' };
    }
    return { fee: 0.3, feeAsset: sym, gasDetails: '55,000 Gas (BEP20 Contract) • 3 Gwei' };
  }

  return { fee: 1.0, feeAsset: sym, gasDetails: 'Standard Network Fee' };
}

export function generateStandardTxHash(network: string): string {
  const key = normalizeNetworkKey(network);
  const hex = (len: number) =>
    Array.from({ length: len }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  if (key === 'Bitcoin' || key === 'TRON (TRC20)') {
    return hex(64);
  }
  return `0x${hex(64)}`;
}

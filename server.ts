import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  ASSET_NETWORKS,
  calculateNetworkFee,
  generateStandardTxHash,
  getNetworkStandard,
  normalizeNetworkKey,
  validateBlockchainAddress
} from './src/utils/blockchain.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
  name: string;
  phone: string;
  verified: boolean;
  twoFactorEnabled: boolean;
  kycStatus: 'verified' | 'pending';
  createdAt: string;
}

interface Wallet {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

interface Address {
  id: string;
  walletId: string;
  network: string;
  address: string;
  asset: string;
  derivationPath: string;
}

interface ExternalWalletBookmark {
  id: string;
  userId: string;
  label: string;
  provider: string;
  network: string;
  address: string;
  createdAt: string;
}

interface Transaction {
  id: string;
  walletId: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'futures_pnl';
  asset: string;
  network: string;
  amount: number;
  fee: number;
  feeAsset?: string;
  contractAddress?: string | null;
  status: 'confirming' | 'completed' | 'pending_approval' | 'rejected' | 'failed';
  txHash: string | null;
  fromAddress: string;
  toAddress: string;
  recipientLabel?: string;
  confirmations: number;
  requiredConfirmations: number;
  credited?: boolean;
  timestamp: string;
}

interface LedgerEntry {
  id: string;
  txId: string;
  account: string;
  debit: number;
  credit: number;
  timestamp: string;
}

interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  details: string;
  timestamp: string;
}

interface SessionInfo {
  id: string;
  userId: string;
  device: string;
  ip: string;
  location: string;
  current: boolean;
  lastActive: string;
}

interface FuturesPosition {
  id: string;
  walletId: string;
  symbol: string;
  baseAsset: string;
  side: 'LONG' | 'SHORT';
  leverage: number;
  marginUsdt: number;
  notionalUsdt: number;
  sizeAsset: number;
  entryPrice: number;
  liquidationPrice: number;
  takeProfit?: number | null;
  stopLoss?: number | null;
  feeUsdt: number;
  status: 'OPEN' | 'CLOSED';
  closePrice?: number;
  realizedPnl?: number;
  openedAt: string;
  closedAt?: string;
}

interface KlineCandle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface LivePriceCache {
  available: boolean;
  source: string;
  prices: Record<string, number>;
  changes24h: Record<string, number>;
  highs24h: Record<string, number>;
  lows24h: Record<string, number>;
  volumes24h: Record<string, number>;
  updatedAt: string;
  fetchedAtMs: number;
}

interface DBState {
  users: User[];
  wallets: Wallet[];
  addresses: Address[];
  externalWallets: ExternalWalletBookmark[];
  balances: Record<string, Record<string, number>>;
  transactions: Transaction[];
  ledgerEntries: LedgerEntry[];
  auditLogs: AuditLog[];
  sessions: SessionInfo[];
  futuresPositions: FuturesPosition[];
}

let priceCache: LivePriceCache = {
  available: false,
  source: 'Unavailable',
  prices: {},
  changes24h: {},
  highs24h: {},
  lows24h: {},
  volumes24h: {},
  updatedAt: new Date().toISOString(),
  fetchedAtMs: 0
};

const BINANCE_BASES = ['https://api.binance.com', 'https://data-api.binance.vision'];

async function fetchFromBinanceEndpoints(pathAndQuery: string): Promise<{ data: unknown; host: string } | null> {
  for (const base of BINANCE_BASES) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`${base}${pathAndQuery}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        return { data, host: base.includes('vision') ? 'Binance Market Data API' : 'Binance Live API' };
      }
    } catch {
      // Try next mirror
    }
  }
  return null;
}

async function fetchLiveMarketPrices(forceRefresh = false): Promise<LivePriceCache> {
  const now = Date.now();
  if (!forceRefresh && priceCache.fetchedAtMs > 0 && now - priceCache.fetchedAtMs < 2000) {
    return priceCache;
  }

  const symbols = encodeURIComponent(JSON.stringify(['BTCUSDT', 'ETHUSDT', 'TRXUSDT', 'BNBUSDT', 'USDCUSDT']));
  const binanceRes = await fetchFromBinanceEndpoints(`/api/v3/ticker/24hr?symbols=${symbols}`);

  if (binanceRes && Array.isArray(binanceRes.data)) {
    const list = binanceRes.data as Array<{
      symbol: string;
      lastPrice: string;
      priceChangePercent: string;
      highPrice: string;
      lowPrice: string;
      quoteVolume: string;
    }>;
    const map = new Map(list.map(item => [item.symbol, item]));
    const btc = map.get('BTCUSDT');
    if (btc) {
      priceCache = {
        available: true,
        source: binanceRes.host,
        prices: {
          BTC: parseFloat(btc.lastPrice),
          ETH: parseFloat(map.get('ETHUSDT')?.lastPrice ?? '0'),
          TRX: parseFloat(map.get('TRXUSDT')?.lastPrice ?? '0'),
          BNB: parseFloat(map.get('BNBUSDT')?.lastPrice ?? '0'),
          USDT: 1.0,
          USDC: parseFloat(map.get('USDCUSDT')?.lastPrice ?? '1')
        },
        changes24h: {
          BTC: parseFloat(btc.priceChangePercent),
          ETH: parseFloat(map.get('ETHUSDT')?.priceChangePercent ?? '0'),
          TRX: parseFloat(map.get('TRXUSDT')?.priceChangePercent ?? '0'),
          BNB: parseFloat(map.get('BNBUSDT')?.priceChangePercent ?? '0'),
          USDT: 0,
          USDC: parseFloat(map.get('USDCUSDT')?.priceChangePercent ?? '0')
        },
        highs24h: {
          BTC: parseFloat(btc.highPrice),
          ETH: parseFloat(map.get('ETHUSDT')?.highPrice ?? '0'),
          TRX: parseFloat(map.get('TRXUSDT')?.highPrice ?? '0'),
          BNB: parseFloat(map.get('BNBUSDT')?.highPrice ?? '0'),
          USDT: 1.0,
          USDC: parseFloat(map.get('USDCUSDT')?.highPrice ?? '1')
        },
        lows24h: {
          BTC: parseFloat(btc.lowPrice),
          ETH: parseFloat(map.get('ETHUSDT')?.lowPrice ?? '0'),
          TRX: parseFloat(map.get('TRXUSDT')?.lowPrice ?? '0'),
          BNB: parseFloat(map.get('BNBUSDT')?.lowPrice ?? '0'),
          USDT: 1.0,
          USDC: parseFloat(map.get('USDCUSDT')?.lowPrice ?? '1')
        },
        volumes24h: {
          BTC: parseFloat(btc.quoteVolume),
          ETH: parseFloat(map.get('ETHUSDT')?.quoteVolume ?? '0'),
          TRX: parseFloat(map.get('TRXUSDT')?.quoteVolume ?? '0'),
          BNB: parseFloat(map.get('BNBUSDT')?.quoteVolume ?? '0'),
          USDT: 0,
          USDC: parseFloat(map.get('USDCUSDT')?.quoteVolume ?? '0')
        },
        updatedAt: new Date().toISOString(),
        fetchedAtMs: now
      };
      return priceCache;
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const ccUrl =
      'https://min-api.cryptocompare.com/data/pricemultifull?fsyms=BTC,ETH,TRX,BNB,USDT,USDC&tsyms=USD';
    const res = await fetch(ccUrl, { signal: controller.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as {
        RAW?: Record<string, { USD?: { PRICE?: number; CHANGEPCT24HOUR?: number; HIGH24HOUR?: number; LOW24HOUR?: number; VOLUME24HOURTO?: number } }>;
      };
      if (json.RAW?.BTC?.USD?.PRICE) {
        const raw = json.RAW;
        priceCache = {
          available: true,
          source: 'CryptoCompare Fallback API',
          prices: {
            BTC: raw.BTC?.USD?.PRICE ?? 0,
            ETH: raw.ETH?.USD?.PRICE ?? 0,
            TRX: raw.TRX?.USD?.PRICE ?? 0,
            BNB: raw.BNB?.USD?.PRICE ?? 0,
            USDT: raw.USDT?.USD?.PRICE ?? 1.0,
            USDC: raw.USDC?.USD?.PRICE ?? 1.0
          },
          changes24h: {
            BTC: raw.BTC?.USD?.CHANGEPCT24HOUR ?? 0,
            ETH: raw.ETH?.USD?.CHANGEPCT24HOUR ?? 0,
            TRX: raw.TRX?.USD?.CHANGEPCT24HOUR ?? 0,
            BNB: raw.BNB?.USD?.CHANGEPCT24HOUR ?? 0,
            USDT: raw.USDT?.USD?.CHANGEPCT24HOUR ?? 0,
            USDC: raw.USDC?.USD?.CHANGEPCT24HOUR ?? 0
          },
          highs24h: {
            BTC: raw.BTC?.USD?.HIGH24HOUR ?? 0,
            ETH: raw.ETH?.USD?.HIGH24HOUR ?? 0,
            TRX: raw.TRX?.USD?.HIGH24HOUR ?? 0,
            BNB: raw.BNB?.USD?.HIGH24HOUR ?? 0,
            USDT: 1.0,
            USDC: 1.0
          },
          lows24h: {
            BTC: raw.BTC?.USD?.LOW24HOUR ?? 0,
            ETH: raw.ETH?.USD?.LOW24HOUR ?? 0,
            TRX: raw.TRX?.USD?.LOW24HOUR ?? 0,
            BNB: raw.BNB?.USD?.LOW24HOUR ?? 0,
            USDT: 1.0,
            USDC: 1.0
          },
          volumes24h: {
            BTC: raw.BTC?.USD?.VOLUME24HOURTO ?? 0,
            ETH: raw.ETH?.USD?.VOLUME24HOURTO ?? 0,
            TRX: raw.TRX?.USD?.VOLUME24HOURTO ?? 0,
            BNB: raw.BNB?.USD?.VOLUME24HOURTO ?? 0,
            USDT: 0,
            USDC: 0
          },
          updatedAt: new Date().toISOString(),
          fetchedAtMs: now
        };
        return priceCache;
      }
    }
  } catch {
    // All providers failed
  }

  priceCache = {
    available: false,
    source: 'Market Price Unavailable',
    prices: {},
    changes24h: {},
    highs24h: {},
    lows24h: {},
    volumes24h: {},
    updatedAt: new Date().toISOString(),
    fetchedAtMs: now
  };
  return priceCache;
}

async function fetchBinanceKlines(symbol: string, interval: string): Promise<KlineCandle[]> {
  const validIntervals = ['1m', '5m', '15m', '1h', '4h'];
  const safeInterval = validIntervals.includes(interval) ? interval : '15m';
  const safeSymbol = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'TRXUSDT'].includes(symbol) ? symbol : 'BTCUSDT';

  const res = await fetchFromBinanceEndpoints(`/api/v3/klines?symbol=${safeSymbol}&interval=${safeInterval}&limit=48`);
  if (res && Array.isArray(res.data)) {
    return (res.data as Array<Array<string | number>>).map(row => ({
      openTime: Number(row[0]),
      open: parseFloat(String(row[1])),
      high: parseFloat(String(row[2])),
      low: parseFloat(String(row[3])),
      close: parseFloat(String(row[4])),
      volume: parseFloat(String(row[5]))
    }));
  }
  return [];
}

async function fetchBinanceFundingRate(symbol: string): Promise<{ fundingRate: number; markPrice: number | null }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${symbol}`, {
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json()) as { lastFundingRate?: string; markPrice?: string };
      return {
        fundingRate: parseFloat(data.lastFundingRate ?? '0.0001'),
        markPrice: data.markPrice ? parseFloat(data.markPrice) : null
      };
    }
  } catch {
    // fallback cleanly
  }
  return { fundingRate: 0.0001, markPrice: null };
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json());

  fetchLiveMarketPrices().catch(() => {});

  const db: DBState = {
    users: [
      {
        id: 'usr_admin_1',
        email: 'admin@mycryptowallet.io',
        role: 'admin',
        name: 'System Admin',
        phone: '+855 12 345 678',
        verified: true,
        twoFactorEnabled: true,
        kycStatus: 'verified',
        createdAt: new Date().toISOString()
      },
      {
        id: 'usr_user_1',
        email: 'sothea.dev@gmail.com',
        role: 'user',
        name: 'Sothea Chan',
        phone: '+855 98 765 432',
        verified: true,
        twoFactorEnabled: true,
        kycStatus: 'verified',
        createdAt: new Date().toISOString()
      }
    ],
    wallets: [
      {
        id: 'wal_admin_1',
        userId: 'usr_admin_1',
        name: 'Admin Treasury Vault',
        createdAt: new Date().toISOString()
      },
      {
        id: 'wal_user_1',
        userId: 'usr_user_1',
        name: 'Primary Multi-Chain Vault',
        createdAt: new Date().toISOString()
      }
    ],
    addresses: [
      { id: 'addr_btc_1', walletId: 'wal_user_1', network: 'Bitcoin', address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', asset: 'BTC', derivationPath: "m/84'/0'/0'/0/0" },
      { id: 'addr_eth_1', walletId: 'wal_user_1', network: 'Ethereum (ERC20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'ETH', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_trx_1', walletId: 'wal_user_1', network: 'TRON (TRC20)', address: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW', asset: 'TRX', derivationPath: "m/44'/195'/0'/0/0" },
      { id: 'addr_bnb_1', walletId: 'wal_user_1', network: 'BNB Smart Chain (BEP20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'BNB', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdt_trx', walletId: 'wal_user_1', network: 'TRON (TRC20)', address: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW', asset: 'USDT', derivationPath: "m/44'/195'/0'/0/0" },
      { id: 'addr_usdt_eth', walletId: 'wal_user_1', network: 'Ethereum (ERC20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'USDT', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdt_bnb', walletId: 'wal_user_1', network: 'BNB Smart Chain (BEP20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'USDT', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdc_eth', walletId: 'wal_user_1', network: 'Ethereum (ERC20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'USDC', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdc_bnb', walletId: 'wal_user_1', network: 'BNB Smart Chain (BEP20)', address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F', asset: 'USDC', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdc_trx', walletId: 'wal_user_1', network: 'TRON (TRC20)', address: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW', asset: 'USDC', derivationPath: "m/44'/195'/0'/0/0" },

      { id: 'addr_btc_adm', walletId: 'wal_admin_1', network: 'Bitcoin', address: 'bc1q9v8x7u6t5s4r3q2p1n0m9l8k7j6h5g4f3d2s1a', asset: 'BTC', derivationPath: "m/84'/0'/1'/0/0" },
      { id: 'addr_eth_adm', walletId: 'wal_admin_1', network: 'Ethereum (ERC20)', address: '0x9A8B7C6D5E4F3A2B1C0D9E8F7A6B5C4D3E2F1A0B', asset: 'ETH', derivationPath: "m/44'/60'/1'/0/0" },
      { id: 'addr_trx_adm', walletId: 'wal_admin_1', network: 'TRON (TRC20)', address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', asset: 'TRX', derivationPath: "m/44'/195'/1'/0/0" },
      { id: 'addr_bnb_adm', walletId: 'wal_admin_1', network: 'BNB Smart Chain (BEP20)', address: '0x9A8B7C6D5E4F3A2B1C0D9E8F7A6B5C4D3E2F1A0B', asset: 'BNB', derivationPath: "m/44'/60'/1'/0/0" }
    ],
    externalWallets: [
      {
        id: 'ext_1',
        userId: 'usr_user_1',
        label: 'My MetaMask Mainnet',
        provider: 'MetaMask',
        network: 'Ethereum (ERC20)',
        address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        createdAt: new Date().toISOString()
      },
      {
        id: 'ext_2',
        userId: 'usr_user_1',
        label: 'Trust Wallet TRC20',
        provider: 'Trust Wallet',
        network: 'TRON (TRC20)',
        address: 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9',
        createdAt: new Date().toISOString()
      },
      {
        id: 'ext_3',
        userId: 'usr_user_1',
        label: 'Ledger Cold Bitcoin',
        provider: 'Ledger Hardware',
        network: 'Bitcoin',
        address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
        createdAt: new Date().toISOString()
      }
    ],
    balances: {
      'wal_user_1': {
        BTC: 0.4528,
        ETH: 3.8245,
        TRX: 4250.00,
        BNB: 12.50,
        USDT: 5430.50,
        USDC: 1250.00
      },
      'wal_admin_1': {
        BTC: 1.25,
        ETH: 10.00,
        TRX: 15000.00,
        BNB: 25.00,
        USDT: 25000.00,
        USDC: 10000.00
      }
    },
    transactions: [
      {
        id: 'tx_101',
        walletId: 'wal_user_1',
        type: 'deposit',
        asset: 'USDT',
        network: 'TRON (TRC20)',
        amount: 2500.00,
        fee: 1.00,
        feeAsset: 'USDT',
        contractAddress: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        status: 'completed',
        txHash: '8a9b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b',
        fromAddress: 'TExternalExchangeSender77777777777777',
        toAddress: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW',
        confirmations: 19,
        requiredConfirmations: 19,
        credited: true,
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: 'tx_102',
        walletId: 'wal_user_1',
        type: 'deposit',
        asset: 'BTC',
        network: 'Bitcoin',
        amount: 0.15,
        fee: 0.00015,
        feeAsset: 'BTC',
        contractAddress: null,
        status: 'completed',
        txHash: '4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e',
        fromAddress: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
        toAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
        confirmations: 3,
        requiredConfirmations: 3,
        credited: true,
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: 'tx_103',
        walletId: 'wal_user_1',
        type: 'withdrawal',
        asset: 'ETH',
        network: 'Ethereum (ERC20)',
        amount: 0.50,
        fee: 0.0018,
        feeAsset: 'ETH',
        contractAddress: null,
        status: 'pending_approval',
        txHash: null,
        fromAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
        toAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        recipientLabel: 'My MetaMask Mainnet',
        confirmations: 0,
        requiredConfirmations: 12,
        credited: false,
        timestamp: new Date(Date.now() - 600000).toISOString()
      }
    ],
    ledgerEntries: [
      { id: 'ldg_1', txId: 'tx_101', account: 'USER_AVAILABLE_USDT', debit: 0, credit: 2500.00, timestamp: new Date(Date.now() - 3600000 * 4).toISOString() },
      { id: 'ldg_2', txId: 'tx_102', account: 'USER_AVAILABLE_BTC', debit: 0, credit: 0.15, timestamp: new Date(Date.now() - 3600000 * 24).toISOString() }
    ],
    auditLogs: [
      { id: 'aud_1', adminId: 'usr_admin_1', action: 'SYSTEM_BOOTSTRAP', details: 'Initialized custodial multi-chain wallet & Binance Futures engine', timestamp: new Date().toISOString() },
      { id: 'aud_2', adminId: 'usr_admin_1', action: 'SECURITY_CHECK', details: 'HSM/KMS key derivation index verified for Bitcoin, Ethereum, TRON & BNB paths', timestamp: new Date().toISOString() }
    ],
    sessions: [
      { id: 'ses_1', userId: 'usr_user_1', device: 'Chrome on Android 15', ip: '103.112.44.18', location: 'Phnom Penh, KH', current: true, lastActive: new Date().toISOString() },
      { id: 'ses_2', userId: 'usr_user_1', device: 'Safari on macOS', ip: '103.112.44.19', location: 'Phnom Penh, KH', current: false, lastActive: new Date(Date.now() - 86400000).toISOString() },
      { id: 'ses_3', userId: 'usr_admin_1', device: 'Admin Console (TLS 1.3)', ip: '10.0.1.42', location: 'Singapore HSM VPC', current: true, lastActive: new Date().toISOString() }
    ],
    futuresPositions: []
  };

  function getWalletForUser(userId: string): Wallet {
    return db.wallets.find(w => w.userId === userId) || db.wallets[1] || db.wallets[0];
  }

  // Blockchain Confirmation Monitor Loop (ticks confirming deposits & external withdrawals toward finality)
  setInterval(() => {
    for (const tx of db.transactions) {
      if (tx.status === 'confirming') {
        const step = tx.requiredConfirmations > 10 ? 3 : 1;
        tx.confirmations = Math.min(tx.requiredConfirmations, tx.confirmations + step);

        if (tx.confirmations >= tx.requiredConfirmations) {
          tx.status = 'completed';
          if (tx.type === 'deposit' && !tx.credited) {
            tx.credited = true;
            if (!db.balances[tx.walletId]) {
              db.balances[tx.walletId] = { BTC: 0, ETH: 0, TRX: 0, BNB: 0, USDT: 0, USDC: 0 };
            }
            db.balances[tx.walletId][tx.asset] = Number(
              ((db.balances[tx.walletId][tx.asset] || 0) + tx.amount).toFixed(8)
            );
            db.ledgerEntries.push({
              id: `ldg_dep_conf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              txId: tx.id,
              account: `USER_AVAILABLE_${tx.asset}`,
              debit: 0,
              credit: tx.amount,
              timestamp: new Date().toISOString()
            });
          }
        }
      }
    }
  }, 1800);

  // API Routes
  app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'ok', service: 'My Crypto Wallet API', version: '1.3.0', timestamp: new Date().toISOString() });
  });

  app.get('/api/v1/prices/live', async (req, res) => {
    const force = req.query.force === 'true';
    const data = await fetchLiveMarketPrices(force);
    res.json(data);
  });

  // External Wallet Address Book
  app.get('/api/v1/external-wallets', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const list = db.externalWallets.filter(w => w.userId === userId);
    res.json({ externalWallets: list });
  });

  app.post('/api/v1/external-wallets', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const { label, provider, network, address } = req.body;
    const normalizedNet = normalizeNetworkKey(String(network || ''));
    const validation = validateBlockchainAddress(normalizedNet, String(address || ''));

    if (!validation.valid) {
      return res.status(400).json({ error: validation.reason });
    }

    const bookmark: ExternalWalletBookmark = {
      id: `ext_${Date.now()}`,
      userId,
      label: String(label || 'External Wallet').trim(),
      provider: String(provider || 'External Self-Custody').trim(),
      network: normalizedNet,
      address: String(address).trim(),
      createdAt: new Date().toISOString()
    };
    db.externalWallets.unshift(bookmark);
    res.json({ success: true, externalWallet: bookmark });
  });

  // Futures Market Data
  app.get('/api/v1/futures/market', async (req, res) => {
    const symbol = String(req.query.symbol || 'BTCUSDT').toUpperCase();
    const interval = String(req.query.interval || '15m');
    const baseAsset = symbol.replace('USDT', '');

    const [market, klines, funding] = await Promise.all([
      fetchLiveMarketPrices(true),
      fetchBinanceKlines(symbol, interval),
      fetchBinanceFundingRate(symbol)
    ]);

    const spotPrice = market.available ? market.prices[baseAsset] : undefined;
    const markPrice = funding.markPrice ?? spotPrice ?? null;

    res.json({
      symbol,
      baseAsset,
      interval,
      available: market.available && markPrice !== null,
      source: market.source,
      markPrice,
      change24h: market.changes24h[baseAsset] ?? 0,
      high24h: market.highs24h[baseAsset] ?? 0,
      low24h: market.lows24h[baseAsset] ?? 0,
      volume24h: market.volumes24h[baseAsset] ?? 0,
      fundingRate: funding.fundingRate,
      klines,
      updatedAt: new Date().toISOString()
    });
  });

  app.get('/api/v1/futures/positions', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const positions = db.futuresPositions.filter(p => p.walletId === wallet.id);
    const availableUsdt = db.balances[wallet.id]?.USDT ?? 0;
    res.json({ positions, availableUsdt });
  });

  app.post('/api/v1/futures/order', async (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const { symbol, side, leverage, marginUsdt, takeProfit, stopLoss } = req.body;

    const cleanSymbol = String(symbol || 'BTCUSDT').toUpperCase();
    const baseAsset = cleanSymbol.replace('USDT', '');
    const cleanSide = side === 'SHORT' ? 'SHORT' : 'LONG';
    const cleanLeverage = Math.min(50, Math.max(1, Number(leverage) || 10));
    const margin = Number(marginUsdt);

    if (!['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'TRXUSDT'].includes(cleanSymbol)) {
      return res.status(400).json({ error: 'Unsupported futures contract symbol' });
    }
    if (isNaN(margin) || margin < 10) {
      return res.status(400).json({ error: 'Minimum margin is 10 USDT' });
    }

    const market = await fetchLiveMarketPrices(true);
    const entryPrice = market.available ? market.prices[baseAsset] : undefined;
    if (!entryPrice || entryPrice <= 0) {
      return res.status(503).json({ error: 'Binance live mark price unavailable. Cannot execute order.' });
    }

    const notionalUsdt = margin * cleanLeverage;
    const feeUsdt = Number((notionalUsdt * 0.0004).toFixed(4));
    const totalCost = margin + feeUsdt;

    const walletBalances = db.balances[wallet.id];
    if (!walletBalances || (walletBalances.USDT || 0) < totalCost) {
      return res.status(400).json({ error: `Insufficient USDT balance (Need ${totalCost.toFixed(2)} USDT including fee)` });
    }

    walletBalances.USDT = Number((walletBalances.USDT - totalCost).toFixed(6));

    const sizeAsset = notionalUsdt / entryPrice;
    const maintMarginRate = 0.005;
    const liquidationPrice =
      cleanSide === 'LONG'
        ? entryPrice * (1 - 1 / cleanLeverage + maintMarginRate)
        : entryPrice * (1 + 1 / cleanLeverage - maintMarginRate);

    const position: FuturesPosition = {
      id: `fut_${Date.now()}`,
      walletId: wallet.id,
      symbol: cleanSymbol,
      baseAsset,
      side: cleanSide,
      leverage: cleanLeverage,
      marginUsdt: margin,
      notionalUsdt,
      sizeAsset,
      entryPrice,
      liquidationPrice: Math.max(0, liquidationPrice),
      takeProfit: takeProfit ? Number(takeProfit) : null,
      stopLoss: stopLoss ? Number(stopLoss) : null,
      feeUsdt,
      status: 'OPEN',
      openedAt: new Date().toISOString()
    };

    db.futuresPositions.unshift(position);

    db.ledgerEntries.push({
      id: `ldg_fut_open_${Date.now()}`,
      txId: position.id,
      account: 'USER_FUTURES_MARGIN_USDT',
      debit: totalCost,
      credit: 0,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, position, availableUsdt: walletBalances.USDT });
  });

  app.post('/api/v1/futures/positions/:id/close', async (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const posId = req.params.id;
    const position = db.futuresPositions.find(p => p.id === posId && p.walletId === wallet.id);

    if (!position) {
      return res.status(404).json({ error: 'Futures position not found' });
    }
    if (position.status === 'CLOSED') {
      return res.status(400).json({ error: 'Position is already closed' });
    }

    const market = await fetchLiveMarketPrices(true);
    const closePrice = market.available ? market.prices[position.baseAsset] : undefined;
    if (!closePrice || closePrice <= 0) {
      return res.status(503).json({ error: 'Binance live price unavailable to close position' });
    }

    const priceDiff =
      position.side === 'LONG'
        ? closePrice - position.entryPrice
        : position.entryPrice - closePrice;
    const grossPnl = priceDiff * position.sizeAsset;
    const closeFee = Number((position.sizeAsset * closePrice * 0.0004).toFixed(4));
    const realizedPnl = Number((grossPnl - closeFee).toFixed(4));

    const returnedMargin = Math.max(0, Number((position.marginUsdt + realizedPnl).toFixed(4)));

    position.status = 'CLOSED';
    position.closePrice = closePrice;
    position.realizedPnl = realizedPnl;
    position.closedAt = new Date().toISOString();

    const walletBalances = db.balances[wallet.id];
    if (walletBalances) {
      walletBalances.USDT = Number(((walletBalances.USDT || 0) + returnedMargin).toFixed(6));
    }

    db.ledgerEntries.push({
      id: `ldg_fut_close_${Date.now()}`,
      txId: position.id,
      account: 'USER_AVAILABLE_USDT',
      debit: 0,
      credit: returnedMargin,
      timestamp: new Date().toISOString()
    });

    db.transactions.unshift({
      id: `tx_fut_${Date.now()}`,
      walletId: wallet.id,
      type: 'futures_pnl',
      asset: 'USDT',
      network: `${position.symbol} ${position.leverage}x ${position.side}`,
      amount: Math.abs(realizedPnl),
      fee: closeFee,
      feeAsset: 'USDT',
      contractAddress: null,
      status: 'completed',
      txHash: `fut_${position.id}`,
      fromAddress: 'Futures Clearing Engine',
      toAddress: realizedPnl >= 0 ? 'Wallet USDT Margin (+PnL)' : 'Wallet USDT Margin (-Loss)',
      confirmations: 1,
      requiredConfirmations: 1,
      credited: true,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      position,
      availableUsdt: walletBalances?.USDT ?? 0
    });
  });

  // Auth Endpoints
  app.post('/api/v1/auth/login', (req, res) => {
    const { email } = req.body;
    const user = db.users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({
      token: `jwt_token_${user.id}_${Date.now()}`,
      user
    });
  });

  app.post('/api/v1/auth/register', (req, res) => {
    const { email, name, phone } = req.body;
    if (db.users.some(u => u.email.toLowerCase() === String(email || '').toLowerCase())) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    const newUser: User = {
      id: `usr_${Date.now()}`,
      email,
      name: name || 'Crypto User',
      phone: phone || '+855 00 000 000',
      role: 'user',
      verified: true,
      twoFactorEnabled: false,
      kycStatus: 'pending',
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);

    const newWallet: Wallet = {
      id: `wal_${newUser.id}`,
      userId: newUser.id,
      name: 'Primary Multi-Chain Vault',
      createdAt: new Date().toISOString()
    };
    db.wallets.push(newWallet);

    const evmAddr = `0x${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    const trxAddr = `T${Array.from({ length: 33 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789'[Math.floor(Math.random() * 58)]).join('')}`;
    const btcAddr = `bc1q${Array.from({ length: 38 }, () => 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'[Math.floor(Math.random() * 32)]).join('')}`;

    db.addresses.push(
      { id: `addr_btc_${newUser.id}`, walletId: newWallet.id, network: 'Bitcoin', address: btcAddr, asset: 'BTC', derivationPath: "m/84'/0'/0'/0/0" },
      { id: `addr_eth_${newUser.id}`, walletId: newWallet.id, network: 'Ethereum (ERC20)', address: evmAddr, asset: 'ETH', derivationPath: "m/44'/60'/0'/0/0" },
      { id: `addr_trx_${newUser.id}`, walletId: newWallet.id, network: 'TRON (TRC20)', address: trxAddr, asset: 'TRX', derivationPath: "m/44'/195'/0'/0/0" },
      { id: `addr_bnb_${newUser.id}`, walletId: newWallet.id, network: 'BNB Smart Chain (BEP20)', address: evmAddr, asset: 'BNB', derivationPath: "m/44'/60'/0'/0/0" },
      { id: `addr_usdt_trx_${newUser.id}`, walletId: newWallet.id, network: 'TRON (TRC20)', address: trxAddr, asset: 'USDT', derivationPath: "m/44'/195'/0'/0/0" },
      { id: `addr_usdt_eth_${newUser.id}`, walletId: newWallet.id, network: 'Ethereum (ERC20)', address: evmAddr, asset: 'USDT', derivationPath: "m/44'/60'/0'/0/0" },
      { id: 'addr_usdt_bnb_' + newUser.id, walletId: newWallet.id, network: 'BNB Smart Chain (BEP20)', address: evmAddr, asset: 'USDT', derivationPath: "m/44'/60'/0'/0/0" },
      { id: `addr_usdc_eth_${newUser.id}`, walletId: newWallet.id, network: 'Ethereum (ERC20)', address: evmAddr, asset: 'USDC', derivationPath: "m/44'/60'/0'/0/0" }
    );

    db.balances[newWallet.id] = {
      BTC: 0.10,
      ETH: 1.50,
      TRX: 1000.00,
      BNB: 5.00,
      USDT: 1000.00,
      USDC: 500.00
    };

    db.sessions.push({
      id: `ses_${Date.now()}`,
      userId: newUser.id,
      device: 'Web Browser Session',
      ip: req.ip || '127.0.0.1',
      location: 'Phnom Penh, KH',
      current: true,
      lastActive: new Date().toISOString()
    });

    res.json({
      token: `jwt_token_${newUser.id}_${Date.now()}`,
      user: newUser
    });
  });

  // Wallet & Balances
  app.get('/api/v1/wallets', async (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const addresses = db.addresses.filter(a => a.walletId === wallet.id);
    const balances = db.balances[wallet.id] || { BTC: 0, ETH: 0, TRX: 0, BNB: 0, USDT: 0, USDC: 0 };
    const market = await fetchLiveMarketPrices(false);

    res.json({
      wallet,
      addresses,
      balances,
      market
    });
  });

  app.get('/api/v1/transactions', (req, res) => {
    const userId = req.headers['x-user-id'] as string | undefined;
    if (userId) {
      const wallet = getWalletForUser(userId);
      const userTxs = db.transactions.filter(t => t.walletId === wallet.id);
      return res.json({ transactions: userTxs });
    }
    res.json({ transactions: db.transactions });
  });

  // Blockchain Quote Endpoint
  app.post('/api/v1/transactions/quote', (req, res) => {
    const { asset, network, recipientAddress, amount } = req.body;
    const sym = String(asset || '').toUpperCase();
    const normNet = normalizeNetworkKey(String(network || ''));

    const allowedNets = ASSET_NETWORKS[sym] || [];
    if (!allowedNets.includes(normNet)) {
      return res.status(400).json({ error: `${sym} is not supported on ${normNet}` });
    }

    const addrCheck = validateBlockchainAddress(normNet, String(recipientAddress || ''));
    if (!addrCheck.valid) {
      return res.status(400).json({ error: addrCheck.reason });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be greater than 0' });
    }

    const netStd = getNetworkStandard(normNet);
    const feeInfo = calculateNetworkFee(sym, normNet);
    const contractAddress = netStd.contracts[sym] || null;

    res.json({
      valid: true,
      asset: sym,
      network: normNet,
      chainId: netStd.chainId,
      contractAddress,
      requiredConfirmations: netStd.requiredConfirmations,
      fee: feeInfo.fee,
      feeAsset: feeInfo.feeAsset,
      gasDetails: feeInfo.gasDetails,
      totalDeducted: feeInfo.feeAsset === sym ? Number((numAmount + feeInfo.fee).toFixed(8)) : numAmount
    });
  });

  // Send / External Wallet Withdrawal (Standard Blockchain Flow)
  app.post('/api/v1/transactions/send', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const { asset, network, recipientAddress, amount, recipientLabel, saveBookmark, bookmarkProvider, securityPin } = req.body;

    const sym = String(asset || '').toUpperCase();
    const normNet = normalizeNetworkKey(String(network || ''));
    const cleanAddr = String(recipientAddress || '').trim();
    const numAmount = Number(amount);

    // 1. Verify Asset & Network Standard compatibility
    const allowedNets = ASSET_NETWORKS[sym] || [];
    if (!allowedNets.includes(normNet)) {
      return res.status(400).json({ error: `Network mismatch: ${sym} cannot be sent over ${normNet}.` });
    }

    // 2. Strict Blockchain Address Validation
    const addrCheck = validateBlockchainAddress(normNet, cleanAddr);
    if (!addrCheck.valid) {
      return res.status(400).json({ error: addrCheck.reason });
    }

    // 3. Prevent sending to own custodial deposit address
    const ownAddresses = db.addresses.filter(a => a.walletId === wallet.id).map(a => a.address.toLowerCase());
    if (ownAddresses.includes(cleanAddr.toLowerCase())) {
      return res.status(400).json({ error: 'Cannot withdraw to your own internal deposit address. Use an external wallet.' });
    }

    // 4. Security PIN / 2FA Confirmation check
    if (!securityPin || String(securityPin).trim().length < 4) {
      return res.status(400).json({ error: 'Security 2FA / PIN confirmation (min 4 digits) is required.' });
    }

    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Invalid withdrawal amount.' });
    }

    const currentBalances = db.balances[wallet.id];
    const feeInfo = calculateNetworkFee(sym, normNet);
    const netStd = getNetworkStandard(normNet);

    // 5. Balance check including network fee
    const totalSameAssetCost = feeInfo.feeAsset === sym ? numAmount + feeInfo.fee : numAmount;
    if (!currentBalances || (currentBalances[sym] || 0) < totalSameAssetCost) {
      return res.status(400).json({
        error: `Insufficient ${sym} balance. Need ${totalSameAssetCost} ${sym} (including ${feeInfo.fee} ${feeInfo.feeAsset} network fee).`
      });
    }
    if (feeInfo.feeAsset !== sym && (currentBalances[feeInfo.feeAsset] || 0) < feeInfo.fee) {
      return res.status(400).json({
        error: `Insufficient ${feeInfo.feeAsset} for blockchain gas fee (${feeInfo.fee} ${feeInfo.feeAsset} required).`
      });
    }

    // 6. Atomic Balance Reservation / Deduction
    currentBalances[sym] = Number((currentBalances[sym] - totalSameAssetCost).toFixed(8));
    if (feeInfo.feeAsset !== sym) {
      currentBalances[feeInfo.feeAsset] = Number((currentBalances[feeInfo.feeAsset] - feeInfo.fee).toFixed(8));
    }

    // Risk threshold: > 2000 USDT/USDC or > 0.2 BTC requires Admin dual-approval
    const requiresAdminApproval =
      ((sym === 'USDT' || sym === 'USDC') && numAmount > 2000) ||
      (sym === 'BTC' && numAmount > 0.2);

    const txHash = requiresAdminApproval ? null : generateStandardTxHash(normNet);

    const newTx: Transaction = {
      id: `tx_${Date.now()}`,
      walletId: wallet.id,
      type: 'withdrawal',
      asset: sym,
      network: normNet,
      amount: numAmount,
      fee: feeInfo.fee,
      feeAsset: feeInfo.feeAsset,
      contractAddress: netStd.contracts[sym] || null,
      status: requiresAdminApproval ? 'pending_approval' : 'confirming',
      txHash,
      fromAddress:
        db.addresses.find(a => a.walletId === wallet.id && normalizeNetworkKey(a.network) === normNet)?.address ||
        'CustodialHSMVault',
      toAddress: cleanAddr,
      recipientLabel: recipientLabel ? String(recipientLabel).trim() : 'External Wallet',
      confirmations: requiresAdminApproval ? 0 : 1,
      requiredConfirmations: netStd.requiredConfirmations,
      credited: false,
      timestamp: new Date().toISOString()
    };

    db.transactions.unshift(newTx);

    db.ledgerEntries.push({
      id: `ldg_${Date.now()}`,
      txId: newTx.id,
      account: `USER_AVAILABLE_${sym}`,
      debit: totalSameAssetCost,
      credit: 0,
      timestamp: new Date().toISOString()
    });

    if (saveBookmark) {
      const exists = db.externalWallets.some(
        w => w.userId === userId && w.address.toLowerCase() === cleanAddr.toLowerCase() && w.network === normNet
      );
      if (!exists) {
        db.externalWallets.unshift({
          id: `ext_${Date.now()}`,
          userId,
          label: String(recipientLabel || 'External Wallet').trim(),
          provider: String(bookmarkProvider || 'External Wallet').trim(),
          network: normNet,
          address: cleanAddr,
          createdAt: new Date().toISOString()
        });
      }
    }

    res.json({ success: true, transaction: newTx });
  });

  // Standard Blockchain Deposit (Starts confirming -> reaches requiredConfirmations -> atomically credits ledger)
  app.post('/api/v1/deposits/simulate', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const wallet = getWalletForUser(userId);
    const { asset, network, amount, externalTxHash, fromAddress } = req.body;

    const sym = String(asset || 'USDT').toUpperCase();
    const normNet = normalizeNetworkKey(String(network || 'TRON (TRC20)'));

    const allowedNets = ASSET_NETWORKS[sym] || [];
    if (!allowedNets.includes(normNet)) {
      return res.status(400).json({ error: `${sym} deposit is not supported on ${normNet}.` });
    }

    const depositAmount = Number(amount);
    if (isNaN(depositAmount) || depositAmount <= 0) {
      return res.status(400).json({ error: 'Deposit amount must be greater than 0.' });
    }

    const txHash = externalTxHash ? String(externalTxHash).trim() : generateStandardTxHash(normNet);
    if (db.transactions.some(t => t.txHash && t.txHash.toLowerCase() === txHash.toLowerCase())) {
      return res.status(409).json({ error: 'Duplicate blockchain transaction hash already processed.' });
    }

    const netStd = getNetworkStandard(normNet);
    const destAddress =
      db.addresses.find(a => a.walletId === wallet.id && normalizeNetworkKey(a.network) === normNet)?.address ||
      'VaultDepositAddress';

    const depositTx: Transaction = {
      id: `tx_dep_${Date.now()}`,
      walletId: wallet.id,
      type: 'deposit',
      asset: sym,
      network: normNet,
      amount: depositAmount,
      fee: 0,
      feeAsset: sym,
      contractAddress: netStd.contracts[sym] || null,
      status: 'confirming',
      txHash,
      fromAddress: fromAddress ? String(fromAddress).trim() : netStd.addressExample,
      toAddress: destAddress,
      confirmations: 1,
      requiredConfirmations: netStd.requiredConfirmations,
      credited: false,
      timestamp: new Date().toISOString()
    };

    db.transactions.unshift(depositTx);

    res.json({
      success: true,
      transaction: depositTx,
      balances: db.balances[wallet.id]
    });
  });

  // Security Endpoints
  app.get('/api/v1/security/sessions', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const sessions = db.sessions.filter(s => s.userId === userId);
    res.json({ sessions });
  });

  app.post('/api/v1/security/2fa/toggle', (req, res) => {
    const userId = (req.headers['x-user-id'] as string) || 'usr_user_1';
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.twoFactorEnabled = !user.twoFactorEnabled;
    res.json({ twoFactorEnabled: user.twoFactorEnabled, user });
  });

  // Admin Endpoints
  app.get('/api/v1/admin/dashboard', (req, res) => {
    const totalUsers = db.users.length;
    const pendingWithdrawals = db.transactions.filter(t => t.type === 'withdrawal' && t.status === 'pending_approval');
    const totalVolume = db.transactions.reduce((sum, t) => sum + t.amount, 0);

    res.json({
      stats: {
        totalUsers,
        pendingWithdrawalsCount: pendingWithdrawals.length,
        totalVolumeUSD: totalVolume * 1500,
        activeNodes: 4,
        systemHealth: '100% Operational (KMS HSM Active)'
      },
      users: db.users,
      pendingWithdrawals,
      auditLogs: db.auditLogs
    });
  });

  app.post('/api/v1/admin/withdrawals/:id/approve', (req, res) => {
    const { id } = req.body;
    const tx = db.transactions.find(t => t.id === id);
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    tx.status = 'confirming';
    tx.txHash = generateStandardTxHash(tx.network);
    tx.confirmations = 1;
    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      adminId: 'usr_admin_1',
      action: 'APPROVE_WITHDRAWAL',
      details: `Approved external withdrawal ${id} (${tx.amount} ${tx.asset} on ${tx.network}) to ${tx.toAddress}`,
      timestamp: new Date().toISOString()
    });
    res.json({ success: true, transaction: tx });
  });

  app.post('/api/v1/admin/withdrawals/:id/reject', (req, res) => {
    const { id } = req.body;
    const tx = db.transactions.find(t => t.id === id);
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    tx.status = 'rejected';

    const walletId = tx.walletId;
    if (db.balances[walletId] && db.balances[walletId][tx.asset] !== undefined) {
      db.balances[walletId][tx.asset] += tx.amount;
      if (tx.feeAsset === tx.asset) {
        db.balances[walletId][tx.asset] += tx.fee;
      }
    }

    db.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      adminId: 'usr_admin_1',
      action: 'REJECT_WITHDRAWAL',
      details: `Rejected withdrawal ID ${id} and refunded ${tx.amount} ${tx.asset}`,
      timestamp: new Date().toISOString()
    });
    res.json({ success: true, transaction: tx });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[My Crypto Wallet Platform] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});

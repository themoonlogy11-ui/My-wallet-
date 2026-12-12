export type Language = 'en' | 'km';

export type NavTab =
  | 'dashboard'
  | 'futures'
  | 'assets'
  | 'receive'
  | 'send'
  | 'transactions'
  | 'security'
  | 'profile'
  | 'admin';

export interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
  name: string;
  phone: string;
  verified: boolean;
  twoFactorEnabled: boolean;
  kycStatus?: 'verified' | 'pending';
  createdAt: string;
}

export interface WalletAddress {
  id: string;
  walletId: string;
  network: string;
  address: string;
  asset: string;
  derivationPath?: string;
}

export interface ExternalWalletBookmark {
  id: string;
  userId: string;
  label: string;
  provider: string;
  network: string;
  address: string;
  createdAt: string;
}

export interface Transaction {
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
  requiredConfirmations?: number;
  credited?: boolean;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface MarketData {
  available: boolean;
  source: string;
  prices: Record<string, number>;
  changes24h: Record<string, number>;
  highs24h?: Record<string, number>;
  lows24h?: Record<string, number>;
  volumes24h?: Record<string, number>;
  updatedAt: string;
}

export interface KlineCandle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface FuturesMarketData {
  symbol: string;
  baseAsset: string;
  interval: string;
  available: boolean;
  source: string;
  markPrice: number | null;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  fundingRate: number;
  klines: KlineCandle[];
  updatedAt: string;
}

export interface FuturesPosition {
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

export interface SessionInfo {
  id: string;
  userId: string;
  device: string;
  ip: string;
  location: string;
  current: boolean;
  lastActive: string;
}

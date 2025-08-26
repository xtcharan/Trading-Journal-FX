export interface Trade {
  id: string;
  user_id: string;
  symbol: string;
  trade_type: 'buy' | 'sell';
  entry_price: number;
  exit_price?: number;
  lot_size: number;
  stop_loss?: number;
  take_profit?: number;
  entry_date: string;
  exit_date?: string;
  status: 'open' | 'win' | 'loss' | 'breakeven';
  pnl?: number;
  commission?: number;
  swap?: number;
  notes?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface TradeAttachment {
  id: string;
  trade_id: string;
  file_url: string;
  file_name: string;
  file_type: string;
  created_at: string;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  trade_id?: string;
  title: string;
  content: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnL: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
}

export interface CalendarDay {
  date: string;
  pnl: number;
  trades: number;
  status: 'profit' | 'loss' | 'breakeven' | 'no-trades';
}

export interface LotSizeCalculation {
  accountBalance: number;
  riskPercentage: number;
  stopLossPips: number;
  lotSize: number;
  riskAmount: number;
  positionValue: number;
}

// MT5 Integration Types
export interface MT5Account {
  login: number;
  server: string;
  name: string;
  company: string;
  currency: string;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  connected: boolean;
}

export interface MT5Position {
  ticket: number;
  symbol: string;
  type: 'buy' | 'sell';
  volume: number;
  openPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  profit: number;
  swap: number;
  commission: number;
  openTime: string;
  comment: string;
}

export interface MT5HistoryDeal {
  ticket: number;
  order: number;
  symbol: string;
  type: 'buy' | 'sell';
  volume: number;
  price: number;
  commission: number;
  swap: number;
  profit: number;
  time: string;
  comment: string;
  entry: 'in' | 'out';
}

export interface MT5ConnectionConfig {
  host: string;
  port: number;
  login: number;
  password: string;
  server: string;
  autoSync: boolean;
  syncInterval: number; // in minutes
}

export interface MT5ConnectionStatus {
  connected: boolean;
  lastSync: string | null;
  error: string | null;
  account: MT5Account | null;
}
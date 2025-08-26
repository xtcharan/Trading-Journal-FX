import { MT5Account, MT5Position, MT5HistoryDeal, MT5ConnectionConfig, MT5ConnectionStatus, Trade } from '@/types';

export class MT5Service {
  private ws: WebSocket | null = null;
  private config: MT5ConnectionConfig | null = null;
  private connectionStatus: MT5ConnectionStatus = {
    connected: false,
    lastSync: null,
    error: null,
    account: null,
  };
  private syncInterval: NodeJS.Timeout | null = null;
  private onTradeUpdate?: (trades: Trade[]) => void;
  private onStatusUpdate?: (status: MT5ConnectionStatus) => void;

  constructor() {
    // Check if we're in the browser environment
    if (typeof window !== 'undefined') {
      this.loadConfig();
    }
  }

  private loadConfig(): void {
    const savedConfig = localStorage.getItem('mt5-config');
    if (savedConfig) {
      this.config = JSON.parse(savedConfig);
    }
  }

  private saveConfig(): void {
    if (this.config && typeof window !== 'undefined') {
      localStorage.setItem('mt5-config', JSON.stringify(this.config));
    }
  }

  public setConfig(config: MT5ConnectionConfig): void {
    this.config = config;
    this.saveConfig();
  }

  public getConfig(): MT5ConnectionConfig | null {
    return this.config;
  }

  public getConnectionStatus(): MT5ConnectionStatus {
    return this.connectionStatus;
  }

  public onTradeUpdated(callback: (trades: Trade[]) => void): void {
    this.onTradeUpdate = callback;
  }

  public onConnectionStatusChanged(callback: (status: MT5ConnectionStatus) => void): void {
    this.onStatusUpdate = callback;
  }

  public async connect(): Promise<boolean> {
    if (!this.config) {
      this.updateStatus({ error: 'No configuration found' });
      return false;
    }

    try {
      // For demo purposes, we'll simulate MT5 connection
      // In a real implementation, you would connect to MT5 via Expert Advisor or MT5 API
      this.simulateConnection();
      return true;
    } catch (error) {
      this.updateStatus({ 
        error: error instanceof Error ? error.message : 'Connection failed',
        connected: false 
      });
      return false;
    }
  }

  public disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.stopAutoSync();

    this.updateStatus({
      connected: false,
      error: null,
      account: null,
    });
  }

  private simulateConnection(): void {
    // Simulate successful connection with mock account data
    const mockAccount: MT5Account = {
      login: this.config?.login || 12345678,
      server: this.config?.server || 'Demo-Server',
      name: 'Demo Account',
      company: 'MetaQuotes Ltd.',
      currency: 'USD',
      balance: 10000.00,
      equity: 10250.50,
      margin: 500.00,
      freeMargin: 9750.50,
      marginLevel: 2050.10,
      connected: true,
    };

    this.updateStatus({
      connected: true,
      error: null,
      account: mockAccount,
      lastSync: new Date().toISOString(),
    });

    // Start auto-sync if enabled
    if (this.config?.autoSync) {
      this.startAutoSync();
    }

    // Simulate initial trade sync
    this.syncTrades();
  }

  private startAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    // Only start auto-sync if we're actually connected
    if (!this.connectionStatus.connected) {
      console.log('🔇 Auto-sync disabled - not connected to MT5');
      return;
    }

    const intervalMs = (this.config?.syncInterval || 5) * 60 * 1000; // Convert minutes to milliseconds
    this.syncInterval = setInterval(() => {
      // Check if still connected before syncing
      if (this.connectionStatus.connected) {
        this.syncTrades();
      } else {
        console.log('🔇 Stopping auto-sync - connection lost');
        this.stopAutoSync();
      }
    }, intervalMs);
  }

  private stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  private async syncTrades(): Promise<void> {
    try {
      // Fetch real MT5 data from our API
      const response = await fetch('/api/mt5/status');

      if (!response.ok) {
        throw new Error(`Failed to fetch MT5 data: ${response.statusText}`);
      }

      const mt5Status = await response.json();

      // Update connection status
      this.updateStatus({
        connected: mt5Status.connected,
        lastSync: mt5Status.lastSync,
        error: mt5Status.error,
        account: mt5Status.account,
      });

      // If we have trades, notify listeners
      if (mt5Status.trades && mt5Status.trades.length > 0 && this.onTradeUpdate) {
        this.onTradeUpdate(mt5Status.trades);
      }

    } catch (error) {
      console.error('MT5 sync error:', error);
      this.updateStatus({
        connected: false,
        error: error instanceof Error ? error.message : 'Sync failed',
      });
    }
  }

  private generateMockTrades(): Trade[] {
    // Generate some mock trades for demonstration
    const symbols = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY'];
    const trades: Trade[] = [];

    for (let i = 0; i < 5; i++) {
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      const tradeType = Math.random() > 0.5 ? 'buy' : 'sell';
      const entryPrice = symbol === 'XAUUSD' ? 2000 + Math.random() * 50 : 1.1 + Math.random() * 0.1;
      const exitPrice = entryPrice + (Math.random() - 0.5) * (symbol === 'XAUUSD' ? 20 : 0.01);
      const lotSize = Math.round((0.01 + Math.random() * 0.2) * 100) / 100;
      const pnl = (exitPrice - entryPrice) * (tradeType === 'buy' ? 1 : -1) * lotSize * (symbol === 'XAUUSD' ? 100 : 100000);

      trades.push({
        id: `mt5-${Date.now()}-${i}`,
        user_id: 'current-user',
        symbol,
        trade_type: tradeType,
        entry_price: Math.round(entryPrice * 100) / 100,
        exit_price: Math.round(exitPrice * 100) / 100,
        lot_size: lotSize,
        entry_date: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        exit_date: new Date().toISOString(),
        status: pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven',
        pnl: Math.round(pnl * 100) / 100,
        commission: Math.round(lotSize * 2.5 * 100) / 100,
        swap: Math.round((Math.random() - 0.5) * 10 * 100) / 100,
        notes: `Auto-synced from MT5 at ${new Date().toLocaleString()}`,
        tags: ['mt5-sync'],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    return trades;
  }

  private updateStatus(updates: Partial<MT5ConnectionStatus>): void {
    this.connectionStatus = { ...this.connectionStatus, ...updates };
    
    if (this.onStatusUpdate) {
      this.onStatusUpdate(this.connectionStatus);
    }
  }

  public async getPositions(): Promise<MT5Position[]> {
    try {
      // Fetch real MT5 data from our API
      const response = await fetch('/api/mt5/status');

      if (!response.ok) {
        throw new Error(`Failed to fetch MT5 positions: ${response.statusText}`);
      }

      const mt5Status = await response.json();

      if (!mt5Status.connected) {
        throw new Error('Not connected to MT5');
      }

      // Transform MT5 positions to our format
      return (mt5Status.positions || []).map((pos: any) => ({
        ticket: pos.ticket || 0,
        symbol: pos.symbol || 'UNKNOWN',
        type: pos.type === 0 ? 'buy' : 'sell',
        volume: pos.volume || 0,
        openPrice: pos.price_open || 0,
        currentPrice: pos.price_current || pos.price_open || 0,
        sl: pos.sl || 0,
        tp: pos.tp || 0,
        profit: pos.profit || 0,
        swap: pos.swap || 0,
        commission: pos.commission || 0,
        openTime: pos.time ? new Date(pos.time * 1000).toISOString() : new Date().toISOString(),
        comment: pos.comment || '',
      }));

    } catch (error) {
      console.error('Error fetching MT5 positions:', error);
      throw error;
    }
  }

  public async getAccountInfo(): Promise<MT5Account | null> {
    return this.connectionStatus.account;
  }
}

// Singleton instance
export const mt5Service = new MT5Service();

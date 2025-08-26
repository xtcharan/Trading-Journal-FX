// Simple in-memory store for MT5 data
// In production, this would be replaced with a database or Redis

interface MT5DataStore {
  account: any;
  positions: any[];
  history: any[];
  trades: any[];
  timestamp: string;
  sync_version: string;
  connector_info: any;
}

class MT5Store {
  private data: MT5DataStore | null = null;
  private lastUpdateTime: string | null = null;

  setData(data: MT5DataStore) {
    this.data = data;
    this.lastUpdateTime = new Date().toISOString();
    console.log(`📦 MT5 Store updated: ${data.trades.length} trades, ${data.positions.length} positions`);
    console.log(`📦 Store instance ID: ${this.constructor.name}-${Date.now()}`);
  }

  getData() {
    return this.data;
  }

  getLastUpdateTime() {
    return this.lastUpdateTime;
  }

  hasData() {
    const hasData = this.data !== null;
    console.log(`📊 Store hasData check: ${hasData}, instance: ${this.constructor.name}-${Date.now()}`);
    return hasData;
  }

  clear() {
    this.data = null;
    this.lastUpdateTime = null;
  }
}

// Export singleton instance
export const mt5Store = new MT5Store();

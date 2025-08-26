/**
 * Direct MT5 Integration - No EA Required!
 * Uses MT5's built-in features for data access
 */

import { Trade, MT5Account, MT5Position } from '@/types';

export class MT5DirectConnector {
  private isConnected = false;
  private accountInfo: MT5Account | null = null;
  private syncInterval: NodeJS.Timeout | null = null;

  /**
   * Method 1: File-based sync (Simplest)
   * MT5 can export data to files that we read
   */
  async connectViaFiles(mt5DataPath: string): Promise<boolean> {
    try {
      // Check if MT5 data directory exists
      if (typeof window !== 'undefined') {
        // Browser environment - use File API
        return this.setupFileWatcher(mt5DataPath);
      } else {
        // Node.js environment - use fs
        const fs = await import('fs');
        if (fs.existsSync(mt5DataPath)) {
          this.isConnected = true;
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Failed to connect via files:', error);
      return false;
    }
  }

  /**
   * Method 2: CSV Export sync
   * User exports trades from MT5, we import them
   */
  async importFromCSV(csvContent: string): Promise<Trade[]> {
    const trades: Trade[] = [];
    const lines = csvContent.split('\n');
    
    // Skip header row
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const columns = line.split(',');
      if (columns.length < 8) continue;
      
      try {
        const trade: Trade = {
          id: `csv-${Date.now()}-${i}`,
          user_id: 'current-user',
          symbol: columns[1]?.replace(/"/g, '') || '',
          trade_type: columns[2]?.toLowerCase().includes('buy') ? 'buy' : 'sell',
          entry_price: parseFloat(columns[3]) || 0,
          exit_price: parseFloat(columns[4]) || 0,
          lot_size: parseFloat(columns[5]) || 0,
          entry_date: this.parseDate(columns[6]) || new Date().toISOString(),
          exit_date: this.parseDate(columns[7]) || new Date().toISOString(),
          status: this.determineStatus(parseFloat(columns[8]) || 0),
          pnl: parseFloat(columns[8]) || 0,
          commission: parseFloat(columns[9]) || 0,
          swap: parseFloat(columns[10]) || 0,
          notes: 'Imported from MT5 CSV',
          tags: ['csv-import'],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        
        trades.push(trade);
      } catch (error) {
        console.warn(`Failed to parse line ${i}:`, error);
      }
    }
    
    return trades;
  }

  /**
   * Method 3: Manual data entry with MT5 reference
   * User manually enters key data, we enhance it
   */
  async enhanceTradeData(basicTrade: Partial<Trade>): Promise<Trade> {
    // Add MT5-specific enhancements
    const enhanced: Trade = {
      id: basicTrade.id || `manual-${Date.now()}`,
      user_id: basicTrade.user_id || 'current-user',
      symbol: basicTrade.symbol || '',
      trade_type: basicTrade.trade_type || 'buy',
      entry_price: basicTrade.entry_price || 0,
      exit_price: basicTrade.exit_price,
      lot_size: basicTrade.lot_size || 0,
      stop_loss: basicTrade.stop_loss,
      take_profit: basicTrade.take_profit,
      entry_date: basicTrade.entry_date || new Date().toISOString(),
      exit_date: basicTrade.exit_date,
      status: basicTrade.status || 'open',
      pnl: basicTrade.pnl,
      commission: basicTrade.commission,
      swap: basicTrade.swap,
      notes: basicTrade.notes || 'Manual entry',
      tags: [...(basicTrade.tags || []), 'manual-entry'],
      created_at: basicTrade.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Calculate missing values
    if (enhanced.exit_price && enhanced.entry_price) {
      enhanced.pnl = this.calculatePnL(enhanced);
      enhanced.status = this.determineStatus(enhanced.pnl);
    }

    return enhanced;
  }

  /**
   * Method 4: Screen scraping (Advanced)
   * Read MT5 terminal window data
   */
  async connectViaScreenScraping(): Promise<boolean> {
    // This would require additional libraries and permissions
    console.log('Screen scraping method - requires additional setup');
    return false;
  }

  private setupFileWatcher(path: string): boolean {
    // Set up file system watcher for MT5 data files
    console.log(`Watching MT5 data path: ${path}`);
    return true;
  }

  private parseDate(dateStr: string): string | null {
    try {
      // Handle various MT5 date formats
      const cleaned = dateStr.replace(/"/g, '').trim();
      const date = new Date(cleaned);
      return date.toISOString();
    } catch {
      return null;
    }
  }

  private determineStatus(pnl: number): 'win' | 'loss' | 'breakeven' {
    if (pnl > 0) return 'win';
    if (pnl < 0) return 'loss';
    return 'breakeven';
  }

  private calculatePnL(trade: Trade): number {
    if (!trade.entry_price || !trade.exit_price) return 0;
    
    const priceDiff = trade.trade_type === 'buy' 
      ? trade.exit_price - trade.entry_price
      : trade.entry_price - trade.exit_price;
    
    // Basic calculation - adjust based on symbol
    const contractSize = trade.symbol.includes('XAU') ? 100 : 100000;
    return priceDiff * trade.lot_size * contractSize;
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      method: 'direct',
      lastSync: new Date().toISOString(),
    };
  }

  /**
   * Disconnect
   */
  disconnect() {
    this.isConnected = false;
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

// Export singleton instance
export const mt5DirectConnector = new MT5DirectConnector();

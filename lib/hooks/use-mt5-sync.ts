'use client';

import { useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';

export function useMT5Sync() {
  const { setTrades, setMT5Status, syncTradesFromMT5 } = useAppStore();

  const fetchMT5Data = useCallback(async () => {
    try {
      console.log('🔄 Fetching MT5 data from /api/mt5/status...');
      const response = await fetch('/api/mt5/status');

      if (!response.ok) {
        throw new Error(`Failed to fetch MT5 data: ${response.statusText}`);
      }

      const mt5Data = await response.json();
      console.log('📥 Received MT5 data:', mt5Data);

      // Update MT5 status in store
      setMT5Status({
        connected: mt5Data.connected,
        lastSync: mt5Data.lastSync,
        error: mt5Data.error,
        account: mt5Data.account,
      });

      // If we have trades, sync them to the store
      if (mt5Data.trades && mt5Data.trades.length > 0) {
        syncTradesFromMT5(mt5Data.trades);
        console.log(`✅ Synced ${mt5Data.trades.length} trades from MT5 to store`);
      } else {
        console.log('ℹ️ No trades to sync');
      }

      return mt5Data;
    } catch (error) {
      console.error('❌ Failed to fetch MT5 data:', error);

      // Update status with error
      setMT5Status({
        connected: false,
        lastSync: null,
        error: error instanceof Error ? error.message : 'Failed to fetch MT5 data',
        account: null,
      });

      throw error;
    }
  }, [setMT5Status, syncTradesFromMT5]);

  // Auto-sync every 30 seconds
  useEffect(() => {
    console.log('🚀 MT5 Sync hook initialized');

    // Initial fetch
    fetchMT5Data();

    // Set up interval for auto-sync
    const interval = setInterval(() => {
      console.log('⏰ Auto-sync interval triggered');
      fetchMT5Data();
    }, 30000);

    return () => {
      console.log('🛑 MT5 Sync hook cleanup');
      clearInterval(interval);
    };
  }, [fetchMT5Data]);

  return {
    fetchMT5Data,
  };
}

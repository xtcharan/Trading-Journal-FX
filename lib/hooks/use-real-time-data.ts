import { useEffect, useCallback, useRef } from 'react';
import { useAppStore } from '@/lib/store';

interface UseRealTimeDataOptions {
  enabled?: boolean;
  interval?: number; // in milliseconds
  onDataUpdate?: (trades: any[]) => void;
  onlyWhenConnected?: boolean; // New option to only poll when connected
}

export function useRealTimeData(options: UseRealTimeDataOptions = {}) {
  const {
    enabled = true,
    interval = 30000, // 30 seconds default
    onDataUpdate,
    onlyWhenConnected = true // Default to only poll when connected
  } = options;

  const { trades, setTrades, setMT5Status, mt5Status } = useAppStore();
  const consecutiveErrorsRef = useRef(0);
  const maxConsecutiveErrors = 3;

  const fetchMT5Data = useCallback(async () => {
    try {
      const response = await fetch('/api/mt5/status');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      consecutiveErrorsRef.current = 0; // Reset error counter on success

      // Update MT5 connection status
      setMT5Status({
        connected: data.connected || false,
        lastSync: new Date().toISOString(),
        error: null,
        account: data.account || null,
      });

      // Update trades if we have new data
      if (data.connected && data.trades && Array.isArray(data.trades)) {
        const newTrades = data.trades;

        // Only update if trades have changed
        if (JSON.stringify(newTrades) !== JSON.stringify(trades)) {
          setTrades(newTrades);

          // Call the callback if provided
          if (onDataUpdate) {
            onDataUpdate(newTrades);
          }

          console.log(`🔄 Real-time update: ${newTrades.length} trades synced`);
        }
      }

      return data;
    } catch (error) {
      consecutiveErrorsRef.current += 1;
      console.error(`❌ Failed to fetch MT5 data (${consecutiveErrorsRef.current}/${maxConsecutiveErrors}):`, error);

      // Only update status if we haven't exceeded max errors
      if (consecutiveErrorsRef.current <= maxConsecutiveErrors) {
        setMT5Status({
          connected: false,
          lastSync: new Date().toISOString(),
          error: error instanceof Error ? error.message : 'Unknown error',
          account: null,
        });
      }

      throw error;
    }
  }, [trades, setTrades, setMT5Status, onDataUpdate]);

  useEffect(() => {
    if (!enabled) return;

    // If onlyWhenConnected is true and we're not connected, don't start polling
    if (onlyWhenConnected && !mt5Status?.connected) {
      console.log('🔇 Real-time polling disabled - MT5 not connected');
      return;
    }

    // Initial fetch
    fetchMT5Data();

    // Set up interval for periodic updates
    const intervalId = setInterval(() => {
      // Check connection status before each poll
      if (onlyWhenConnected && !mt5Status?.connected && consecutiveErrorsRef.current >= maxConsecutiveErrors) {
        console.log('🔇 Stopping real-time polling - too many consecutive errors');
        return;
      }
      fetchMT5Data();
    }, interval);

    // Cleanup
    return () => {
      clearInterval(intervalId);
    };
  }, [enabled, interval, fetchMT5Data, onlyWhenConnected, mt5Status?.connected]);

  return {
    fetchMT5Data,
    trades,
    isEnabled: enabled,
    interval
  };
}

// Hook for manual refresh with loading state
export function useManualRefresh() {
  const { setTrades, setMT5Status } = useAppStore();

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/mt5/status');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      setMT5Status({
        connected: data.connected || false,
        lastSync: new Date().toISOString(),
        error: null,
        account: data.account || null,
      });

      if (data.connected && data.trades) {
        setTrades(data.trades);
        console.log(`🔄 Manual refresh: ${data.trades.length} trades synced`);
      }

      return data;
    } catch (error) {
      console.error('❌ Manual refresh failed:', error);
      
      setMT5Status({
        connected: false,
        lastSync: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
        account: null,
      });
      
      throw error;
    }
  }, [setTrades, setMT5Status]);

  return { refresh };
}

// Hook for data freshness indicator
export function useDataFreshness() {
  const { mt5Status } = useAppStore();

  const getDataAge = useCallback(() => {
    if (!mt5Status.lastSync) return null;
    
    const lastSync = new Date(mt5Status.lastSync);
    const now = new Date();
    const ageInSeconds = Math.floor((now.getTime() - lastSync.getTime()) / 1000);
    
    return ageInSeconds;
  }, [mt5Status.lastSync]);

  const getDataFreshnessStatus = useCallback(() => {
    const age = getDataAge();
    if (age === null) return 'unknown';
    
    if (age < 60) return 'fresh'; // Less than 1 minute
    if (age < 300) return 'recent'; // Less than 5 minutes
    if (age < 900) return 'stale'; // Less than 15 minutes
    return 'outdated'; // More than 15 minutes
  }, [getDataAge]);

  const getFreshnessColor = useCallback(() => {
    const status = getDataFreshnessStatus();
    switch (status) {
      case 'fresh': return 'text-green-600';
      case 'recent': return 'text-blue-600';
      case 'stale': return 'text-yellow-600';
      case 'outdated': return 'text-red-600';
      default: return 'text-gray-600';
    }
  }, [getDataFreshnessStatus]);

  const getFreshnessText = useCallback(() => {
    const age = getDataAge();
    if (age === null) return 'Unknown';
    
    if (age < 60) return `${age}s ago`;
    if (age < 3600) return `${Math.floor(age / 60)}m ago`;
    return `${Math.floor(age / 3600)}h ago`;
  }, [getDataAge]);

  return {
    dataAge: getDataAge(),
    freshnessStatus: getDataFreshnessStatus(),
    freshnessColor: getFreshnessColor(),
    freshnessText: getFreshnessText(),
    isConnected: mt5Status.connected,
    hasError: !!mt5Status.error,
    error: mt5Status.error
  };
}

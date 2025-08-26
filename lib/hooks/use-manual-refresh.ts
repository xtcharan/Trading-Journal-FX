import { useEffect, useCallback, useState } from 'react';
import { useAppStore } from '@/lib/store';

interface UseManualRefreshOptions {
  onRefreshComplete?: (data: any) => void;
  onRefreshError?: (error: Error) => void;
}

export function useManualRefresh(options: UseManualRefreshOptions = {}) {
  const { onRefreshComplete, onRefreshError } = options;
  const { setTrades, setMT5Status } = useAppStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null);

  const refreshMT5Data = useCallback(async () => {
    if (isRefreshing) return; // Prevent multiple simultaneous refreshes

    setIsRefreshing(true);
    try {
      console.log('🔄 Manual refresh initiated...');
      const response = await fetch('/api/mt5/status');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Update MT5 connection status
      setMT5Status({
        connected: data.connected || false,
        lastSync: new Date().toISOString(),
        error: data.error || null,
        account: data.account || null,
      });

      // Update trades if we have new data
      if (data.connected && data.trades && Array.isArray(data.trades)) {
        setTrades(data.trades);
        console.log(`✅ Manual refresh: ${data.trades.length} trades synced`);
      } else {
        console.log('ℹ️ Manual refresh: No trades data available');
      }

      setLastRefreshTime(new Date());
      
      // Call success callback
      if (onRefreshComplete) {
        onRefreshComplete(data);
      }

      return data;
    } catch (error) {
      console.error('❌ Manual refresh failed:', error);
      
      // Update status with error
      setMT5Status({
        connected: false,
        lastSync: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Manual refresh failed',
        account: null,
      });

      // Call error callback
      if (onRefreshError && error instanceof Error) {
        onRefreshError(error);
      }
      
      throw error;
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, setTrades, setMT5Status, onRefreshComplete, onRefreshError]);

  // Listen for manual refresh events from other components
  useEffect(() => {
    const handleManualRefresh = () => {
      refreshMT5Data();
    };

    window.addEventListener('mt5-manual-refresh', handleManualRefresh);
    
    return () => {
      window.removeEventListener('mt5-manual-refresh', handleManualRefresh);
    };
  }, [refreshMT5Data]);

  // Keyboard shortcut for manual refresh (Ctrl+R or Cmd+R)
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
        event.preventDefault();
        refreshMT5Data();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [refreshMT5Data]);

  return {
    refreshMT5Data,
    isRefreshing,
    lastRefreshTime,
    // Helper function to format last refresh time
    getLastRefreshFormatted: () => {
      if (!lastRefreshTime) return null;
      return lastRefreshTime.toLocaleTimeString();
    }
  };
}

// Hook specifically for components that need to trigger refresh
export function useRefreshTrigger() {
  const triggerRefresh = useCallback(() => {
    window.dispatchEvent(new CustomEvent('mt5-manual-refresh'));
  }, []);

  return { triggerRefresh };
}

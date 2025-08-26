import { useState, useEffect, useCallback } from 'react';
import { MT5ConnectionConfig, MT5ConnectionStatus, Trade, MT5Account, MT5Position } from '@/types';
import { mt5Service } from '@/lib/mt5-service';

export function useMT5() {
  const [connectionStatus, setConnectionStatus] = useState<MT5ConnectionStatus>(
    mt5Service.getConnectionStatus()
  );
  const [config, setConfig] = useState<MT5ConnectionConfig | null>(
    mt5Service.getConfig()
  );
  const [isConnecting, setIsConnecting] = useState(false);
  const [positions, setPositions] = useState<MT5Position[]>([]);

  useEffect(() => {
    // Set up status change listener
    mt5Service.onConnectionStatusChanged((status) => {
      setConnectionStatus(status);
    });

    // Set up trade update listener
    mt5Service.onTradeUpdated((trades) => {
      // This will be handled by the parent component
      console.log('New trades from MT5:', trades);
    });

    return () => {
      // Cleanup listeners if needed
    };
  }, []);

  const connect = useCallback(async (newConfig?: MT5ConnectionConfig) => {
    setIsConnecting(true);
    
    try {
      if (newConfig) {
        mt5Service.setConfig(newConfig);
        setConfig(newConfig);
      }

      const success = await mt5Service.connect();
      
      if (success && connectionStatus.connected) {
        // Load positions after successful connection
        try {
          const currentPositions = await mt5Service.getPositions();
          setPositions(currentPositions);
        } catch (error) {
          console.error('Failed to load positions:', error);
        }
      }

      return success;
    } catch (error) {
      console.error('Connection failed:', error);
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, [connectionStatus.connected]);

  const disconnect = useCallback(() => {
    mt5Service.disconnect();
    setPositions([]);
  }, []);

  const updateConfig = useCallback((newConfig: MT5ConnectionConfig) => {
    mt5Service.setConfig(newConfig);
    setConfig(newConfig);
  }, []);

  const refreshPositions = useCallback(async () => {
    if (!connectionStatus.connected) return;

    try {
      const currentPositions = await mt5Service.getPositions();
      setPositions(currentPositions);
    } catch (error) {
      console.error('Failed to refresh positions:', error);
    }
  }, [connectionStatus.connected]);

  const getAccountInfo = useCallback(async (): Promise<MT5Account | null> => {
    if (!connectionStatus.connected) return null;
    
    try {
      return await mt5Service.getAccountInfo();
    } catch (error) {
      console.error('Failed to get account info:', error);
      return null;
    }
  }, [connectionStatus.connected]);

  const syncTrades = useCallback((onTradesReceived: (trades: Trade[]) => void) => {
    mt5Service.onTradeUpdated(onTradesReceived);
  }, []);

  return {
    // State
    connectionStatus,
    config,
    isConnecting,
    positions,
    
    // Actions
    connect,
    disconnect,
    updateConfig,
    refreshPositions,
    getAccountInfo,
    syncTrades,
    
    // Computed
    isConnected: connectionStatus.connected,
    hasError: !!connectionStatus.error,
    lastSync: connectionStatus.lastSync,
    account: connectionStatus.account,
  };
}

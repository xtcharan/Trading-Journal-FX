'use client';

import { useEffect } from 'react';
import { useMT5 } from '@/lib/hooks/use-mt5';
import { useAppStore } from '@/lib/store';
import { Download, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

export default function MT5TradeSync() {
  const { syncTrades, isConnected, connectionStatus } = useMT5();
  const { syncTradesFromMT5, setIsLoadingTrades } = useAppStore();

  useEffect(() => {
    if (isConnected) {
      // Set up trade sync callback
      syncTrades((trades) => {
        setIsLoadingTrades(true);
        try {
          syncTradesFromMT5(trades);
          console.log(`Synced ${trades.length} trades from MT5`);
        } catch (error) {
          console.error('Failed to sync trades:', error);
        } finally {
          setIsLoadingTrades(false);
        }
      });
    }
  }, [isConnected, syncTrades, syncTradesFromMT5, setIsLoadingTrades]);

  if (!isConnected) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800">MT5 Not Connected</h3>
            <p className="text-sm text-yellow-700 mt-1">
              Connect to your MT5 account to automatically sync your trades.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <div>
            <h3 className="text-sm font-medium text-green-800">MT5 Connected</h3>
            <p className="text-sm text-green-700">
              {connectionStatus.lastSync 
                ? `Last sync: ${new Date(connectionStatus.lastSync).toLocaleString()}`
                : 'Ready to sync trades'
              }
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {connectionStatus.account && (
            <div className="text-sm text-green-700 text-right">
              <div>Account: {connectionStatus.account.login}</div>
              <div>Balance: ${connectionStatus.account.balance.toFixed(2)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

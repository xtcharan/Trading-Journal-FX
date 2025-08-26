'use client';

import { useState } from 'react';
import { Wifi, WifiOff, Settings, RefreshCw, AlertCircle } from 'lucide-react';
import { useMT5 } from '@/lib/hooks/use-mt5';
import MT5ConnectionDialog from './MT5ConnectionDialog';

export default function MT5StatusIndicator() {
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const { 
    connectionStatus, 
    isConnected, 
    hasError, 
    lastSync, 
    account,
    refreshPositions 
  } = useMT5();

  const handleRefresh = async () => {
    if (isConnected) {
      await refreshPositions();
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-gray-200 shadow-sm">
        {/* Connection Status Icon */}
        <div className="flex items-center gap-2">
          {isConnected ? (
            <div className="flex items-center gap-1">
              <Wifi className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-green-700">MT5</span>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <WifiOff className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-red-700">MT5</span>
            </div>
          )}
        </div>

        {/* Account Info */}
        {isConnected && account && (
          <div className="text-xs text-gray-600 border-l border-gray-200 pl-2">
            <div>#{account.login}</div>
            <div>${account.balance.toFixed(2)}</div>
          </div>
        )}

        {/* Error Indicator */}
        {hasError && (
          <div title={connectionStatus.error || 'Connection error'}>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
        )}

        {/* Last Sync */}
        {lastSync && (
          <div className="text-xs text-gray-500 border-l border-gray-200 pl-2">
            {new Date(lastSync).toLocaleTimeString()}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-1 border-l border-gray-200 pl-2">
          {isConnected && (
            <button
              onClick={handleRefresh}
              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              title="Refresh data"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          )}
          
          <button
            onClick={() => setShowConnectionDialog(true)}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            title="MT5 Settings"
          >
            <Settings className="w-3 h-3" />
          </button>
        </div>
      </div>

      <MT5ConnectionDialog
        isOpen={showConnectionDialog}
        onClose={() => setShowConnectionDialog(false)}
      />
    </>
  );
}

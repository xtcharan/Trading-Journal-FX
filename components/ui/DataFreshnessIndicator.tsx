'use client';

import { RefreshCw, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { useDataFreshness, useManualRefresh } from '@/lib/hooks/use-real-time-data';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface DataFreshnessIndicatorProps {
  showRefreshButton?: boolean;
  compact?: boolean;
  className?: string;
}

export default function DataFreshnessIndicator({ 
  showRefreshButton = true, 
  compact = false,
  className 
}: DataFreshnessIndicatorProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { refresh } = useManualRefresh();
  const {
    freshnessStatus,
    freshnessColor,
    freshnessText,
    isConnected,
    hasError,
    error
  } = useDataFreshness();

  const handleRefresh = async () => {
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const getStatusIcon = () => {
    if (hasError) {
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    }
    
    if (isConnected) {
      return <Wifi className="h-4 w-4 text-green-500" />;
    }
    
    return <WifiOff className="h-4 w-4 text-gray-400" />;
  };

  const getStatusText = () => {
    if (hasError) {
      return compact ? 'Error' : `Error: ${error}`;
    }
    
    if (!isConnected) {
      return compact ? 'Offline' : 'MT5 Disconnected';
    }
    
    return compact ? freshnessText : `Last update: ${freshnessText}`;
  };

  if (compact) {
    return (
      <div className={cn('flex items-center space-x-2', className)}>
        {getStatusIcon()}
        <span className={cn('text-sm', freshnessColor)}>
          {getStatusText()}
        </span>
        {showRefreshButton && (
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            title="Refresh data"
          >
            <RefreshCw className={cn(
              'h-4 w-4 text-gray-500',
              isRefreshing && 'animate-spin'
            )} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={cn(
      'flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg',
      className
    )}>
      <div className="flex items-center space-x-3">
        {getStatusIcon()}
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-900">
              {isConnected ? 'MT5 Connected' : 'MT5 Status'}
            </span>
            <span className={cn(
              'px-2 py-1 text-xs font-medium rounded-full',
              isConnected 
                ? 'bg-green-100 text-green-800' 
                : hasError 
                ? 'bg-red-100 text-red-800'
                : 'bg-gray-100 text-gray-800'
            )}>
              {isConnected ? 'Online' : hasError ? 'Error' : 'Offline'}
            </span>
          </div>
          <p className={cn('text-sm', freshnessColor)}>
            {getStatusText()}
          </p>
        </div>
      </div>
      
      {showRefreshButton && (
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className={cn(
            'h-4 w-4',
            isRefreshing && 'animate-spin'
          )} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      )}
    </div>
  );
}

// Compact version for headers
export function CompactDataIndicator({ className }: { className?: string }) {
  return (
    <DataFreshnessIndicator 
      compact 
      showRefreshButton={false} 
      className={className} 
    />
  );
}

// Status badge only
export function DataStatusBadge({ className }: { className?: string }) {
  const { isConnected, hasError } = useDataFreshness();
  
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-1 text-xs font-medium rounded-full',
      isConnected 
        ? 'bg-green-100 text-green-800' 
        : hasError 
        ? 'bg-red-100 text-red-800'
        : 'bg-gray-100 text-gray-800',
      className
    )}>
      {isConnected ? (
        <>
          <Wifi className="h-3 w-3 mr-1" />
          Live
        </>
      ) : hasError ? (
        <>
          <AlertTriangle className="h-3 w-3 mr-1" />
          Error
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3 mr-1" />
          Offline
        </>
      )}
    </span>
  );
}

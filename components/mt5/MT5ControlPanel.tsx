'use client';

import { useState, useEffect } from 'react';
import { Play, Square, RefreshCw, Terminal, Wifi, WifiOff } from 'lucide-react';

interface ProcessStatus {
  running: boolean;
  pid: number | null;
  startTime: string | null;
  lastOutput: string[];
}

interface MT5ControlResponse {
  success: boolean;
  message: string;
  status: ProcessStatus;
}

export default function MT5ControlPanel() {
  const [processStatus, setProcessStatus] = useState<ProcessStatus>({
    running: false,
    pid: null,
    startTime: null,
    lastOutput: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showOutput, setShowOutput] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);

  // Check process status on component mount
  useEffect(() => {
    checkProcessStatus();
  }, []);

  const checkProcessStatus = async () => {
    try {
      const response = await fetch('/api/mt5/control');
      const data: MT5ControlResponse = await response.json();
      setProcessStatus(data.status);
    } catch (error) {
      console.error('Failed to check process status:', error);
    }
  };

  const startConnector = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/mt5/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' })
      });

      const data: MT5ControlResponse = await response.json();
      setProcessStatus(data.status);
      
      if (data.success) {
        setShowOutput(true);
      }
    } catch (error) {
      console.error('Failed to start MT5 connector:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const stopConnector = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/mt5/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stop' })
      });

      const data: MT5ControlResponse = await response.json();
      setProcessStatus(data.status);
    } catch (error) {
      console.error('Failed to stop MT5 connector:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const manualRefresh = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/mt5/status');
      if (response.ok) {
        setLastRefresh(new Date().toLocaleTimeString());
        // Trigger a custom event that other components can listen to
        window.dispatchEvent(new CustomEvent('mt5-manual-refresh'));
      }
    } catch (error) {
      console.error('Failed to refresh MT5 data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatUptime = (startTime: string | null) => {
    if (!startTime) return 'N/A';
    const start = new Date(startTime);
    const now = new Date();
    const diff = now.getTime() - start.getTime();
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${processStatus.running ? 'bg-green-500' : 'bg-gray-400'}`}></div>
          <h3 className="text-lg font-semibold text-gray-900">MT5 Connector Control</h3>
          {processStatus.running ? (
            <Wifi className="h-5 w-5 text-green-500" />
          ) : (
            <WifiOff className="h-5 w-5 text-gray-400" />
          )}
        </div>
        <button
          onClick={() => setShowOutput(!showOutput)}
          className="text-sm text-gray-500 hover:text-gray-700 flex items-center space-x-1"
        >
          <Terminal className="h-4 w-4" />
          <span>{showOutput ? 'Hide' : 'Show'} Output</span>
        </button>
      </div>

      {/* Status Information */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm font-medium text-gray-600">Status</div>
          <div className={`text-lg font-semibold ${processStatus.running ? 'text-green-600' : 'text-gray-500'}`}>
            {processStatus.running ? 'Running' : 'Stopped'}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm font-medium text-gray-600">Process ID</div>
          <div className="text-lg font-semibold text-gray-900">
            {processStatus.pid || 'N/A'}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm font-medium text-gray-600">Uptime</div>
          <div className="text-lg font-semibold text-gray-900">
            {formatUptime(processStatus.startTime)}
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap gap-3 mb-4">
        {!processStatus.running ? (
          <button
            onClick={startConnector}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Play className="h-4 w-4" />
            <span>{isLoading ? 'Starting...' : 'Start MT5 Connector'}</span>
          </button>
        ) : (
          <button
            onClick={stopConnector}
            disabled={isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Square className="h-4 w-4" />
            <span>{isLoading ? 'Stopping...' : 'Stop Connector'}</span>
          </button>
        )}

        <button
          onClick={manualRefresh}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Manual Refresh</span>
        </button>

        <button
          onClick={checkProcessStatus}
          className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          <Terminal className="h-4 w-4" />
          <span>Check Status</span>
        </button>
      </div>

      {lastRefresh && (
        <div className="text-sm text-green-600 mb-4">
          ✅ Last manual refresh: {lastRefresh}
        </div>
      )}

      {/* Process Output */}
      {showOutput && (
        <div className="bg-gray-900 text-green-400 rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400">Process Output (Last 10 lines)</span>
            <button
              onClick={checkProcessStatus}
              className="text-xs text-gray-400 hover:text-white"
            >
              Refresh Output
            </button>
          </div>
          {processStatus.lastOutput.length > 0 ? (
            processStatus.lastOutput.map((line, index) => (
              <div key={index} className="mb-1">
                {line}
              </div>
            ))
          ) : (
            <div className="text-gray-500">No output available</div>
          )}
        </div>
      )}
    </div>
  );
}

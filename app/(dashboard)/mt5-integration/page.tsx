'use client';

import { useState } from 'react';
import { Download, ExternalLink, Settings, Wifi, WifiOff, RefreshCw, AlertCircle, CheckCircle, FileText, Upload, Code, Play } from 'lucide-react';
import { useMT5 } from '@/lib/hooks/use-mt5';
import { useMT5Sync } from '@/lib/hooks/use-mt5-sync';
import { useAppStore } from '@/lib/store';
import MT5ConnectionDialog from '@/components/mt5/MT5ConnectionDialog';
import MT5CSVImport from '@/components/mt5/MT5CSVImport';

export default function MT5IntegrationPage() {
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const { trades } = useAppStore();
  const {
    connectionStatus,
    isConnected,
    hasError,
    lastSync,
    account,
    positions,
    refreshPositions
  } = useMT5();

  // Use the MT5 sync hook to automatically fetch and sync data
  useMT5Sync();

  const handleDownloadEA = () => {
    // Create a download link for the Expert Advisor
    const link = document.createElement('a');
    link.href = '/mt5-ea/TradeJournalConnector.mq5';
    link.download = 'TradeJournalConnector.mq5';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadGuide = () => {
    // Open the setup guide
    window.open('/mt5-ea/README.md', '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">MT5 Integration</h1>
          <p className="text-gray-600">Connect your MetaTrader 5 account for automatic trade synchronization</p>
        </div>
        <button 
          onClick={() => setShowConnectionDialog(true)}
          className="btn-primary"
        >
          <Settings className="h-4 w-4 mr-2" />
          Configure Connection
        </button>
      </div>

      {/* Connection Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Connection Status</h3>
            {isConnected && (
              <button
                onClick={refreshPositions}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                title="Refresh data"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {isConnected ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Wifi className="w-5 h-5" />
                  <span className="font-medium">Connected</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red-600">
                  <WifiOff className="w-5 h-5" />
                  <span className="font-medium">Disconnected</span>
                </div>
              )}
            </div>

            {hasError && (
              <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-800">Connection Error</p>
                  <p className="text-sm text-red-700">{connectionStatus.error}</p>
                </div>
              </div>
            )}

            {lastSync && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">Last sync:</span> {new Date(lastSync).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Account Information */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h3>
          
          {account ? (
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Account:</span>
                <span className="font-medium">#{account.login}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Server:</span>
                <span className="font-medium">{account.server}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Balance:</span>
                <span className="font-medium text-green-600">${account.balance.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Equity:</span>
                <span className="font-medium">${account.equity.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Free Margin:</span>
                <span className="font-medium">${account.freeMargin.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Margin Level:</span>
                <span className="font-medium">{account.marginLevel.toFixed(2)}%</span>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <WifiOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No account information available</p>
              <p className="text-sm">Connect to MT5 to view account details</p>
            </div>
          )}
        </div>
      </div>

      {/* Open Positions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Open Positions</h3>
        
        {positions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Ticket</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Symbol</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Volume</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Open Price</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Current Price</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {positions.map((position) => (
                  <tr key={position.ticket}>
                    <td className="py-3 px-4 text-sm text-gray-900">{position.ticket}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{position.symbol}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        position.type === 'buy' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {position.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">{position.volume}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">{position.openPrice.toFixed(5)}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">{position.currentPrice.toFixed(5)}</td>
                    <td className={`py-3 px-4 text-sm font-medium ${
                      position.profit >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {position.profit >= 0 ? '+' : ''}${position.profit.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="w-8 h-8 mx-auto mb-2 opacity-50">📊</div>
            <p>No open positions</p>
            <p className="text-sm">Your open trades will appear here when connected</p>
          </div>
        )}
      </div>

      {/* CSV Import */}
      <MT5CSVImport />

      {/* Connection Methods */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Connection Methods</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* Method 1: CSV Import */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Upload className="w-5 h-5 text-green-600" />
              <h4 className="font-medium text-gray-900">CSV Import</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Export trades from MT5 and import them manually. No additional software required.
            </p>
            <div className="text-xs text-green-600 font-medium">✅ Easiest • No EA needed</div>
          </div>

          {/* Method 2: Python Script */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Code className="w-5 h-5 text-blue-600" />
              <h4 className="font-medium text-gray-900">Python Script</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Run a Python script that connects directly to MT5. Automatic sync.
            </p>
            <div className="text-xs text-blue-600 font-medium">🔄 Automatic • No EA needed</div>
          </div>

          {/* Method 3: Expert Advisor */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Play className="w-5 h-5 text-purple-600" />
              <h4 className="font-medium text-gray-900">Expert Advisor</h4>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Install an EA in MT5 for real-time synchronization. Most advanced option.
            </p>
            <div className="text-xs text-purple-600 font-medium">⚡ Real-time • EA required</div>
          </div>
        </div>
      </div>

      {/* Setup Instructions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Setup Instructions</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Option 1: CSV Import (Recommended) */}
          <div className="border border-green-200 bg-green-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Upload className="w-5 h-5 text-green-600" />
              <h4 className="font-medium text-green-900">Option 1: CSV Import (Easiest)</h4>
            </div>
            <ol className="text-sm text-green-800 space-y-2 list-decimal list-inside">
              <li>Open MT5 → History tab</li>
              <li>Right-click → &quot;Save as Report&quot;</li>
              <li>Export as CSV format</li>
              <li>Upload CSV file above ⬆️</li>
            </ol>
            <div className="mt-3 text-xs text-green-600 font-medium">
              ✅ No additional software • Works immediately
            </div>
          </div>

          {/* Option 2: Python Script */}
          <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Code className="w-5 h-5 text-blue-600" />
              <h4 className="font-medium text-blue-900">Option 2: Python Script (Auto-sync)</h4>
            </div>
            <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
              <li>Install Python (if not installed)</li>
              <li>Run: <code className="bg-blue-100 px-1 rounded">python scripts/setup_mt5.py</code></li>
              <li>Start MT5 and login</li>
              <li>Run: <code className="bg-blue-100 px-1 rounded">python scripts/mt5_connector.py</code></li>
            </ol>
            <div className="mt-3 text-xs text-blue-600 font-medium">
              🔄 Automatic sync • No EA needed
            </div>
          </div>

          {/* Option 3: Expert Advisor */}
          <div className="border border-purple-200 bg-purple-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Play className="w-5 h-5 text-purple-600" />
              <h4 className="font-medium text-purple-900">Option 3: Expert Advisor (Advanced)</h4>
            </div>
            <ol className="text-sm text-purple-800 space-y-2 list-decimal list-inside">
              <li>Download EA file below</li>
              <li>Copy to MT5/MQL5/Experts/</li>
              <li>Compile in MetaEditor</li>
              <li>Drag EA onto chart</li>
            </ol>
            <div className="mt-3 space-x-2">
              <button
                onClick={handleDownloadEA}
                className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs hover:bg-purple-200 transition-colors"
              >
                <Download className="w-3 h-3" />
                Download EA
              </button>
              <button
                onClick={handleDownloadGuide}
                className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs hover:bg-purple-200 transition-colors"
              >
                <FileText className="w-3 h-3" />
                Guide
              </button>
            </div>
          </div>

          {/* Option 4: Manual Entry */}
          <div className="border border-gray-200 bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Settings className="w-5 h-5 text-gray-600" />
              <h4 className="font-medium text-gray-900">Option 4: Manual Entry</h4>
            </div>
            <ol className="text-sm text-gray-700 space-y-2 list-decimal list-inside">
              <li>Go to Trade Log page</li>
              <li>Click &quot;Add Trade&quot; button</li>
              <li>Enter trade details manually</li>
              <li>Save and track performance</li>
            </ol>
            <div className="mt-3 text-xs text-gray-600 font-medium">
              📝 Full control • No automation
            </div>
          </div>
        </div>
      </div>

      <MT5ConnectionDialog
        isOpen={showConnectionDialog}
        onClose={() => setShowConnectionDialog(false)}
      />
    </div>
  );
}

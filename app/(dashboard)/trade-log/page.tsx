'use client';

import { useState, useEffect } from 'react';
import { Plus, Filter, Download, Search, Eye, Edit, Trash2, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDate, formatPercentage, getTradeStatusColor } from '@/lib/utils';
import { cn } from '@/lib/utils';
import MT5TradeSync from '@/components/mt5/MT5TradeSync';
import { useAppStore } from '@/lib/store';

// Real MT5 trade data is now loaded from the store

// Cross-check interface
interface TradeDiscrepancy {
  type: 'missing_in_frontend' | 'missing_in_mt5' | 'data_mismatch' | 'duplicate';
  tradeId: string;
  details: string;
  mt5Trade?: any;
  frontendTrade?: any;
}

interface CrossCheckResult {
  status: 'success' | 'warning' | 'error';
  totalMT5Trades: number;
  totalFrontendTrades: number;
  discrepancies: TradeDiscrepancy[];
  lastChecked: string;
}

export default function TradeLogPage() {
  const [selectedTrades, setSelectedTrades] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [crossCheckResult, setCrossCheckResult] = useState<CrossCheckResult | null>(null);
  const [isRunningCrossCheck, setIsRunningCrossCheck] = useState(false);
  const [showCrossCheckDetails, setShowCrossCheckDetails] = useState(false);

  const { trades, setTrades } = useAppStore();

  // Fetch MT5 data on component mount
  useEffect(() => {
    const fetchMT5Data = async () => {
      try {
        const response = await fetch('/api/mt5/status');
        const data = await response.json();
        console.log('MT5 Status:', data);

        if (data.connected && data.trades) {
          setTrades(data.trades);
          console.log('Loaded trades from MT5:', data.trades);
        }
      } catch (error) {
        console.error('Failed to fetch MT5 data:', error);
      }
    };

    fetchMT5Data();

    // Set up polling every 30 seconds
    const interval = setInterval(fetchMT5Data, 30000);
    return () => clearInterval(interval);
  }, [setTrades]);

  // Cross-check function
  const runCrossCheck = async () => {
    setIsRunningCrossCheck(true);
    try {
      console.log('🔍 Starting trade history cross-check...');

      // Fetch MT5 data
      const response = await fetch('/api/mt5/status');
      if (!response.ok) {
        throw new Error('Failed to fetch MT5 data');
      }

      const mt5Data = await response.json();
      const mt5Trades = mt5Data.trades || [];
      const frontendTrades = trades;

      console.log(`📊 MT5 Trades: ${mt5Trades.length}, Frontend Trades: ${frontendTrades.length}`);

      const discrepancies: TradeDiscrepancy[] = [];

      // Check for trades in MT5 but missing in frontend
      mt5Trades.forEach((mt5Trade: any) => {
        const frontendMatch = frontendTrades.find(ft =>
          ft.id === mt5Trade.id ||
          (ft.symbol === mt5Trade.symbol &&
           Math.abs(new Date((ft as any).entry_date || (ft as any).entryTime || '').getTime() - new Date(mt5Trade.entryTime).getTime()) < 60000)
        );

        if (!frontendMatch) {
          discrepancies.push({
            type: 'missing_in_frontend',
            tradeId: mt5Trade.id,
            details: `MT5 trade ${mt5Trade.symbol} (${mt5Trade.entryTime}) not found in frontend`,
            mt5Trade
          });
        } else {
          // Check for data mismatches
          const frontendPnl = (frontendMatch as any).pnl || 0;
          const mt5Pnl = mt5Trade.pnl || 0;
          const pnlDiff = Math.abs(frontendPnl - mt5Pnl);
          if (pnlDiff > 0.01) {
            discrepancies.push({
              type: 'data_mismatch',
              tradeId: mt5Trade.id,
              details: `P&L mismatch: Frontend ${frontendPnl}, MT5 ${mt5Pnl}`,
              mt5Trade,
              frontendTrade: frontendMatch
            });
          }
        }
      });

      // Check for trades in frontend but missing in MT5
      frontendTrades.forEach((frontendTrade: any) => {
        if (frontendTrade.source !== 'MT5') return; // Skip manual trades

        const mt5Match = mt5Trades.find((mt5Trade: any) =>
          mt5Trade.id === frontendTrade.id ||
          (mt5Trade.symbol === frontendTrade.symbol &&
           Math.abs(new Date(mt5Trade.entryTime).getTime() - new Date(frontendTrade.entry_date || frontendTrade.entryTime).getTime()) < 60000)
        );

        if (!mt5Match) {
          discrepancies.push({
            type: 'missing_in_mt5',
            tradeId: frontendTrade.id,
            details: `Frontend trade ${frontendTrade.symbol} not found in MT5`,
            frontendTrade
          });
        }
      });

      const result: CrossCheckResult = {
        status: discrepancies.length === 0 ? 'success' : discrepancies.length > 5 ? 'error' : 'warning',
        totalMT5Trades: mt5Trades.length,
        totalFrontendTrades: frontendTrades.length,
        discrepancies,
        lastChecked: new Date().toISOString()
      };

      setCrossCheckResult(result);
      console.log('✅ Cross-check completed:', result);

    } catch (error) {
      console.error('❌ Cross-check failed:', error);
      setCrossCheckResult({
        status: 'error',
        totalMT5Trades: 0,
        totalFrontendTrades: trades.length,
        discrepancies: [{
          type: 'missing_in_mt5',
          tradeId: 'error',
          details: `Failed to fetch MT5 data: ${error instanceof Error ? error.message : 'Unknown error'}`
        }],
        lastChecked: new Date().toISOString()
      });
    } finally {
      setIsRunningCrossCheck(false);
    }
  };

  // Use real trades from MT5, no mock data fallback
  const displayTrades = trades;

  const filteredTrades = displayTrades.filter(trade => {
    const symbol = (trade as any).symbol || '';
    const status = (trade as any).status || '';
    const matchesSearch = symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         status.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const handleSelectTrade = (tradeId: string) => {
    setSelectedTrades(prev => 
      prev.includes(tradeId) 
        ? prev.filter(id => id !== tradeId)
        : [...prev, tradeId]
    );
  };

  const handleSelectAll = () => {
    setSelectedTrades(
      selectedTrades.length === filteredTrades.length 
        ? [] 
        : filteredTrades.map(trade => trade.id)
    );
  };

  // Calculate summary stats from real data
  const totalPnL = filteredTrades.reduce((sum, trade) => sum + ((trade as any).pnl || 0), 0);
  const winningTrades = filteredTrades.filter(trade => (trade as any).status === 'win').length;
  const losingTrades = filteredTrades.filter(trade => (trade as any).status === 'loss').length;
  const totalTrades = filteredTrades.length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
  const profitTrades = filteredTrades.filter(trade => ((trade as any).pnl || 0) > 0);
  const lossTrades = filteredTrades.filter(trade => ((trade as any).pnl || 0) < 0);
  const totalProfit = profitTrades.reduce((sum, trade) => sum + ((trade as any).pnl || 0), 0);
  const totalLoss = Math.abs(lossTrades.reduce((sum, trade) => sum + ((trade as any).pnl || 0), 0));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Trade Log</h1>
          <p className="text-gray-600">Manage and analyze your trades</p>
          {crossCheckResult && (
            <div className="flex items-center mt-2 space-x-2">
              {crossCheckResult.status === 'success' && (
                <div className="flex items-center text-green-600 text-sm">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  All trades synced correctly
                </div>
              )}
              {crossCheckResult.status === 'warning' && (
                <div className="flex items-center text-yellow-600 text-sm">
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  {crossCheckResult.discrepancies.length} discrepancies found
                </div>
              )}
              {crossCheckResult.status === 'error' && (
                <div className="flex items-center text-red-600 text-sm">
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  Sync issues detected
                </div>
              )}
              <button
                onClick={() => setShowCrossCheckDetails(!showCrossCheckDetails)}
                className="text-blue-600 hover:text-blue-800 text-sm underline"
              >
                View Details
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={runCrossCheck}
            disabled={isRunningCrossCheck}
            className="btn-secondary flex items-center"
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isRunningCrossCheck && "animate-spin")} />
            {isRunningCrossCheck ? 'Checking...' : 'Cross-Check'}
          </button>
          <button
            onClick={() => setShowAddTrade(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Trade
          </button>
        </div>
      </div>

      {/* MT5 Integration */}
      <MT5TradeSync />

      {/* Cross-Check Details Panel */}
      {showCrossCheckDetails && crossCheckResult && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Trade History Cross-Check Results</h3>
            <button
              onClick={() => setShowCrossCheckDetails(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900">MT5 Trades</h4>
              <p className="text-2xl font-bold text-blue-600">{crossCheckResult.totalMT5Trades}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900">Frontend Trades</h4>
              <p className="text-2xl font-bold text-green-600">{crossCheckResult.totalFrontendTrades}</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <h4 className="font-medium text-orange-900">Discrepancies</h4>
              <p className="text-2xl font-bold text-orange-600">{crossCheckResult.discrepancies.length}</p>
            </div>
          </div>

          {crossCheckResult.discrepancies.length > 0 && (
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Issues Found:</h4>
              <div className="space-y-2">
                {crossCheckResult.discrepancies.map((discrepancy, index) => (
                  <div key={index} className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className={cn(
                        'px-2 py-1 text-xs font-medium rounded',
                        discrepancy.type === 'missing_in_frontend' && 'bg-red-100 text-red-800',
                        discrepancy.type === 'missing_in_mt5' && 'bg-yellow-100 text-yellow-800',
                        discrepancy.type === 'data_mismatch' && 'bg-orange-100 text-orange-800',
                        discrepancy.type === 'duplicate' && 'bg-purple-100 text-purple-800'
                      )}>
                        {discrepancy.type.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-500">{discrepancy.tradeId}</span>
                    </div>
                    <p className="text-sm text-gray-700 mt-2">{discrepancy.details}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 text-sm text-gray-500">
            Last checked: {new Date(crossCheckResult.lastChecked).toLocaleString()}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Net Cumulative P&L</h3>
          <p className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
            {totalPnL >= 0 ? '+' : ''}{formatCurrency(totalPnL)}
          </p>
          <p className="text-sm text-gray-500 mt-1">Total trades: {totalTrades}</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Win Ratio</h3>
          <div className="flex items-center space-x-4">
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-success-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${winRate}%` }}
              ></div>
            </div>
            <span className="text-lg font-bold text-gray-900">{formatPercentage(winRate)}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-500 mt-2">
            <span>Winners: {winningTrades}</span>
            <span>Losers: {losingTrades}</span>
          </div>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Profit vs Loss</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-success-600">Profit:</span>
              <span className="text-sm font-medium text-success-600">+{formatCurrency(totalProfit)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-danger-600">Loss:</span>
              <span className="text-sm font-medium text-danger-600">-{formatCurrency(totalLoss)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search trades..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="win">Wins</option>
              <option value="loss">Losses</option>
              <option value="breakeven">Breakeven</option>
              <option value="open">Open</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <button className="btn-secondary">
              <Filter className="h-4 w-4 mr-2" />
              No filters
            </button>
            <button className="btn-secondary">
              <Download className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Trade Table */}
      <div className="card p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4">
                  <input
                    type="checkbox"
                    checked={selectedTrades.length === filteredTrades.length && filteredTrades.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Open Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Symbol</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Close Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Entry Price</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Exit Price</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Net P&L</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Net ROI</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Zella Insight</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTrades.map((trade) => {
                const tradeData = trade as any;
                const entryDate = tradeData.date || tradeData.entry_date || tradeData.entryTime;
                const exitDate = tradeData.date || tradeData.exit_date || tradeData.exitTime;
                const entryPrice = tradeData.entryPrice || tradeData.entry_price;
                const exitPrice = tradeData.exitPrice || tradeData.exit_price;
                const pnl = tradeData.pnl || 0;
                const roi = tradeData.roi || 0;

                return (
                  <tr key={trade.id} className="trade-row">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedTrades.includes(trade.id)}
                        onChange={() => handleSelectTrade(trade.id)}
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">{formatDate(entryDate)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{tradeData.symbol}</td>
                    <td className="py-3 px-4">
                      <span className={cn('status-badge', `status-${tradeData.status}`)}>
                        {tradeData.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">{formatDate(exitDate)}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">${entryPrice}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">${exitPrice}</td>
                    <td className={cn(
                      'py-3 px-4 text-sm font-medium',
                      pnl >= 0 ? 'text-success-600' : 'text-danger-600'
                    )}>
                      {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                    </td>
                    <td className={cn(
                      'py-3 px-4 text-sm font-medium',
                      roi >= 0 ? 'text-success-600' : 'text-danger-600'
                    )}>
                      {roi >= 0 ? '+' : ''}{formatPercentage(roi)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {tradeData.source === 'MT5' ? '🔗 MT5' : '1 ⭐'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <button className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                          <Edit className="h-4 w-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-danger-600 transition-colors">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            Result: 1 - {filteredTrades.length} of {filteredTrades.length} trades
          </div>
          <div className="flex items-center space-x-2">
            <button className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors">
              Previous
            </button>
            <button className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors">
              1
            </button>
            <button className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
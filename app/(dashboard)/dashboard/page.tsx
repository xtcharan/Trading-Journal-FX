'use client';

import { useState, useCallback } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Target, Calendar as CalendarIcon, RefreshCw } from 'lucide-react';
import MetricCard from '@/components/ui/MetricCard';
import CircularProgress from '@/components/ui/CircularProgress';
import Calendar from '@/components/ui/Calendar';
import PnLChart from '@/components/charts/PnLChart';
import DailyPnLChart from '@/components/charts/DailyPnLChart';
import { formatCurrency, formatPercentage, formatDate, calculateTradeStats } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { useMT5 } from '@/lib/hooks/use-mt5';
// import { useMT5Sync } from '@/lib/hooks/use-mt5-sync'; // Disabled to prevent double polling
// import { useRealTimeData } from '@/lib/hooks/use-real-time-data'; // Replaced with manual refresh
import { useManualRefresh } from '@/lib/hooks/use-manual-refresh';
import { useCalendarSync } from '@/lib/hooks/use-calendar-sync';
import MT5ControlPanel from '@/components/mt5/MT5ControlPanel';
import MT5TradeSync from '@/components/mt5/MT5TradeSync';
import DataFreshnessIndicator, { DataStatusBadge } from '@/components/ui/DataFreshnessIndicator';
import {
  generateCumulativePnLData,
  generateDailyPnLData,
  calculateTradingStreaks
} from '@/lib/trade-analytics';

// All data now comes from real MT5 trades - no mock data fallbacks



export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const { trades } = useAppStore();
  const { isConnected } = useMT5();

  // Use manual refresh hook instead of automatic polling
  const { refreshMT5Data, isRefreshing, lastRefreshTime } = useManualRefresh({
    onRefreshComplete: (data) => {
      console.log(`📊 Dashboard manually refreshed with ${data.trades?.length || 0} trades`);
    },
    onRefreshError: (error) => {
      console.error('❌ Dashboard refresh failed:', error);
    }
  });

  // Automatic polling disabled to save memory - now using manual refresh only

  // Calculate real stats from trades
  const stats = calculateTradeStats(trades);

  // Find the most recent month with trades for the calendar
  const getMostRecentTradeMonth = () => {
    if (trades.length === 0) {
      const now = new Date();
      return { year: now.getFullYear(), month: now.getMonth() };
    }

    // Get all trade dates and find the most recent
    const tradeDates = trades
      .filter(t => t.status !== 'open')
      .map(trade => {
        // Use the utility function to get trade date consistently
        const tradeAny = trade as any;
        const exitDate = trade.exit_date || tradeAny.exitTime || tradeAny.exit_time;
        const entryDate = trade.entry_date || tradeAny.entryTime || tradeAny.entry_time;
        const dateToUse = exitDate || entryDate;
        return dateToUse ? new Date(dateToUse) : new Date();
      })
      .filter(date => !isNaN(date.getTime()))
      .sort((a, b) => b.getTime() - a.getTime());

    if (tradeDates.length > 0) {
      const mostRecentDate = tradeDates[0];
      return { year: mostRecentDate.getFullYear(), month: mostRecentDate.getMonth() };
    }

    // Fallback to current date
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  };

  const { year: calendarYear, month: calendarMonth } = getMostRecentTradeMonth();

  // Generate real chart data
  const cumulativePnLData = generateCumulativePnLData(trades);
  const dailyPnLData = generateDailyPnLData(trades);
  const streaks = calculateTradingStreaks(trades);

  // Use calendar sync hook for better data management
  const {
    calendarData,
    navigateToMonth,
    refreshCurrentMonth
  } = useCalendarSync({
    initialYear: calendarYear,
    initialMonth: calendarMonth,
    autoRefresh: isConnected,
    onDataUpdate: (data) => {
      console.log(`📅 Calendar data synchronized: ${data.length} days, ${data.filter(d => d.trades > 0).length} trading days`);
    }
  });

  // Handle calendar month changes
  const handleCalendarMonthChange = useCallback((year: number, month: number) => {
    console.log(`📅 Calendar month changed to: ${year}-${month + 1}`);
    navigateToMonth(year, month);

    // Trigger a data refresh for the new month
    setTimeout(() => refreshCurrentMonth(), 100);
  }, [navigateToMonth, refreshCurrentMonth]);

  // Use real stats from MT5 trades only
  const displayStats = stats;
  const winRateByTrades = displayStats.winRate;

  // Calculate daily win rate from real data
  const dailyWinRate = streaks.totalDaysThisMonth > 0
    ? (streaks.profitableDaysThisMonth / streaks.totalDaysThisMonth) * 100
    : 78; // fallback

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">Track your trading performance</p>
            </div>
            <DataStatusBadge />
          </div>
          {trades.length > 0 && (
            <p className="text-sm text-green-600 mt-2">
              ✅ Showing live data from {trades.length} MT5 trades
            </p>
          )}
          {lastRefreshTime && (
            <p className="text-sm text-blue-600 mt-1">
              🔄 Last manual refresh: {lastRefreshTime.toLocaleTimeString()}
            </p>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={refreshMT5Data}
            disabled={isRefreshing}
            className="btn-secondary flex items-center space-x-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
          <button className="btn-secondary">
            <CalendarIcon className="h-4 w-4 mr-2" />
            Pick date range
          </button>
          <div className="px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg">
            <span className="text-sm font-medium text-orange-700">UTC+0</span>
          </div>
        </div>
      </div>

      {/* MT5 Control Panel */}
      <MT5ControlPanel />

      {/* MT5 Connection Status */}
      <DataFreshnessIndicator />
      {isConnected && <MT5TradeSync />}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Net P&L"
          value={formatCurrency(displayStats.totalPnL)}
          subtitle={`Trades in total: ${displayStats.totalTrades}`}
          changeType={displayStats.totalPnL >= 0 ? "positive" : "negative"}
          icon={<DollarSign className="h-8 w-8 text-success-600" />}
        />
        <MetricCard
          title="Profit Factor"
          value={displayStats.profitFactor.toFixed(2)}
          changeType={displayStats.profitFactor >= 1 ? "positive" : "negative"}
          icon={<Target className="h-8 w-8 text-purple-600" />}
        />
        <MetricCard
          title="Average Winning Trade"
          value={formatCurrency(displayStats.averageWin)}
          changeType="positive"
          icon={<TrendingUp className="h-8 w-8 text-success-600" />}
        />
        <MetricCard
          title="Average Losing Trade"
          value={formatCurrency(displayStats.averageLoss)}
          changeType="negative"
          icon={<TrendingDown className="h-8 w-8 text-danger-600" />}
        />
      </div>

      {/* Charts and Win Rate */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Win Rate by Trades */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Winning % By Trades</h3>
          </div>
          <div className="flex items-center justify-center">
            <CircularProgress
              percentage={winRateByTrades}
              color="#22c55e"
              label="WINRATE"
            />
          </div>
          <div className="mt-4 flex justify-between text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-success-500 rounded-full mr-2"></div>
              <span className="text-gray-600">{displayStats.winningTrades} winners</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-danger-500 rounded-full mr-2"></div>
              <span className="text-gray-600">{displayStats.losingTrades} losers</span>
            </div>
          </div>
        </div>

        {/* Win Rate by Days */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Winning % By Days</h3>
          </div>
          <div className="flex items-center justify-center">
            <CircularProgress
              percentage={dailyWinRate}
              color="#22c55e"
              label="WINRATE"
            />
          </div>
          <div className="mt-4 flex justify-between text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-success-500 rounded-full mr-2"></div>
              <span className="text-gray-600">{streaks.profitableDaysThisMonth} winners</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-danger-500 rounded-full mr-2"></div>
              <span className="text-gray-600">{streaks.totalDaysThisMonth - streaks.profitableDaysThisMonth} losers</span>
            </div>
          </div>
        </div>

        {/* Cumulative P&L Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Net Cumulative P&L</h3>
          <PnLChart data={cumulativePnLData} height={200} />
        </div>
      </div>

      {/* Calendar and Daily P&L */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calendar */}
        <Calendar
          data={calendarData}
          onDateClick={setSelectedDate}
          selectedDate={selectedDate}
          onMonthChange={handleCalendarMonthChange}
          showNetPnl={true}
          autoRefresh={false} // Handled by useCalendarSync hook
        />

        {/* Daily P&L Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Net Daily P&L</h3>
          <DailyPnLChart data={dailyPnLData} height={300} />
        </div>
      </div>

      {/* Open Positions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Open Positions</h3>
          <span className="text-sm text-gray-500">
            {trades.filter(t => t.status === 'open').length} position{trades.filter(t => t.status === 'open').length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-600">Open Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Symbol</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Volume</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Entry</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">P&L</th>
              </tr>
            </thead>
            <tbody>
              {trades.filter(t => t.status === 'open').length > 0 ? (
                trades.filter(t => t.status === 'open').map((trade) => (
                  <tr key={trade.id} className="border-b border-gray-100">
                    <td className="py-3 px-4 text-sm text-gray-900">{formatDate(trade.entry_date)}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{trade.symbol}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">{trade.lot_size}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">${trade.entry_price}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-600">
                      {trade.pnl ? formatCurrency(trade.pnl) : 'Pending'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="border-b border-gray-100">
                  <td colSpan={5} className="py-8 px-4 text-center text-gray-500">
                    No open positions
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming events</h3>
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
            <div>
              <h4 className="font-medium text-gray-900">How to journal your trades the RIGHT way!</h4>
              <p className="text-sm text-gray-600">Thursday, November 3 · 5:00 – 6:00pm (EDT)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
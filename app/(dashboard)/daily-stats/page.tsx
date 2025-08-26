'use client';

import { useState } from 'react';
import { Calendar, TrendingUp, TrendingDown, Clock, Target } from 'lucide-react';
import MetricCard from '@/components/ui/MetricCard';
import DailyPnLChart from '@/components/charts/DailyPnLChart';
import { formatCurrency, formatPercentage, calculateTradeStats } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { useRealTimeData } from '@/lib/hooks/use-real-time-data';
import { CompactDataIndicator } from '@/components/ui/DataFreshnessIndicator';
import {
  generateHourlyPerformanceData,
  generateDailyPnLData,
  calculateTradingSessionsPerformance,
  calculateTradingStreaks
} from '@/lib/trade-analytics';

// Removed mock data - using only real MT5 trade data

// All data now comes from real MT5 trades - no mock data fallbacks

export default function DailyStatsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month'>('today');
  const { trades } = useAppStore();

  // Enable real-time data updates
  useRealTimeData({
    enabled: true,
    interval: 30000,
    onDataUpdate: (newTrades) => {
      console.log(`📊 Daily stats updated with ${newTrades.length} trades`);
    }
  });

  // Calculate real data from trades
  const hourlyData = generateHourlyPerformanceData(trades);
  const weeklyData = generateDailyPnLData(trades);
  const tradingSessions = calculateTradingSessionsPerformance(trades);
  const streaks = calculateTradingStreaks(trades);

  // Calculate period-specific stats
  const calculatePeriodStats = (period: 'today' | 'week' | 'month') => {
    const now = new Date();
    let filteredTrades = trades.filter(t => t.status !== 'open');

    switch (period) {
      case 'today':
        const today = now.toISOString().split('T')[0];
        filteredTrades = filteredTrades.filter(t =>
          (t.exit_date || t.entry_date).startsWith(today)
        );
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filteredTrades = filteredTrades.filter(t =>
          new Date(t.exit_date || t.entry_date) >= weekAgo
        );
        break;
      case 'month':
        const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredTrades = filteredTrades.filter(t =>
          new Date(t.exit_date || t.entry_date) >= monthAgo
        );
        break;
    }

    const stats = calculateTradeStats(filteredTrades);
    return {
      pnl: stats.totalPnL,
      trades: stats.totalTrades,
      winRate: stats.winRate,
    };
  };

  const getCurrentStats = () => {
    return calculatePeriodStats(selectedPeriod);
  };

  const currentStats = getCurrentStats();
  const activeHourlyData = hourlyData.filter(hour => hour.trades > 0);
  const displayHourlyData = activeHourlyData;

  const bestHour = displayHourlyData.reduce((best, current) =>
    current.pnl > best.pnl ? current : best
  );
  const worstHour = displayHourlyData.reduce((worst, current) =>
    current.pnl < worst.pnl ? current : worst
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Daily Stats</h1>
              <p className="text-gray-600">Analyze your daily trading performance</p>
            </div>
            <CompactDataIndicator />
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {(['today', 'week', 'month'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Current Period Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title={`${selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} P&L`}
          value={formatCurrency(currentStats.pnl)}
          changeType={currentStats.pnl >= 0 ? 'positive' : 'negative'}
          icon={currentStats.pnl >= 0 ? 
            <TrendingUp className="h-8 w-8 text-success-600" /> : 
            <TrendingDown className="h-8 w-8 text-danger-600" />
          }
        />
        <MetricCard
          title="Total Trades"
          value={currentStats.trades}
          subtitle={`Average: ${(currentStats.pnl / currentStats.trades).toFixed(2)} per trade`}
          icon={<Target className="h-8 w-8 text-purple-600" />}
        />
        <MetricCard
          title="Win Rate"
          value={formatPercentage(currentStats.winRate)}
          changeType={currentStats.winRate >= 70 ? 'positive' : currentStats.winRate >= 50 ? 'neutral' : 'negative'}
          icon={<Calendar className="h-8 w-8 text-blue-600" />}
        />
      </div>

      {/* Performance by Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Performance */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance by Hour</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
            {displayHourlyData.map((hour) => (
              <div key={hour.hour} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="font-medium text-gray-900">{hour.hour}</span>
                </div>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="text-gray-600">{hour.trades} trades</span>
                  <span className={`font-medium ${
                    hour.pnl >= 0 ? 'text-success-600' : 'text-danger-600'
                  }`}>
                    {hour.pnl >= 0 ? '+' : ''}{formatCurrency(hour.pnl)}
                  </span>
                  <span className="text-gray-600">{formatPercentage(hour.winRate)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Best/Worst Hours */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Trading Insights</h3>
          <div className="space-y-4">
            <div className="p-4 bg-success-50 border border-success-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-success-800">Best Hour</h4>
                  <p className="text-sm text-success-600">{bestHour.hour}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-success-800">{formatCurrency(bestHour.pnl)}</p>
                  <p className="text-sm text-success-600">{bestHour.trades} trades</p>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-danger-50 border border-danger-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-danger-800">Worst Hour</h4>
                  <p className="text-sm text-danger-600">{worstHour.hour}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-danger-800">{formatCurrency(worstHour.pnl)}</p>
                  <p className="text-sm text-danger-600">{worstHour.trades} trades</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Trading Sessions</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-600">{tradingSessions.london.name}:</span>
                  <span className={`font-medium ${tradingSessions.london.pnl >= 0 ? 'text-blue-800' : 'text-red-600'}`}>
                    {tradingSessions.london.pnl >= 0 ? '+' : ''}{formatCurrency(tradingSessions.london.pnl)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">{tradingSessions.newYork.name}:</span>
                  <span className={`font-medium ${tradingSessions.newYork.pnl >= 0 ? 'text-blue-800' : 'text-red-600'}`}>
                    {tradingSessions.newYork.pnl >= 0 ? '+' : ''}{formatCurrency(tradingSessions.newYork.pnl)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">{tradingSessions.asian.name}:</span>
                  <span className={`font-medium ${tradingSessions.asian.pnl >= 0 ? 'text-blue-800' : 'text-red-600'}`}>
                    {tradingSessions.asian.pnl >= 0 ? '+' : ''}{formatCurrency(tradingSessions.asian.pnl)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Performance Chart */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Performance</h3>
        <DailyPnLChart data={weeklyData} height={300} />
      </div>

      {/* Trading Streaks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Streaks</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-success-50 rounded-lg">
              <span className="font-medium text-success-800">Winning Streak</span>
              <span className="text-2xl font-bold text-success-600">
                {streaks.currentWinStreak > 0 ? `${streaks.currentWinStreak} days` : 'None'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="font-medium text-gray-800">Profitable Days This Month</span>
              <span className="text-2xl font-bold text-gray-900">
                {streaks.profitableDaysThisMonth}/{streaks.totalDaysThisMonth}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Records</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <span className="font-medium text-purple-800">Best Day</span>
              <span className="text-2xl font-bold text-purple-600">
                {bestHour ? formatCurrency(bestHour.pnl) : '+$0'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
              <span className="font-medium text-orange-800">Longest Win Streak</span>
              <span className="text-2xl font-bold text-orange-600">
                {streaks.longestWinStreak} days
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
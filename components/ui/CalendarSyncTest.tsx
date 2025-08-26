'use client';

import React, { useState } from 'react';
import { RefreshCw, Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { useCalendarSync } from '@/lib/hooks/use-calendar-sync';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export default function CalendarSyncTest() {
  const { trades } = useAppStore();
  const [testMonth, setTestMonth] = useState(new Date().getMonth());
  const [testYear, setTestYear] = useState(new Date().getFullYear());

  const {
    calendarData,
    navigateToMonth,
    refreshCurrentMonth,
    getMonthStats,
    getMonthName,
    isLoading,
    lastUpdateTime,
    hasData,
    isEmpty
  } = useCalendarSync({
    initialYear: testYear,
    initialMonth: testMonth,
    autoRefresh: false, // Manual control for testing
    onDataUpdate: (data) => {
      console.log('📅 Test Calendar Data Updated:', data);
    }
  });

  const monthStats = getMonthStats();

  const handlePrevMonth = () => {
    const newDate = new Date(testYear, testMonth - 1);
    setTestYear(newDate.getFullYear());
    setTestMonth(newDate.getMonth());
    navigateToMonth(newDate.getFullYear(), newDate.getMonth());
  };

  const handleNextMonth = () => {
    const newDate = new Date(testYear, testMonth + 1);
    setTestYear(newDate.getFullYear());
    setTestMonth(newDate.getMonth());
    navigateToMonth(newDate.getFullYear(), newDate.getMonth());
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Calendar Sync Test
        </h3>
        <button
          onClick={refreshCurrentMonth}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handlePrevMonth}
          className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
        >
          ← Previous
        </button>
        <h4 className="text-lg font-medium">{getMonthName()}</h4>
        <button
          onClick={handleNextMonth}
          className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
        >
          Next →
        </button>
      </div>

      {/* Status Information */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">Total Trades</div>
          <div className="text-lg font-semibold">{trades.length}</div>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">Calendar Days</div>
          <div className="text-lg font-semibold">{calendarData.length}</div>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">Trading Days</div>
          <div className="text-lg font-semibold">{monthStats.tradingDays}</div>
        </div>
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600">Win Rate</div>
          <div className="text-lg font-semibold">{monthStats.winRate.toFixed(1)}%</div>
        </div>
      </div>

      {/* Month Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-800">Total P&L</span>
          </div>
          <div className={`text-xl font-bold ${monthStats.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(monthStats.totalPnL)}
          </div>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-800">Avg Per Day</span>
          </div>
          <div className="text-xl font-bold text-green-600">
            {formatCurrency(monthStats.averagePnLPerDay)}
          </div>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="h-4 w-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-800">Avg Per Trade</span>
          </div>
          <div className="text-xl font-bold text-purple-600">
            {formatCurrency(monthStats.averagePnLPerTrade)}
          </div>
        </div>
      </div>

      {/* Data Status */}
      <div className="border-t pt-4">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div>
            Status: {hasData ? (isEmpty ? 'No trades this month' : 'Data loaded') : 'No data'}
          </div>
          <div>
            Last Update: {lastUpdateTime ? lastUpdateTime.toLocaleTimeString() : 'Never'}
          </div>
        </div>
      </div>

      {/* Sample Calendar Data (for debugging) */}
      {calendarData.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
            View Raw Calendar Data ({calendarData.length} days)
          </summary>
          <div className="mt-2 max-h-40 overflow-y-auto bg-gray-50 p-3 rounded text-xs">
            <pre>{JSON.stringify(calendarData.slice(0, 5), null, 2)}</pre>
            {calendarData.length > 5 && (
              <div className="text-gray-500 mt-2">... and {calendarData.length - 5} more days</div>
            )}
          </div>
        </details>
      )}
    </div>
  );
}

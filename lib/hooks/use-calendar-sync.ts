import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { generateCalendarData } from '@/lib/trade-analytics';

interface CalendarDay {
  date: Date;
  pnl: number;
  trades: number;
  commission?: number;
  swap?: number;
  netPnl?: number;
  isCurrentMonth: boolean;
}

interface UseCalendarSyncOptions {
  initialYear?: number;
  initialMonth?: number;
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
  onDataUpdate?: (data: CalendarDay[]) => void;
}

export function useCalendarSync(options: UseCalendarSyncOptions = {}) {
  const {
    initialYear = new Date().getFullYear(),
    initialMonth = new Date().getMonth(),
    autoRefresh = false,
    refreshInterval = 30000,
    onDataUpdate
  } = options;

  const { trades } = useAppStore();
  const [currentYear, setCurrentYear] = useState(initialYear);
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [calendarData, setCalendarData] = useState<CalendarDay[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState<Date | null>(null);

  // Generate calendar data for current month
  const generateCurrentCalendarData = useCallback(() => {
    setIsLoading(true);
    try {
      const data = generateCalendarData(trades, currentYear, currentMonth);
      setCalendarData(data);
      setLastUpdateTime(new Date());
      
      if (onDataUpdate) {
        onDataUpdate(data);
      }
      
      console.log(`📅 Calendar data updated for ${currentYear}-${currentMonth + 1}:`, {
        totalDays: data.length,
        tradingDays: data.filter(d => d.trades > 0).length,
        totalTrades: data.reduce((sum, d) => sum + d.trades, 0),
        totalPnL: data.reduce((sum, d) => sum + d.pnl, 0)
      });
    } catch (error) {
      console.error('❌ Failed to generate calendar data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [trades, currentYear, currentMonth, onDataUpdate]);

  // Navigate to different month
  const navigateToMonth = useCallback((year: number, month: number) => {
    setCurrentYear(year);
    setCurrentMonth(month);
  }, []);

  // Navigate relative to current month
  const navigateRelative = useCallback((direction: 'prev' | 'next') => {
    const date = new Date(currentYear, currentMonth);
    if (direction === 'prev') {
      date.setMonth(date.getMonth() - 1);
    } else {
      date.setMonth(date.getMonth() + 1);
    }
    setCurrentYear(date.getFullYear());
    setCurrentMonth(date.getMonth());
  }, [currentYear, currentMonth]);

  // Force refresh current month data
  const refreshCurrentMonth = useCallback(() => {
    generateCurrentCalendarData();
  }, [generateCurrentCalendarData]);

  // Update calendar data when trades or month changes
  useEffect(() => {
    generateCurrentCalendarData();
  }, [generateCurrentCalendarData]);

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      generateCurrentCalendarData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, generateCurrentCalendarData]);

  // Get statistics for current month
  const getMonthStats = useCallback(() => {
    const totalTrades = calendarData.reduce((sum, day) => sum + day.trades, 0);
    const totalPnL = calendarData.reduce((sum, day) => sum + day.pnl, 0);
    const totalNetPnL = calendarData.reduce((sum, day) => sum + (day.netPnl || day.pnl), 0);
    const tradingDays = calendarData.filter(day => day.trades > 0).length;
    const profitableDays = calendarData.filter(day => (day.netPnl || day.pnl) > 0).length;
    const winRate = tradingDays > 0 ? (profitableDays / tradingDays) * 100 : 0;

    return {
      totalTrades,
      totalPnL,
      totalNetPnL,
      tradingDays,
      profitableDays,
      winRate,
      averagePnLPerDay: tradingDays > 0 ? totalPnL / tradingDays : 0,
      averagePnLPerTrade: totalTrades > 0 ? totalPnL / totalTrades : 0
    };
  }, [calendarData]);

  // Get formatted month name
  const getMonthName = useCallback(() => {
    const date = new Date(currentYear, currentMonth);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [currentYear, currentMonth]);

  return {
    // Data
    calendarData,
    currentYear,
    currentMonth,
    isLoading,
    lastUpdateTime,
    
    // Navigation
    navigateToMonth,
    navigateRelative,
    
    // Actions
    refreshCurrentMonth,
    
    // Utilities
    getMonthStats,
    getMonthName,
    
    // Helpers
    hasData: calendarData.length > 0,
    isEmpty: calendarData.every(day => day.trades === 0),
    getLastUpdateFormatted: () => lastUpdateTime?.toLocaleTimeString() || null
  };
}

// Hook for multi-month calendar data (useful for reports)
export function useMultiMonthCalendarSync(monthCount: number = 3) {
  const { trades } = useAppStore();
  const [data, setData] = useState<Array<{
    year: number;
    month: number;
    monthName: string;
    data: CalendarDay[];
    totalPnl: number;
    totalTrades: number;
  }>>([]);

  const generateMultiMonthData = useCallback(() => {
    const results = [];
    const currentDate = new Date();
    
    for (let i = 0; i < monthCount; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const calendarData = generateCalendarData(trades, date.getFullYear(), date.getMonth());
      
      results.push({
        year: date.getFullYear(),
        month: date.getMonth(),
        monthName: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        data: calendarData,
        totalPnl: calendarData.reduce((sum, day) => sum + day.pnl, 0),
        totalTrades: calendarData.reduce((sum, day) => sum + day.trades, 0)
      });
    }
    
    setData(results);
  }, [trades, monthCount]);

  useEffect(() => {
    generateMultiMonthData();
  }, [generateMultiMonthData]);

  return {
    data,
    refresh: generateMultiMonthData,
    totalMonths: monthCount
  };
}

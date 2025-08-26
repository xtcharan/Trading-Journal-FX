'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, startOfWeek, endOfWeek } from 'date-fns';
import { cn, formatCurrency } from '@/lib/utils';

interface CalendarDay {
  date: Date;
  pnl: number;
  trades: number;
  commission?: number;
  swap?: number;
  netPnl?: number;
  isCurrentMonth: boolean;
}

interface CalendarProps {
  data?: CalendarDay[];
  onDateClick?: (date: Date) => void;
  selectedDate?: Date;
  initialDate?: Date; // Allow setting initial month/year
  onMonthChange?: (year: number, month: number) => void; // Callback for month navigation
  showNetPnl?: boolean; // Option to show net P&L including fees
  autoRefresh?: boolean; // Enable automatic data refresh
}

export default function Calendar({
  data = [],
  onDateClick,
  selectedDate,
  initialDate,
  onMonthChange,
  showNetPnl = false,
  autoRefresh = false
}: CalendarProps) {
  // Initialize with the month that has the most recent trade data, or current date as fallback
  const getInitialDate = () => {
    if (initialDate) return initialDate;

    // Find the most recent trade date from the data
    if (data.length > 0) {
      const sortedDates = data
        .map(d => d.date)
        .sort((a, b) => b.getTime() - a.getTime());
      return sortedDates[0] || new Date();
    }

    return new Date();
  };

  const [currentDate, setCurrentDate] = useState(getInitialDate());

  // Debug: Log calendar data when it changes
  React.useEffect(() => {
    console.log('📅 Calendar data updated:', {
      dataLength: data.length,
      currentMonth: format(currentDate, 'MMMM yyyy'),
      sampleData: data.slice(0, 3),
      showNetPnl,
      autoRefresh
    });
  }, [data, currentDate, showNetPnl, autoRefresh]);

  // Auto-refresh effect
  React.useEffect(() => {
    if (!autoRefresh || !onMonthChange) return;

    const refreshInterval = setInterval(() => {
      // Trigger a refresh for the current month
      onMonthChange(currentDate.getFullYear(), currentDate.getMonth());
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(refreshInterval);
  }, [autoRefresh, onMonthChange, currentDate]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  // Get the full calendar grid (6 weeks) including days from previous/next months
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday = 0
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getDayData = (date: Date) => {
    return data.find(d => {
      // More robust date comparison to handle timezone issues
      const dayDate = new Date(d.date);
      return dayDate.getFullYear() === date.getFullYear() &&
             dayDate.getMonth() === date.getMonth() &&
             dayDate.getDate() === date.getDate();
    });
  };

  const getDayStatus = (dayData?: CalendarDay) => {
    if (!dayData || dayData.trades === 0) return 'no-trades';

    // Use net P&L if available and showNetPnl is enabled
    const pnlToCheck = showNetPnl && dayData.netPnl !== undefined
      ? dayData.netPnl
      : dayData.pnl;

    if (pnlToCheck > 0) return 'profit';
    if (pnlToCheck < 0) return 'loss';
    return 'breakeven';
  };

  const getDisplayPnL = (dayData: CalendarDay) => {
    return showNetPnl && dayData.netPnl !== undefined
      ? dayData.netPnl
      : dayData.pnl;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }

      // Notify parent component of month change for data refresh
      if (onMonthChange) {
        onMonthChange(newDate.getFullYear(), newDate.getMonth());
      }

      return newDate;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          {format(currentDate, 'MMMM yyyy')}
        </h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigateMonth('prev')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigateMonth('next')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-1">
          {days.map(day => {
            const dayData = getDayData(day);
            const status = getDayStatus(dayData);
            const isSelected = selectedDate?.toDateString() === day.toDateString();
            const isCurrentDay = isToday(day);
            const isCurrentMonthDay = isSameMonth(day, currentDate);

            return (
              <button
                key={day.toISOString()}
                onClick={() => onDateClick?.(day)}
                className={cn(
                  'calendar-day relative',
                  status === 'profit' && 'profit',
                  status === 'loss' && 'loss',
                  isSelected && 'ring-2 ring-purple-500',
                  isCurrentDay && 'ring-2 ring-blue-500',
                  !isCurrentMonthDay && 'opacity-30'
                )}
              >
                <div className="text-sm font-medium text-gray-900">
                  {format(day, 'd')}
                </div>
                {dayData && dayData.trades > 0 && (
                  <div className="mt-1">
                    <div className={cn(
                      'text-xs font-medium',
                      status === 'profit' && 'text-success-700',
                      status === 'loss' && 'text-danger-700',
                      status === 'breakeven' && 'text-gray-700'
                    )}>
                      {formatCurrency(getDisplayPnL(dayData))}
                    </div>
                    <div className="text-xs text-gray-500">
                      {dayData.trades} trade{dayData.trades !== 1 ? 's' : ''}
                    </div>
                    {showNetPnl && dayData.commission !== undefined && dayData.swap !== undefined && (
                      <div className="text-xs text-gray-400">
                        Fees: {formatCurrency((dayData.commission || 0) + (dayData.swap || 0))}
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
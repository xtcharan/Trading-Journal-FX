import { Trade } from '@/types';

// Helper function to safely get date from trade with enhanced precision
function getTradeDate(trade: any, preferExit = true): string {
  // Try different date field names that might exist in MT5 data
  const exitDate = trade.exit_date || trade.exitTime || trade.exit_time || trade.closeTime;
  const entryDate = trade.entry_date || trade.entryTime || trade.entry_time || trade.openTime;

  const dateToUse = preferExit ? (exitDate || entryDate) : (entryDate || exitDate);

  // Validate the date
  if (!dateToUse) {
    console.warn('No date found in trade:', trade);
    return new Date().toISOString();
  }

  try {
    // Handle various date formats from MT5
    let parsedDate: Date;

    if (typeof dateToUse === 'string') {
      // Handle ISO strings with or without timezone
      if (dateToUse.includes('T')) {
        parsedDate = new Date(dateToUse.replace('Z', '+00:00'));
      } else {
        // Handle date-only strings
        parsedDate = new Date(dateToUse + 'T00:00:00');
      }
    } else if (typeof dateToUse === 'number') {
      // Handle Unix timestamps
      parsedDate = new Date(dateToUse * 1000);
    } else {
      parsedDate = new Date(dateToUse);
    }

    if (isNaN(parsedDate.getTime())) {
      console.warn('Invalid date found in trade:', dateToUse, trade);
      return new Date().toISOString();
    }

    return parsedDate.toISOString();
  } catch (error) {
    console.warn('Error parsing date:', dateToUse, error);
    return new Date().toISOString();
  }
}

// Enhanced function to get the exact date for calendar grouping
function getCalendarDate(trade: any): string {
  const dateStr = getTradeDate(trade, true); // Prefer exit date
  const date = new Date(dateStr);

  // Return date in YYYY-MM-DD format for consistent grouping
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Function to get trading session date for XAUUSD (Indian timezone)
function getTradingSessionDate(trade: any): string {
  const tradeDateTime = new Date(getTradeDate(trade, true));
  const symbol = (trade.symbol || '').toUpperCase();

  // For XAUUSD, trading session runs from 3:30 AM to 2:30 AM IST next day
  if (symbol.includes('XAUUSD') || symbol.includes('XAU') || symbol.includes('GOLD')) {
    console.log(`🥇 Processing XAUUSD trade at ${tradeDateTime.toISOString()}`);

    // Convert UTC to Indian Standard Time (UTC+5:30)
    const istTime = new Date(tradeDateTime.getTime() + (5.5 * 60 * 60 * 1000));
    const hour = istTime.getUTCHours(); // Use UTC methods to avoid local timezone issues
    const minute = istTime.getUTCMinutes();

    console.log(`🇮🇳 IST time: ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`);

    // If time is before 2:30 AM IST, it belongs to previous trading session
    if (hour < 2 || (hour === 2 && minute <= 30)) {
      // Trade is before 2:30 AM, belongs to previous day's session
      const sessionDate = new Date(istTime.getTime() - (24 * 60 * 60 * 1000)); // Subtract 1 day
      const sessionDateStr = `${sessionDate.getUTCFullYear()}-${String(sessionDate.getUTCMonth() + 1).padStart(2, '0')}-${String(sessionDate.getUTCDate()).padStart(2, '0')}`;
      console.log(`📅 Trade at ${hour}:${minute.toString().padStart(2, '0')} IST belongs to previous session: ${sessionDateStr}`);
      return sessionDateStr;
    } else {
      // Trade is after 2:30 AM, belongs to current day's session
      const sessionDateStr = `${istTime.getUTCFullYear()}-${String(istTime.getUTCMonth() + 1).padStart(2, '0')}-${String(istTime.getUTCDate()).padStart(2, '0')}`;
      console.log(`📅 Trade at ${hour}:${minute.toString().padStart(2, '0')} IST belongs to current session: ${sessionDateStr}`);
      return sessionDateStr;
    }
  }

  // For other symbols, use regular calendar date
  return getCalendarDate(trade);
}

// Generate cumulative P&L chart data
export function generateCumulativePnLData(trades: Trade[]) {
  if (!trades || trades.length === 0) return [];

  const sortedTrades = [...trades]
    .filter(t => t.status !== 'open')
    .sort((a, b) => new Date(getTradeDate(a)).getTime() - new Date(getTradeDate(b)).getTime());

  let cumulative = 0;
  return sortedTrades.map(trade => {
    cumulative += trade.pnl || 0;
    return {
      date: getTradeDate(trade),
      pnl: trade.pnl || 0,
      cumulative
    };
  });
}

// Generate daily P&L data using trading sessions
export function generateDailyPnLData(trades: Trade[]) {
  if (!trades || trades.length === 0) return [];

  const dailyData = new Map<string, { pnl: number; trades: number }>();

  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      // Use trading session date for XAUUSD
      const sessionDate = getTradingSessionDate(trade);
      const existing = dailyData.get(sessionDate) || { pnl: 0, trades: 0 };
      dailyData.set(sessionDate, {
        pnl: existing.pnl + (trade.pnl || 0),
        trades: existing.trades + 1
      });
    });

  return Array.from(dailyData.entries())
    .sort(([a], [b]) => a.localeCompare(b)) // Sort by date
    .map(([date, data]) => ({
      date: new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' }),
      pnl: Math.round(data.pnl * 100) / 100,
      trades: data.trades
    }))
    .slice(-7); // Last 7 trading sessions
}

// Generate hourly performance data
export function generateHourlyPerformanceData(trades: Trade[]) {
  const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour.toString().padStart(2, '0')}:00`,
    trades: 0,
    pnl: 0,
    winRate: 0
  }));

  const hourlyStats = new Map<number, { trades: Trade[]; totalPnL: number }>();

  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      const hour = new Date(getTradeDate(trade)).getHours();
      const existing = hourlyStats.get(hour) || { trades: [], totalPnL: 0 };
      existing.trades.push(trade);
      existing.totalPnL += trade.pnl || 0;
      hourlyStats.set(hour, existing);
    });

  hourlyStats.forEach((data, hour) => {
    const winningTrades = data.trades.filter(t => (t.pnl || 0) > 0).length;
    hourlyData[hour] = {
      hour: `${hour.toString().padStart(2, '0')}:00`,
      trades: data.trades.length,
      pnl: data.totalPnL,
      winRate: data.trades.length > 0 ? (winningTrades / data.trades.length) * 100 : 0
    };
  });

  return hourlyData;
}

// Generate monthly performance data
export function generateMonthlyPerformanceData(trades: Trade[]) {
  if (!trades || trades.length === 0) return [];

  const monthlyData = new Map<string, { trades: Trade[]; totalPnL: number }>();

  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      const date = new Date(getTradeDate(trade));
      const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      const existing = monthlyData.get(monthKey) || { trades: [], totalPnL: 0 };
      existing.trades.push(trade);
      existing.totalPnL += trade.pnl || 0;
      monthlyData.set(monthKey, existing);
    });

  return Array.from(monthlyData.entries())
    .map(([monthKey, data]) => {
      const [year, month] = monthKey.split('-');
      const monthName = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' });
      const winningTrades = data.trades.filter(t => (t.pnl || 0) > 0).length;
      
      return {
        month: monthName,
        pnl: data.totalPnL,
        trades: data.trades.length,
        winRate: data.trades.length > 0 ? (winningTrades / data.trades.length) * 100 : 0
      };
    })
    .slice(-6); // Last 6 months
}

// Generate symbol breakdown data
export function generateSymbolBreakdownData(trades: Trade[]) {
  if (!trades || trades.length === 0) return [];

  const symbolData = new Map<string, { trades: Trade[]; totalPnL: number }>();

  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      const existing = symbolData.get(trade.symbol) || { trades: [], totalPnL: 0 };
      existing.trades.push(trade);
      existing.totalPnL += trade.pnl || 0;
      symbolData.set(trade.symbol, existing);
    });

  return Array.from(symbolData.entries())
    .map(([symbol, data]) => {
      const winningTrades = data.trades.filter(t => (t.pnl || 0) > 0).length;
      
      return {
        symbol,
        trades: data.trades.length,
        pnl: data.totalPnL,
        winRate: data.trades.length > 0 ? (winningTrades / data.trades.length) * 100 : 0
      };
    })
    .sort((a, b) => b.pnl - a.pnl); // Sort by P&L descending
}

// Calculate trading sessions performance
export function calculateTradingSessionsPerformance(trades: Trade[]) {
  const sessions = {
    asian: { name: 'Asian Session (22-02 GMT)', trades: 0, pnl: 0 },
    london: { name: 'London Session (08-12 GMT)', trades: 0, pnl: 0 },
    newYork: { name: 'New York Session (13-17 GMT)', trades: 0, pnl: 0 }
  };

  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      const hour = new Date(getTradeDate(trade)).getUTCHours();
      const pnl = trade.pnl || 0;

      if ((hour >= 22 && hour <= 23) || (hour >= 0 && hour <= 2)) {
        sessions.asian.trades++;
        sessions.asian.pnl += pnl;
      } else if (hour >= 8 && hour <= 12) {
        sessions.london.trades++;
        sessions.london.pnl += pnl;
      } else if (hour >= 13 && hour <= 17) {
        sessions.newYork.trades++;
        sessions.newYork.pnl += pnl;
      }
    });

  return sessions;
}

// Calculate current trading streaks
export function calculateTradingStreaks(trades: Trade[]) {
  if (!trades || trades.length === 0) {
    return {
      currentWinStreak: 0,
      currentLossStreak: 0,
      longestWinStreak: 0,
      longestLossStreak: 0,
      profitableDaysThisMonth: 0,
      totalDaysThisMonth: 0
    };
  }

  const sortedTrades = [...trades]
    .filter(t => t.status !== 'open')
    .sort((a, b) => new Date(getTradeDate(b)).getTime() - new Date(getTradeDate(a)).getTime());

  let currentWinStreak = 0;
  let currentLossStreak = 0;
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let tempWinStreak = 0;
  let tempLossStreak = 0;

  // Calculate streaks
  for (let i = 0; i < sortedTrades.length; i++) {
    const trade = sortedTrades[i];
    const isWin = (trade.pnl || 0) > 0;

    if (isWin) {
      tempWinStreak++;
      tempLossStreak = 0;
      if (i === 0) currentWinStreak = tempWinStreak;
    } else {
      tempLossStreak++;
      tempWinStreak = 0;
      if (i === 0) currentLossStreak = tempLossStreak;
    }

    longestWinStreak = Math.max(longestWinStreak, tempWinStreak);
    longestLossStreak = Math.max(longestLossStreak, tempLossStreak);
  }

  // Calculate profitable days this month
  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  
  const dailyPnL = new Map<string, number>();
  
  trades
    .filter(t => t.status !== 'open')
    .forEach(trade => {
      const tradeDate = new Date(getTradeDate(trade));
      if (tradeDate.getMonth() === thisMonth && tradeDate.getFullYear() === thisYear) {
        const dateKey = tradeDate.toISOString().split('T')[0];
        const existing = dailyPnL.get(dateKey) || 0;
        dailyPnL.set(dateKey, existing + (trade.pnl || 0));
      }
    });

  const profitableDaysThisMonth = Array.from(dailyPnL.values()).filter(pnl => pnl > 0).length;
  const totalDaysThisMonth = dailyPnL.size;

  return {
    currentWinStreak,
    currentLossStreak,
    longestWinStreak,
    longestLossStreak,
    profitableDaysThisMonth,
    totalDaysThisMonth
  };
}

// Generate calendar data for the calendar component with enhanced accuracy
export function generateCalendarData(trades: Trade[], year?: number, month?: number) {
  const dailyData = new Map<string, {
    pnl: number;
    trades: number;
    commission: number;
    swap: number;
    tradeDetails: Array<{id: string, symbol: string, pnl: number, volume: number}>
  }>();

  // If no year/month specified, use current date
  const targetDate = year !== undefined && month !== undefined
    ? new Date(year, month, 1)
    : new Date();
  const targetYear = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth();

  console.log(`📅 Generating calendar data for ${targetYear}-${targetMonth + 1} from ${trades.length} trades`);

  const validTrades = trades.filter(t => t.status !== 'open');
  console.log(`📅 Processing ${validTrades.length} closed trades`);

  // Group trades by trading session date for precise counting
  validTrades.forEach(trade => {
    // Get the trading session date (handles XAUUSD 23-hour sessions)
    const sessionDateKey = getTradingSessionDate(trade);

    // Parse the session date to check if it belongs to target month/year
    const sessionDate = new Date(sessionDateKey + 'T00:00:00');

    // Validate session date
    if (isNaN(sessionDate.getTime())) {
      console.warn('❌ Invalid session date found:', trade);
      return;
    }

    // Check if trade belongs to target month/year
    if (sessionDate.getFullYear() === targetYear && sessionDate.getMonth() === targetMonth) {
      const existing = dailyData.get(sessionDateKey) || {
        pnl: 0,
        trades: 0,
        commission: 0,
        swap: 0,
        tradeDetails: []
      };

      const tradePnl = trade.pnl || 0;
      const tradeCommission = trade.commission || 0;
      const tradeSwap = trade.swap || 0;
      const tradeVolume = trade.lot_size || 0;
      const symbol = trade.symbol || 'UNKNOWN';

      dailyData.set(sessionDateKey, {
        pnl: existing.pnl + tradePnl,
        trades: existing.trades + 1,
        commission: existing.commission + tradeCommission,
        swap: existing.swap + tradeSwap,
        tradeDetails: [...existing.tradeDetails, {
          id: trade.id,
          symbol: symbol,
          pnl: tradePnl,
          volume: tradeVolume
        }]
      });

      console.log(`📅 Added trade ${trade.id} to session ${sessionDateKey}: ${symbol} Vol:${tradeVolume} P&L=${tradePnl}`);
    }
  });

  const result = Array.from(dailyData.entries()).map(([dateKey, data]) => ({
    date: new Date(dateKey + 'T00:00:00'), // Ensure consistent date parsing
    pnl: Math.round(data.pnl * 100) / 100, // Round to 2 decimal places
    trades: data.trades,
    commission: Math.round(data.commission * 100) / 100,
    swap: Math.round(data.swap * 100) / 100,
    netPnl: Math.round((data.pnl + data.commission + data.swap) * 100) / 100, // Total including fees
    isCurrentMonth: true,
    // Add detailed trade info for debugging
    tradeDetails: data.tradeDetails
  }));

  console.log(`📅 Generated calendar data: ${result.length} days with trades`);
  console.log(`📊 Total trades: ${result.reduce((sum, d) => sum + d.trades, 0)}`);
  console.log(`💰 Total P&L: ${result.reduce((sum, d) => sum + d.pnl, 0).toFixed(2)}`);

  // Log sample of daily data for verification
  if (result.length > 0) {
    console.log(`📋 Sample daily data:`);
    result.slice(0, 3).forEach(day => {
      console.log(`  ${day.date.toISOString().split('T')[0]}: ${day.trades} trades, P&L: $${day.pnl}, Net: $${day.netPnl}`);
      day.tradeDetails.forEach(detail => {
        console.log(`    - ${detail.symbol} Vol:${detail.volume} P&L:$${detail.pnl}`);
      });
    });
  }

  return result;
}

// Generate calendar data for multiple months (useful for navigation)
export function generateCalendarDataRange(trades: Trade[], startYear: number, startMonth: number, monthCount: number = 3) {
  const results = [];

  for (let i = 0; i < monthCount; i++) {
    const date = new Date(startYear, startMonth + i, 1);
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

  return results;
}

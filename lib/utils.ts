import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Trade } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPercentage(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}

// Helper function to safely parse dates from trade objects
export function getTradeDate(trade: any, preferExit = true): string {
  // Try different date field names that might exist
  const exitDate = trade.exit_date || trade.exitTime || trade.exit_time;
  const entryDate = trade.entry_date || trade.entryTime || trade.entry_time;

  const dateToUse = preferExit ? (exitDate || entryDate) : (entryDate || exitDate);

  // Validate the date
  if (!dateToUse) {
    return new Date().toISOString();
  }

  const parsedDate = new Date(dateToUse);
  if (isNaN(parsedDate.getTime())) {
    console.warn('Invalid date found in trade:', dateToUse, trade);
    return new Date().toISOString();
  }

  return parsedDate.toISOString();
}

export function formatDate(date: string | Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(date));
  } catch (error) {
    console.warn('Invalid date for formatting:', date);
    return 'Invalid Date';
  }
}

export function formatDateTime(date: string | Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  } catch (error) {
    console.warn('Invalid date for formatting:', date);
    return 'Invalid Date';
  }
}

export function calculatePnL(
  entryPrice: number,
  exitPrice: number,
  lotSize: number,
  tradeType: 'buy' | 'sell',
  symbol: string = 'XAUUSD'
): number {
  const pipValue = symbol === 'XAUUSD' ? 0.01 : 0.0001;
  const contractSize = symbol === 'XAUUSD' ? 100 : 100000;
  
  let pips: number;
  if (tradeType === 'buy') {
    pips = (exitPrice - entryPrice) / pipValue;
  } else {
    pips = (entryPrice - exitPrice) / pipValue;
  }
  
  return pips * pipValue * contractSize * lotSize;
}

export function calculateLotSize(
  accountBalance: number,
  riskPercentage: number,
  stopLossPips: number,
  symbol: string = 'XAUUSD'
): number {
  const riskAmount = (accountBalance * riskPercentage) / 100;
  const pipValue = symbol === 'XAUUSD' ? 1 : 10; // For standard lot
  
  return riskAmount / (stopLossPips * pipValue);
}

export function getTradeStatusColor(status: string): string {
  switch (status) {
    case 'win':
      return 'text-success-600 bg-success-100';
    case 'loss':
      return 'text-danger-600 bg-danger-100';
    case 'breakeven':
      return 'text-gray-600 bg-gray-100';
    case 'open':
      return 'text-blue-600 bg-blue-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}

export function generateCalendarDays(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - firstDay.getDay());
  
  const days: Date[] = [];
  const currentDate = new Date(startDate);
  
  while (currentDate <= lastDay || days.length < 42) {
    days.push(new Date(currentDate));
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return days;
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Real-time trade statistics calculation
export function calculateTradeStats(trades: Trade[]) {
  if (!trades || trades.length === 0) {
    return {
      totalPnL: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      profitFactor: 0,
      averageWin: 0,
      averageLoss: 0,
      largestWin: 0,
      largestLoss: 0,
      maxDrawdown: 0,
      sharpeRatio: 0,
      calmarRatio: 0,
      recoveryFactor: 0,
    };
  }

  const closedTrades = trades.filter(t => t.status !== 'open');
  const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
  const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0);

  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const totalWinPnL = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const totalLossPnL = Math.abs(losingTrades.reduce((sum, t) => sum + (t.pnl || 0), 0));

  const winRate = closedTrades.length > 0 ? (winningTrades.length / closedTrades.length) * 100 : 0;
  const profitFactor = totalLossPnL > 0 ? totalWinPnL / totalLossPnL : totalWinPnL > 0 ? 999 : 0;

  const averageWin = winningTrades.length > 0 ? totalWinPnL / winningTrades.length : 0;
  const averageLoss = losingTrades.length > 0 ? totalLossPnL / losingTrades.length : 0;

  const largestWin = winningTrades.length > 0 ? Math.max(...winningTrades.map(t => t.pnl || 0)) : 0;
  const largestLoss = losingTrades.length > 0 ? Math.min(...losingTrades.map(t => t.pnl || 0)) : 0;

  // Calculate drawdown
  const maxDrawdown = calculateMaxDrawdown(closedTrades);

  // Calculate risk metrics
  const sharpeRatio = calculateSharpeRatio(closedTrades);
  const calmarRatio = maxDrawdown !== 0 ? (totalPnL / Math.abs(maxDrawdown)) : 0;
  const recoveryFactor = maxDrawdown !== 0 ? (totalPnL / Math.abs(maxDrawdown)) : 0;

  return {
    totalPnL,
    totalTrades: closedTrades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    winRate,
    profitFactor,
    averageWin,
    averageLoss: -averageLoss,
    largestWin,
    largestLoss,
    maxDrawdown,
    sharpeRatio,
    calmarRatio,
    recoveryFactor,
  };
}

// Calculate maximum drawdown
export function calculateMaxDrawdown(trades: Trade[]): number {
  if (trades.length === 0) return 0;

  const sortedTrades = [...trades].sort((a, b) =>
    new Date(a.exit_date || a.entry_date).getTime() - new Date(b.exit_date || b.entry_date).getTime()
  );

  let peak = 0;
  let maxDrawdown = 0;
  let runningPnL = 0;

  for (const trade of sortedTrades) {
    runningPnL += trade.pnl || 0;
    if (runningPnL > peak) {
      peak = runningPnL;
    }
    const drawdown = peak - runningPnL;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return -maxDrawdown;
}

// Calculate Sharpe ratio (simplified)
export function calculateSharpeRatio(trades: Trade[]): number {
  if (trades.length < 2) return 0;

  const returns = trades.map(t => t.pnl || 0);
  const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / (returns.length - 1);
  const stdDev = Math.sqrt(variance);

  return stdDev > 0 ? avgReturn / stdDev : 0;
}
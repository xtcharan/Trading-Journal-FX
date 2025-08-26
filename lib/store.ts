import { create } from 'zustand';
import { Trade, DashboardStats, CalendarDay, MT5ConnectionStatus } from '@/types';

interface AppState {
  // UI State
  sidebarCollapsed: boolean;
  currentPage: string;
  
  // Data State
  trades: Trade[];
  dashboardStats: DashboardStats | null;
  calendarData: CalendarDay[];
  selectedDate: Date;
  
  // Loading States
  isLoading: boolean;
  isLoadingTrades: boolean;

  // MT5 Integration
  mt5Status: MT5ConnectionStatus;
  
  // Actions
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCurrentPage: (page: string) => void;
  setTrades: (trades: Trade[]) => void;
  addTrade: (trade: Trade) => void;
  updateTrade: (id: string, updates: Partial<Trade>) => void;
  deleteTrade: (id: string) => void;
  setDashboardStats: (stats: DashboardStats) => void;
  setCalendarData: (data: CalendarDay[]) => void;
  setSelectedDate: (date: Date) => void;
  setIsLoading: (loading: boolean) => void;
  setIsLoadingTrades: (loading: boolean) => void;
  setMT5Status: (status: MT5ConnectionStatus) => void;
  syncTradesFromMT5: (mt5Trades: Trade[]) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial State
  sidebarCollapsed: false,
  currentPage: 'dashboard',
  trades: [],
  dashboardStats: null,
  calendarData: [],
  selectedDate: new Date(),
  isLoading: false,
  isLoadingTrades: false,
  mt5Status: {
    connected: false,
    lastSync: null,
    error: null,
    account: null,
  },
  
  // Actions
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setCurrentPage: (page) => set({ currentPage: page }),
  
  setTrades: (trades) => set({ trades }),
  addTrade: (trade) => set((state) => ({ trades: [...state.trades, trade] })),
  updateTrade: (id, updates) => set((state) => ({
    trades: state.trades.map((trade) => 
      trade.id === id ? { ...trade, ...updates } : trade
    )
  })),
  deleteTrade: (id) => set((state) => ({
    trades: state.trades.filter((trade) => trade.id !== id)
  })),
  
  setDashboardStats: (stats) => set({ dashboardStats: stats }),
  setCalendarData: (data) => set({ calendarData: data }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setIsLoadingTrades: (loading) => set({ isLoadingTrades: loading }),
  setMT5Status: (status) => set({ mt5Status: status }),
  syncTradesFromMT5: (mt5Trades) => set((state) => {
    // Merge MT5 trades with existing trades, avoiding duplicates
    const existingTradeIds = new Set(state.trades.map(t => t.id));
    const newTrades = mt5Trades.filter(trade => !existingTradeIds.has(trade.id));
    return { trades: [...state.trades, ...newTrades] };
  }),
}));
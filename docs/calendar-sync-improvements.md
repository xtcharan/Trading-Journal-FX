# Calendar Synchronization Improvements

## Overview
The dashboard calendar has been updated to provide accurate, real-time synchronization with trade history data from the MT5 connector. This ensures that the calendar always displays the most current trading information.

## Key Improvements

### 1. Enhanced Calendar Data Generation
- **File**: `lib/trade-analytics.ts`
- **Function**: `generateCalendarData()`
- **Improvements**:
  - Better date handling to avoid timezone issues
  - Support for commission and swap fees
  - Net P&L calculation including all fees
  - More robust date validation
  - Flexible month/year parameters

### 2. New Calendar Sync Hook
- **File**: `lib/hooks/use-calendar-sync.ts`
- **Features**:
  - Automatic data refresh when trades change
  - Month navigation with data updates
  - Real-time statistics calculation
  - Loading states and error handling
  - Configurable auto-refresh intervals
  - Multi-month data support

### 3. Enhanced Calendar Component
- **File**: `components/ui/Calendar.tsx`
- **New Features**:
  - Net P&L display option (includes fees)
  - Month change callbacks for data refresh
  - Auto-refresh capability
  - Better date comparison logic
  - Fee breakdown display

### 4. Dashboard Integration
- **File**: `app/(dashboard)/dashboard/page.tsx`
- **Changes**:
  - Uses new `useCalendarSync` hook
  - Automatic data refresh when MT5 is connected
  - Better month navigation handling
  - Real-time calendar updates

## Usage Examples

### Basic Calendar with Auto-Sync
```tsx
import { useCalendarSync } from '@/lib/hooks/use-calendar-sync';

const {
  calendarData,
  navigateToMonth,
  refreshCurrentMonth
} = useCalendarSync({
  autoRefresh: true,
  refreshInterval: 30000 // 30 seconds
});
```

### Calendar with Net P&L Display
```tsx
<Calendar
  data={calendarData}
  showNetPnl={true}
  autoRefresh={isConnected}
  onMonthChange={(year, month) => {
    // Handle month changes
    navigateToMonth(year, month);
  }}
/>
```

### Manual Data Refresh
```tsx
const handleRefresh = () => {
  refreshCurrentMonth();
};
```

## Data Flow

1. **Trade Data Source**: MT5 connector provides trade history
2. **Store Update**: `useAppStore` manages trade data state
3. **Calendar Sync**: `useCalendarSync` hook processes trades into calendar format
4. **Calendar Display**: Enhanced Calendar component shows synchronized data
5. **Auto-Refresh**: Automatic updates when MT5 connection is active

## Features

### Automatic Synchronization
- Calendar data updates automatically when new trades are received
- Real-time refresh when MT5 connector is connected
- Configurable refresh intervals

### Accurate Date Handling
- Robust timezone handling to prevent date mismatches
- Proper date validation and error handling
- Consistent date formatting across components

### Enhanced Data Display
- Shows gross P&L and net P&L (including fees)
- Displays commission and swap fees separately
- Color-coded profit/loss indicators
- Trade count per day

### Month Navigation
- Smooth navigation between months
- Automatic data refresh for new months
- Maintains data accuracy across navigation

### Performance Optimizations
- Efficient data caching
- Minimal re-renders with proper memoization
- Optimized date calculations

## Testing

### Calendar Sync Test Component
- **File**: `components/ui/CalendarSyncTest.tsx`
- **Purpose**: Debug and verify calendar synchronization
- **Features**:
  - Manual refresh testing
  - Month navigation testing
  - Statistics display
  - Raw data inspection

### Usage
```tsx
import CalendarSyncTest from '@/components/ui/CalendarSyncTest';

// Add to any page for testing
<CalendarSyncTest />
```

## Configuration Options

### useCalendarSync Hook Options
```tsx
interface UseCalendarSyncOptions {
  initialYear?: number;        // Starting year
  initialMonth?: number;       // Starting month (0-11)
  autoRefresh?: boolean;       // Enable auto-refresh
  refreshInterval?: number;    // Refresh interval in ms
  onDataUpdate?: (data) => void; // Data update callback
}
```

### Calendar Component Props
```tsx
interface CalendarProps {
  data?: CalendarDay[];
  onDateClick?: (date: Date) => void;
  selectedDate?: Date;
  initialDate?: Date;
  onMonthChange?: (year: number, month: number) => void;
  showNetPnl?: boolean;        // Show net P&L including fees
  autoRefresh?: boolean;       // Enable component-level auto-refresh
}
```

## Benefits

1. **Real-Time Updates**: Calendar always shows current trade data
2. **Accurate Calculations**: Proper handling of fees and commissions
3. **Better UX**: Smooth navigation and loading states
4. **Reliable Data**: Robust error handling and validation
5. **Performance**: Optimized for large datasets
6. **Flexibility**: Configurable refresh and display options

## Migration Notes

### From Old Implementation
- Replace manual `generateCalendarData` calls with `useCalendarSync` hook
- Update Calendar component props to include new options
- Remove manual refresh logic (now handled by hook)

### Backward Compatibility
- All existing Calendar component usage continues to work
- New features are opt-in via props
- Existing data structures remain unchanged

## Future Enhancements

1. **Caching**: Implement data caching for better performance
2. **Offline Support**: Handle offline scenarios gracefully
3. **Advanced Filtering**: Filter calendar data by symbol, strategy, etc.
4. **Export Features**: Export calendar data to various formats
5. **Notifications**: Alert users when significant trading events occur

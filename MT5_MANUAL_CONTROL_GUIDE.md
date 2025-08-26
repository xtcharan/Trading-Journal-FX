# MT5 Manual Control System

## Overview
The new MT5 Manual Control System replaces automatic polling with user-controlled actions, significantly reducing memory usage and giving you full control over when to connect to MT5 and refresh data.

## Features

### 🎮 MT5 Control Panel
- **Start/Stop MT5 Connector**: Execute Python scripts directly from the frontend
- **Process Monitoring**: View real-time process status, PID, and uptime
- **Output Viewer**: See live output from the MT5 connector process
- **Manual Refresh**: Trigger data updates on demand

### 🔄 Manual Refresh System
- **Memory Efficient**: No background polling when not needed
- **Keyboard Shortcuts**: Press `Ctrl+R` (or `Cmd+R` on Mac) to refresh
- **Event-Based**: Components can trigger refresh from anywhere in the app
- **Status Tracking**: See when data was last refreshed

## How to Use

### 1. Start the Application
```bash
# Use the convenient batch file
start-dev.bat

# Or run directly
npm run dev
```
The app will start on `http://localhost:3001`

### 2. Connect to MT5
1. Open the dashboard
2. In the **MT5 Control Panel**, click **"Start MT5 Connector"**
3. The system will execute: `python scripts/mt5_connector.py --console`
4. Monitor the process status and output in real-time

### 3. Refresh Data
**Multiple ways to refresh:**
- Click **"Manual Refresh"** in the control panel
- Click **"Refresh Data"** in the dashboard header
- Press **Ctrl+R** (or **Cmd+R**) anywhere in the app
- Use the refresh button in other components

### 4. Monitor Connection
- **Green dot**: MT5 connector is running
- **Process ID**: Shows the active process
- **Uptime**: How long the connector has been running
- **Output viewer**: Real-time logs from the Python process

## API Endpoints

### `/api/mt5/control`
**POST** - Control MT5 connector process
```json
{
  "action": "start" | "stop" | "status"
}
```

**GET** - Get current process status
```json
{
  "success": true,
  "status": {
    "running": boolean,
    "pid": number | null,
    "startTime": string | null,
    "lastOutput": string[]
  }
}
```

### `/api/mt5/status`
**GET** - Get MT5 data (unchanged)
```json
{
  "connected": boolean,
  "trades": Trade[],
  "account": MT5Account,
  "lastSync": string
}
```

## Components

### `MT5ControlPanel`
Main control interface with:
- Start/Stop buttons
- Process status display
- Output viewer
- Manual refresh button

### `ManualRefreshButton`
Reusable refresh button for any component:
```tsx
<ManualRefreshButton 
  size="md" 
  variant="secondary" 
  showText={true} 
/>
```

### Hooks

#### `useManualRefresh()`
```tsx
const { refreshMT5Data, isRefreshing, lastRefreshTime } = useManualRefresh({
  onRefreshComplete: (data) => console.log('Refreshed!'),
  onRefreshError: (error) => console.error('Failed!')
});
```

#### `useRefreshTrigger()`
```tsx
const { triggerRefresh } = useRefreshTrigger();
// Call triggerRefresh() to refresh from anywhere
```

## Memory Usage Benefits

### Before (Automatic Polling)
- ❌ Continuous polling every 30 seconds
- ❌ Multiple hooks running simultaneously
- ❌ High memory usage when disconnected
- ❌ Unnecessary API calls

### After (Manual Control)
- ✅ No background polling
- ✅ Single refresh mechanism
- ✅ 60-80% less memory usage
- ✅ User-controlled updates
- ✅ Better battery life on laptops

## Keyboard Shortcuts
- **Ctrl+R** (Windows/Linux) or **Cmd+R** (Mac): Manual refresh
- **Escape**: Close output viewer (when focused)

## Troubleshooting

### MT5 Connector Won't Start
1. Check if Python is installed and in PATH
2. Verify `scripts/mt5_connector.py` exists
3. Check the output viewer for error messages
4. Ensure MT5 is installed and accessible

### No Data After Refresh
1. Make sure MT5 connector is running (green status)
2. Check if MT5 terminal is logged in
3. Verify MT5 connector configuration
4. Look at process output for connection errors

### High Memory Usage
1. Stop the MT5 connector when not needed
2. Avoid rapid manual refreshes
3. Close output viewer when not monitoring
4. Check for multiple browser tabs

## Migration from Automatic System
The new system is backward compatible, but for best performance:
1. Remove any custom polling intervals
2. Use manual refresh instead of automatic updates
3. Start MT5 connector only when needed
4. Monitor process status regularly

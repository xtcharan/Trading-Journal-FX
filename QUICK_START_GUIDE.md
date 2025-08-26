# 🚀 Quick Start Guide - MT5 Manual Control System

## Step-by-Step Setup

### 1. Start the Application
```bash
# Option 1: Use the batch file (recommended)
start-dev.bat

# Option 2: Use npm directly
npm run dev
```

The application will start on **http://localhost:3001**

### 2. Open the Dashboard
1. Open your browser and go to `http://localhost:3001`
2. You'll see the **MT5 Control Panel** at the top of the dashboard

### 3. Connect to MT5

#### Prerequisites:
- ✅ MT5 terminal is installed and running
- ✅ You are logged into your MT5 account
- ✅ Python is installed on your system

#### Steps:
1. In the **MT5 Control Panel**, click **"Start MT5 Connector"**
2. The system will execute: `python scripts/mt5_connector.py --console`
3. Watch the **Process Output** section for connection status
4. You should see:
   ```
   [*] MT5 Trade Connector Starting...
   [i] This script connects directly to your MT5 terminal
   [!] No Expert Advisor required!
   [OK] Connected to MT5 successfully!
   [+] Account: 12345678 on Demo-Server
   [$] Balance: $10,000.00
   [^] Equity: $10,250.50
   ```

### 4. Refresh Data
Once connected, you can refresh your trading data:

**Multiple ways to refresh:**
- Click **"Manual Refresh"** in the control panel
- Click **"Refresh Data"** in the dashboard header  
- Press **Ctrl+R** (or **Cmd+R** on Mac)

### 5. Monitor Your Trades
- View real-time account information
- See open positions
- Track trade history
- Monitor P&L and performance metrics

## Troubleshooting

### ❌ "Process exited with code 1"
**Cause:** Usually a Python or MT5 connection issue

**Solutions:**
1. Make sure MT5 is running and logged in
2. Check if Python is installed: `python --version`
3. Install required packages: `pip install MetaTrader5 requests`
4. Try running manually: `python scripts/mt5_connector.py --console`

### ❌ "Failed to connect to MT5"
**Cause:** MT5 terminal not accessible

**Solutions:**
1. Ensure MT5 terminal is open and logged in
2. Close other applications that might be using MT5
3. Restart MT5 terminal
4. Check MT5 settings: Tools → Options → Expert Advisors → Allow automated trading

### ❌ "Connection error - check if web application is running"
**Cause:** Frontend not running on port 3001

**Solutions:**
1. Make sure the Next.js app is running on port 3001
2. Check the URL in browser: `http://localhost:3001`
3. Restart the development server: `npm run dev`

### ❌ High memory usage
**Solutions:**
1. Stop the MT5 connector when not needed (click "Stop Connector")
2. Use manual refresh instead of keeping it running continuously
3. Close the output viewer when not monitoring

## Features Overview

### 🎮 Control Panel
- **Start/Stop**: Control the Python MT5 connector process
- **Status Monitoring**: Real-time process information
- **Output Viewer**: Live logs from the connector
- **Manual Refresh**: Update data on demand

### 🔄 Manual Refresh System
- **Memory Efficient**: No background polling
- **User Controlled**: Refresh only when needed
- **Multiple Triggers**: Button, keyboard shortcut, or API
- **Status Tracking**: See when data was last updated

### 📊 Dashboard Features
- **Account Overview**: Balance, equity, margin information
- **Trade History**: Complete trading history from MT5
- **Open Positions**: Current open trades
- **Performance Metrics**: P&L, win rate, profit factor
- **Charts**: Cumulative P&L, daily performance, calendar view

## Best Practices

### 💡 Memory Optimization
1. **Start connector only when needed** - Don't leave it running 24/7
2. **Use manual refresh** - Refresh data when you need to see updates
3. **Stop when done** - Click "Stop Connector" when finished trading
4. **Monitor process status** - Keep an eye on the green/red status indicator

### 🔒 Security
1. **Keep MT5 logged in** - The connector uses your existing MT5 session
2. **No credentials stored** - The system connects to your already-logged-in MT5
3. **Local connection only** - All communication is on localhost
4. **Process monitoring** - You can see exactly what the connector is doing

### ⚡ Performance
1. **Port 3001** - Configured specifically for MT5 integration
2. **Reduced polling** - No automatic background updates
3. **Efficient data transfer** - Only syncs when requested
4. **Clean shutdown** - Always stop the connector properly

## Next Steps

1. **Explore the dashboard** - Check out all the trading metrics and charts
2. **Test manual refresh** - Try the different refresh methods
3. **Monitor your trades** - See how your MT5 data appears in the web interface
4. **Customize settings** - Adjust refresh intervals and display preferences

## Support

If you encounter issues:
1. Check the **Process Output** in the control panel
2. Look at the browser console for any errors
3. Verify MT5 is running and accessible
4. Try restarting both MT5 and the web application

---

**Remember:** This system gives you full control over when to connect to MT5 and when to refresh data, resulting in much better performance and lower memory usage compared to automatic polling systems.

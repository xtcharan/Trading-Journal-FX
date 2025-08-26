# MT5 Trade Journal Connector Setup Guide

This guide will help you connect your MetaTrader 5 platform to your Trade Journal web application for automatic trade synchronization.

## Prerequisites

- MetaTrader 5 platform installed and running
- Active trading account in MT5
- Trade Journal web application running locally

## Installation Steps

### Step 1: Download the Expert Advisor

1. Download the `TradeJournalConnector.mq5` file from this directory
2. Save it to your MT5 data folder: `MQL5/Experts/`

To find your MT5 data folder:
- Open MT5
- Go to File → Open Data Folder
- Navigate to `MQL5/Experts/`
- Copy the `TradeJournalConnector.mq5` file here

### Step 2: Compile the Expert Advisor

1. In MT5, open the MetaEditor (F4 or Tools → MetaQuotes Language Editor)
2. Open the `TradeJournalConnector.mq5` file
3. Click Compile (F7) or press the Compile button
4. Ensure there are no compilation errors

### Step 3: Configure the Expert Advisor

1. In MT5, go to View → Navigator
2. Expand the "Expert Advisors" section
3. Find "TradeJournalConnector"
4. Drag it onto any chart
5. In the settings dialog, configure:
   - **ServerHost**: `localhost` (default)
   - **ServerPort**: `8080` (default)
   - **AutoSync**: `true` (recommended)
   - **SyncInterval**: `300` (5 minutes, adjust as needed)

### Step 4: Enable Expert Advisors

1. Make sure "Expert Advisors" are enabled in MT5
2. Click the "Expert Advisors" button in the toolbar (should be green)
3. Go to Tools → Options → Expert Advisors
4. Check "Allow automated trading"
5. Check "Allow WebRequest for listed URL" and add your local server URL

### Step 5: Connect in the Web Application

1. Open your Trade Journal web application
2. Look for the MT5 status indicator in the header
3. Click the settings icon to open the connection dialog
4. Enter your MT5 credentials:
   - **Login**: Your MT5 account number
   - **Password**: Your MT5 password
   - **Server**: Your broker's server name
5. Click "Connect to MT5"

## How It Works

### Automatic Synchronization

Once connected, the system will:

1. **Real-time sync**: New trades are synced immediately when executed
2. **Periodic sync**: All trades are synced every 5 minutes (configurable)
3. **Account monitoring**: Account balance and equity are updated regularly
4. **Position tracking**: Open positions are monitored and displayed

### Data Synchronized

The connector syncs the following data:

- **Account Information**: Balance, equity, margin, free margin
- **Trade History**: Completed trades with entry/exit prices, P&L, commissions
- **Open Positions**: Current open trades with unrealized P&L
- **Trade Details**: Symbols, lot sizes, timestamps, comments

## Security Considerations

### Local Connection Only

- The connector is designed for local use only
- Data is transmitted between MT5 and your local web application
- No data is sent to external servers

### Credentials

- Your MT5 credentials are stored locally in your browser
- Use strong passwords for your MT5 account
- Consider using a demo account for testing

## Troubleshooting

### Connection Issues

1. **MT5 not connecting**:
   - Ensure MT5 is running and logged in
   - Check that Expert Advisors are enabled
   - Verify the EA is running on a chart (should show a smiley face)

2. **Web application not receiving data**:
   - Check the MT5 Experts tab for error messages
   - Ensure WebRequest is enabled for your local URL
   - Verify the server host and port settings

3. **No trades appearing**:
   - Check that you have trade history in the selected time period
   - Verify the sync interval settings
   - Look for error messages in the MT5 Experts tab

### Common Error Messages

- **"WebRequest not allowed"**: Enable WebRequest in MT5 settings
- **"Connection failed"**: Check server host and port settings
- **"Invalid account"**: Verify your MT5 login credentials

## Advanced Configuration

### Custom Sync Intervals

You can adjust the sync frequency by changing the `SyncInterval` parameter:
- `60` = 1 minute (frequent updates, higher resource usage)
- `300` = 5 minutes (recommended balance)
- `900` = 15 minutes (less frequent, lower resource usage)

### Multiple Accounts

To sync multiple MT5 accounts:
1. Install the EA on each account
2. Use different port numbers for each connection
3. Configure each connection separately in the web application

## Support

If you encounter issues:

1. Check the MT5 Experts tab for error messages
2. Verify all settings are correct
3. Ensure your MT5 platform is up to date
4. Try restarting both MT5 and the web application

## Limitations

- Currently supports MetaTrader 5 only (MT4 support planned)
- Local connection only (cloud sync planned for future versions)
- Requires Expert Advisors to be enabled
- Some brokers may restrict Expert Advisor functionality

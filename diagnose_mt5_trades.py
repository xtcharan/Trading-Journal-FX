#!/usr/bin/env python3
"""
Diagnostic script to analyze MT5 trade data and compare with calendar display.
This helps identify discrepancies between MT5 data and dashboard display.
"""

import requests
import json
from datetime import datetime, timedelta
from collections import defaultdict
import sys

class MT5TradeDiagnostic:
    def __init__(self, base_url="http://localhost:3001"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
    
    def get_mt5_data(self):
        """Get current MT5 data from the API"""
        try:
            response = requests.get(f"{self.api_base}/mt5/status")
            if response.status_code == 200:
                return response.json()
            else:
                print(f"❌ Failed to get MT5 data: {response.status_code}")
                return None
        except Exception as e:
            print(f"❌ Error fetching MT5 data: {e}")
            return None
    
    def analyze_trade_dates(self, trades):
        """Analyze how trades are distributed by date"""
        print("\n📅 TRADE DATE ANALYSIS")
        print("=" * 50)
        
        daily_counts = defaultdict(lambda: {
            'trades': 0, 
            'total_pnl': 0, 
            'total_commission': 0, 
            'total_swap': 0,
            'trade_details': []
        })
        
        for trade in trades:
            # Get trade date (prefer exit_date for closed trades)
            exit_date = trade.get('exit_date') or trade.get('exitTime')
            entry_date = trade.get('entry_date') or trade.get('entryTime')
            trade_date_str = exit_date or entry_date
            
            if not trade_date_str:
                print(f"⚠️ Trade {trade.get('id', 'unknown')} has no date information")
                continue
            
            try:
                # Parse the date
                trade_date = datetime.fromisoformat(trade_date_str.replace('Z', '+00:00'))
                date_key = trade_date.strftime('%Y-%m-%d')
                
                # Extract trade data
                pnl = trade.get('pnl', 0)
                commission = trade.get('commission', 0)
                swap = trade.get('swap', 0)
                symbol = trade.get('symbol', 'UNKNOWN')
                volume = trade.get('lot_size', 0)
                status = trade.get('status', 'unknown')
                
                # Add to daily totals
                daily_counts[date_key]['trades'] += 1
                daily_counts[date_key]['total_pnl'] += pnl
                daily_counts[date_key]['total_commission'] += commission
                daily_counts[date_key]['total_swap'] += swap
                daily_counts[date_key]['trade_details'].append({
                    'id': trade.get('id', 'unknown'),
                    'symbol': symbol,
                    'volume': volume,
                    'pnl': pnl,
                    'commission': commission,
                    'swap': swap,
                    'status': status,
                    'time': trade_date.strftime('%H:%M:%S')
                })
                
            except Exception as e:
                print(f"⚠️ Error parsing date '{trade_date_str}': {e}")
        
        # Display results
        print(f"📊 Found trades on {len(daily_counts)} different days")
        
        for date in sorted(daily_counts.keys()):
            data = daily_counts[date]
            net_pnl = data['total_pnl'] + data['total_commission'] + data['total_swap']
            
            print(f"\n📅 {date}:")
            print(f"   Trades: {data['trades']}")
            print(f"   Gross P&L: ${data['total_pnl']:.2f}")
            print(f"   Commission: ${data['total_commission']:.2f}")
            print(f"   Swap: ${data['total_swap']:.2f}")
            print(f"   Net P&L: ${net_pnl:.2f}")
            
            # Show individual trades for this day
            print(f"   Trade Details:")
            for trade in data['trade_details']:
                print(f"     {trade['time']} {trade['symbol']} Vol:{trade['volume']} "
                      f"P&L:${trade['pnl']:.2f} Status:{trade['status']}")
        
        return daily_counts
    
    def compare_with_calendar_logic(self, trades):
        """Compare MT5 data with how the calendar should process it"""
        print("\n🔍 CALENDAR LOGIC COMPARISON")
        print("=" * 50)
        
        # Simulate the calendar data generation logic
        current_month = datetime.now().month
        current_year = datetime.now().year
        
        print(f"📅 Analyzing for current month: {current_year}-{current_month:02d}")
        
        monthly_data = defaultdict(lambda: {
            'trades': 0,
            'pnl': 0,
            'commission': 0,
            'swap': 0,
            'trade_ids': []
        })
        
        valid_trades = [t for t in trades if t.get('status') != 'open']
        print(f"📊 Processing {len(valid_trades)} closed trades (excluding open positions)")
        
        for trade in valid_trades:
            # Use the same logic as the calendar
            exit_date = trade.get('exit_date') or trade.get('exitTime')
            entry_date = trade.get('entry_date') or trade.get('entryTime')
            trade_date_str = exit_date or entry_date
            
            if trade_date_str:
                try:
                    trade_date = datetime.fromisoformat(trade_date_str.replace('Z', '+00:00'))
                    
                    # Check if trade belongs to current month
                    if trade_date.year == current_year and trade_date.month == current_month:
                        date_key = f"{trade_date.year}-{trade_date.month:02d}-{trade_date.day:02d}"
                        
                        monthly_data[date_key]['trades'] += 1
                        monthly_data[date_key]['pnl'] += trade.get('pnl', 0)
                        monthly_data[date_key]['commission'] += trade.get('commission', 0)
                        monthly_data[date_key]['swap'] += trade.get('swap', 0)
                        monthly_data[date_key]['trade_ids'].append(trade.get('id', 'unknown'))
                        
                except Exception as e:
                    print(f"⚠️ Error processing trade date: {e}")
        
        print(f"📊 Calendar should show {len(monthly_data)} trading days this month")
        
        total_trades = sum(data['trades'] for data in monthly_data.values())
        total_pnl = sum(data['pnl'] for data in monthly_data.values())
        
        print(f"📈 Total trades this month: {total_trades}")
        print(f"💰 Total P&L this month: ${total_pnl:.2f}")
        
        # Show daily breakdown
        for date in sorted(monthly_data.keys()):
            data = monthly_data[date]
            net_pnl = data['pnl'] + data['commission'] + data['swap']
            print(f"   {date}: {data['trades']} trades, Net P&L: ${net_pnl:.2f}")
        
        return monthly_data
    
    def check_data_consistency(self, trades):
        """Check for data consistency issues"""
        print("\n🔍 DATA CONSISTENCY CHECK")
        print("=" * 50)
        
        issues = []
        
        for i, trade in enumerate(trades):
            trade_id = trade.get('id', f'trade-{i}')
            
            # Check required fields
            required_fields = ['symbol', 'pnl', 'status']
            for field in required_fields:
                if field not in trade or trade[field] is None:
                    issues.append(f"Trade {trade_id}: Missing or null '{field}'")
            
            # Check date fields
            exit_date = trade.get('exit_date') or trade.get('exitTime')
            entry_date = trade.get('entry_date') or trade.get('entryTime')
            
            if not exit_date and not entry_date:
                issues.append(f"Trade {trade_id}: No date information")
            
            # Check P&L vs status consistency
            pnl = trade.get('pnl', 0)
            status = trade.get('status', '')
            
            if pnl > 0 and status != 'win':
                issues.append(f"Trade {trade_id}: Positive P&L ({pnl}) but status is '{status}'")
            elif pnl < 0 and status != 'loss':
                issues.append(f"Trade {trade_id}: Negative P&L ({pnl}) but status is '{status}'")
            elif pnl == 0 and status != 'breakeven':
                issues.append(f"Trade {trade_id}: Zero P&L but status is '{status}'")
        
        if issues:
            print(f"❌ Found {len(issues)} consistency issues:")
            for issue in issues[:10]:  # Show first 10 issues
                print(f"   - {issue}")
            if len(issues) > 10:
                print(f"   ... and {len(issues) - 10} more issues")
        else:
            print("✅ No consistency issues found")
        
        return len(issues) == 0
    
    def run_full_diagnostic(self):
        """Run complete diagnostic analysis"""
        print("🔍 MT5 TRADE DIAGNOSTIC ANALYSIS")
        print("=" * 60)
        
        # Get MT5 data
        mt5_data = self.get_mt5_data()
        if not mt5_data:
            print("❌ Cannot proceed without MT5 data")
            return False
        
        trades = mt5_data.get('trades', [])
        if not trades:
            print("❌ No trade data found")
            return False
        
        print(f"📊 Analyzing {len(trades)} trades from MT5")
        
        # Run analyses
        daily_analysis = self.analyze_trade_dates(trades)
        calendar_analysis = self.compare_with_calendar_logic(trades)
        consistency_ok = self.check_data_consistency(trades)
        
        # Summary
        print("\n" + "=" * 60)
        print("📋 DIAGNOSTIC SUMMARY")
        print("=" * 60)
        print(f"Total trades analyzed: {len(trades)}")
        print(f"Trading days found: {len(daily_analysis)}")
        print(f"Current month trading days: {len(calendar_analysis)}")
        print(f"Data consistency: {'✅ Good' if consistency_ok else '❌ Issues found'}")
        
        return True

if __name__ == "__main__":
    diagnostic = MT5TradeDiagnostic()
    success = diagnostic.run_full_diagnostic()
    sys.exit(0 if success else 1)

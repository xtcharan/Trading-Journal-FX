#!/usr/bin/env python3
"""
Debug script to check what months/dates trades are from
"""

import requests
import json
from datetime import datetime
from collections import defaultdict

def debug_trade_dates():
    """Check what dates the trades are actually from"""
    print("🔍 Debugging Trade Dates...")
    print("=" * 50)
    
    try:
        # Get MT5 data from the API
        response = requests.get('http://localhost:3000/api/mt5/status')
        
        if response.status_code != 200:
            print(f"❌ Failed to get MT5 data: {response.status_code}")
            return
        
        data = response.json()
        trades = data.get('trades', [])
        
        if not trades:
            print("❌ No trades found in MT5 data")
            return
        
        print(f"📊 Found {len(trades)} trades")
        print()
        
        # Analyze trade dates
        monthly_counts = defaultdict(int)
        daily_counts = defaultdict(int)
        date_fields = []
        
        for i, trade in enumerate(trades):
            print(f"Trade {i+1}:")
            
            # Check all possible date fields
            possible_dates = {
                'entry_date': trade.get('entry_date') or trade.get('entryTime') or trade.get('entry_time'),
                'exit_date': trade.get('exit_date') or trade.get('exitTime') or trade.get('exit_time'),
                'entryTime': trade.get('entryTime'),
                'exitTime': trade.get('exitTime'),
            }
            
            for field, value in possible_dates.items():
                if value:
                    print(f"  {field}: {value}")
                    try:
                        date_obj = datetime.fromisoformat(value.replace('Z', '+00:00'))
                        month_key = f"{date_obj.year}-{date_obj.month:02d}"
                        day_key = f"{date_obj.year}-{date_obj.month:02d}-{date_obj.day:02d}"
                        monthly_counts[month_key] += 1
                        daily_counts[day_key] += 1
                        date_fields.append((field, date_obj))
                    except Exception as e:
                        print(f"    ❌ Invalid date format: {e}")
            
            print(f"  Symbol: {trade.get('symbol', 'N/A')}")
            print(f"  PnL: {trade.get('pnl', 0)}")
            print()
            
            if i >= 5:  # Limit to first 5 trades for readability
                print(f"... and {len(trades) - 6} more trades")
                break
        
        print("\n📅 Monthly Distribution:")
        for month in sorted(monthly_counts.keys()):
            print(f"  {month}: {monthly_counts[month]} trades")
        
        print("\n📅 Recent Daily Distribution:")
        recent_days = sorted(daily_counts.keys())[-10:]  # Last 10 days with trades
        for day in recent_days:
            print(f"  {day}: {daily_counts[day]} trades")
        
        # Check current date
        now = datetime.now()
        current_month = f"{now.year}-{now.month:02d}"
        print(f"\n🗓️ Current month: {current_month}")
        print(f"📊 Trades in current month: {monthly_counts.get(current_month, 0)}")
        
        # Suggest which month to show
        if monthly_counts:
            most_recent_month = max(monthly_counts.keys())
            most_active_month = max(monthly_counts.keys(), key=lambda k: monthly_counts[k])
            
            print(f"\n💡 Suggestions:")
            print(f"  Most recent month with trades: {most_recent_month}")
            print(f"  Most active month: {most_active_month} ({monthly_counts[most_active_month]} trades)")
            
            if current_month not in monthly_counts:
                print(f"  ⚠️ No trades in current month ({current_month})")
                print(f"  📝 Calendar should show {most_recent_month} instead")
        
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    debug_trade_dates()

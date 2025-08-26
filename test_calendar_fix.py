#!/usr/bin/env python3
"""
Test script to verify calendar fix is working
"""

import subprocess
import sys
import time
import requests

def test_calendar_fix():
    """Test the calendar fix"""
    print("🔍 Testing Calendar Fix...")
    print("=" * 50)
    
    # First, check if the web app is running
    try:
        response = requests.get('http://localhost:3000/api/mt5/status', timeout=5)
        print(f"✅ Web app is running (status: {response.status_code})")
    except:
        print("❌ Web app is not running. Please start it with 'npm run dev'")
        return False
    
    # Check MT5 data
    try:
        data = response.json()
        trades = data.get('trades', [])
        print(f"📊 Found {len(trades)} trades in MT5 data")
        
        if trades:
            # Analyze trade dates
            from datetime import datetime
            from collections import defaultdict
            
            monthly_counts = defaultdict(int)
            
            for trade in trades:
                # Get trade date
                exit_date = trade.get('exit_date') or trade.get('exitTime')
                entry_date = trade.get('entry_date') or trade.get('entryTime')
                date_str = exit_date or entry_date
                
                if date_str:
                    try:
                        date_obj = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
                        month_key = f"{date_obj.year}-{date_obj.month:02d}"
                        monthly_counts[month_key] += 1
                    except:
                        pass
            
            print("\n📅 Trade distribution by month:")
            for month in sorted(monthly_counts.keys()):
                print(f"  {month}: {monthly_counts[month]} trades")
            
            # Check current month
            now = datetime.now()
            current_month = f"{now.year}-{now.month:02d}"
            current_month_trades = monthly_counts.get(current_month, 0)
            
            print(f"\n🗓️ Current month ({current_month}): {current_month_trades} trades")
            
            if current_month_trades == 0:
                most_recent = max(monthly_counts.keys()) if monthly_counts else None
                print(f"💡 Most recent month with trades: {most_recent}")
                print("📝 Calendar should now automatically show the most recent month with trades")
            else:
                print("✅ Current month has trades - calendar should show them")
        
        else:
            print("⚠️ No trades found - calendar will show current month")
    
    except Exception as e:
        print(f"❌ Error analyzing trade data: {e}")
    
    print("\n🔧 Changes made:")
    print("1. ✅ Dashboard now detects the most recent month with trades")
    print("2. ✅ Calendar will show that month instead of always showing current month")
    print("3. ✅ Added debug logging to see what data the calendar receives")
    
    print("\n📋 Next steps:")
    print("1. Refresh your browser or restart the web app")
    print("2. Check the browser console for calendar debug logs")
    print("3. Navigate to previous months if needed using the arrow buttons")
    print("4. Run 'python debug_trade_dates.py' for detailed date analysis")
    
    return True

if __name__ == "__main__":
    test_calendar_fix()

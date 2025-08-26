#!/usr/bin/env python3
"""
Test script to check MT5 history fetching capabilities
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'scripts'))

from mt5_connector import MT5Connector
from datetime import datetime, timedelta

def test_history_fetch():
    """Test different history fetching options"""
    print("🔍 Testing MT5 History Fetching...")
    print("=" * 50)
    
    connector = MT5Connector()
    
    # Test connection
    print("1. Testing MT5 connection...")
    if not connector.connect_mt5():
        print("❌ Failed to connect to MT5")
        return False
    
    print("✅ Connected to MT5")
    
    # Test different history periods
    test_periods = [
        (30, "30 days"),
        (90, "3 months"), 
        (365, "1 year"),
        (730, "2 years"),
        (1825, "5 years"),
    ]
    
    for days, description in test_periods:
        print(f"\n2. Testing {description} history fetch...")
        try:
            connector.set_history_days(days)
            history = connector.get_trade_history()
            print(f"   📊 Found {len(history)} trades")
            
            if history:
                # Show date range
                dates = []
                for trade in history:
                    if 'entry_date' in trade:
                        dates.append(datetime.fromisoformat(trade['entry_date'].replace('Z', '+00:00')))
                
                if dates:
                    earliest = min(dates)
                    latest = max(dates)
                    print(f"   📅 Date range: {earliest.strftime('%Y-%m-%d')} to {latest.strftime('%Y-%m-%d')}")
                    print(f"   📈 Span: {(latest - earliest).days} days")
        except Exception as e:
            print(f"   ❌ Error: {e}")
    
    # Test fetching ALL history
    print(f"\n3. Testing ALL available history...")
    try:
        connector.set_history_days(None)  # Fetch all
        history = connector.get_trade_history()
        print(f"   📊 Found {len(history)} total trades")
        
        if history:
            # Show date range
            dates = []
            for trade in history:
                if 'entry_date' in trade:
                    dates.append(datetime.fromisoformat(trade['entry_date'].replace('Z', '+00:00')))
            
            if dates:
                earliest = min(dates)
                latest = max(dates)
                print(f"   📅 Full date range: {earliest.strftime('%Y-%m-%d')} to {latest.strftime('%Y-%m-%d')}")
                print(f"   📈 Total span: {(latest - earliest).days} days")
                
                # Show monthly breakdown
                monthly_counts = {}
                for date in dates:
                    month_key = date.strftime('%Y-%m')
                    monthly_counts[month_key] = monthly_counts.get(month_key, 0) + 1
                
                print(f"   📊 Monthly breakdown:")
                for month in sorted(monthly_counts.keys())[-12:]:  # Last 12 months
                    print(f"      {month}: {monthly_counts[month]} trades")
                    
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Cleanup
    connector.stop()
    print("\n✅ History test completed")
    return True

if __name__ == "__main__":
    test_history_fetch()

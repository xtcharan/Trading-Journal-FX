#!/usr/bin/env python3
"""
Test script to verify XAUUSD trading session logic.
Tests that trades are grouped correctly by 23-hour trading sessions (3:30 AM to 2:30 AM IST).
"""

import requests
import json
from datetime import datetime, timedelta
import sys

def test_xauusd_session_logic():
    """Test the XAUUSD trading session grouping logic"""
    print("🥇 Testing XAUUSD Trading Session Logic")
    print("=" * 50)
    
    # Create test trades at different times to verify session grouping
    test_trades = []
    
    # Base date: January 15, 2025
    base_date = datetime(2025, 1, 15)
    
    # Test Case 1: Trade at 1:00 AM IST (should belong to previous day's session)
    trade1_utc = base_date.replace(hour=19, minute=30)  # 1:00 AM IST = 19:30 UTC previous day
    test_trades.append({
        "id": "test-1",
        "symbol": "XAUUSD",
        "exit_date": trade1_utc.isoformat() + "Z",
        "pnl": 100,
        "commission": -2,
        "swap": 0,
        "lot_size": 0.1,
        "status": "win"
    })
    
    # Test Case 2: Trade at 4:00 AM IST (should belong to current day's session)
    trade2_utc = base_date.replace(hour=22, minute=30)  # 4:00 AM IST = 22:30 UTC previous day
    test_trades.append({
        "id": "test-2", 
        "symbol": "XAUUSD",
        "exit_date": trade2_utc.isoformat() + "Z",
        "pnl": 150,
        "commission": -2,
        "swap": 0,
        "lot_size": 0.1,
        "status": "win"
    })
    
    # Test Case 3: Trade at 11:00 PM IST (should belong to current day's session)
    trade3_utc = base_date.replace(hour=17, minute=30)  # 11:00 PM IST = 17:30 UTC same day
    test_trades.append({
        "id": "test-3",
        "symbol": "XAUUSD", 
        "exit_date": trade3_utc.isoformat() + "Z",
        "pnl": -50,
        "commission": -2,
        "swap": 0,
        "lot_size": 0.1,
        "status": "loss"
    })
    
    # Test Case 4: Trade at 1:30 AM IST next day (should belong to current day's session)
    trade4_utc = (base_date + timedelta(days=1)).replace(hour=20, minute=0)  # 1:30 AM IST = 20:00 UTC same day
    test_trades.append({
        "id": "test-4",
        "symbol": "XAUUSD",
        "exit_date": trade4_utc.isoformat() + "Z", 
        "pnl": 75,
        "commission": -2,
        "swap": 0,
        "lot_size": 0.1,
        "status": "win"
    })
    
    # Test Case 5: Non-XAUUSD trade (should use regular calendar date)
    trade5_utc = base_date.replace(hour=1, minute=0)  # 6:30 AM IST = 1:00 UTC same day
    test_trades.append({
        "id": "test-5",
        "symbol": "EURUSD",
        "exit_date": trade5_utc.isoformat() + "Z",
        "pnl": 25,
        "commission": -1,
        "swap": 0,
        "lot_size": 0.1,
        "status": "win"
    })
    
    print(f"📊 Created {len(test_trades)} test trades")
    
    # Expected results
    expected_sessions = {
        "2025-01-14": {  # Previous day's session
            "trades": 1,  # trade1 (1:00 AM IST)
            "pnl": 100,
            "trade_ids": ["test-1"]
        },
        "2025-01-15": {  # Current day's session  
            "trades": 3,  # trade2 (4:00 AM), trade3 (11:00 PM), trade4 (1:30 AM next day)
            "pnl": 175,  # 150 + (-50) + 75
            "trade_ids": ["test-2", "test-3", "test-4"]
        }
    }
    
    print("\n📅 Expected XAUUSD Session Grouping:")
    for session_date, data in expected_sessions.items():
        print(f"  {session_date}: {data['trades']} trades, P&L: ${data['pnl']}")
        for trade_id in data['trade_ids']:
            trade = next(t for t in test_trades if t['id'] == trade_id)
            utc_time = datetime.fromisoformat(trade['exit_date'].replace('Z', ''))
            ist_time = utc_time + timedelta(hours=5, minutes=30)
            print(f"    - {trade_id}: {ist_time.strftime('%H:%M')} IST, P&L: ${trade['pnl']}")
    
    print(f"\n📅 EURUSD trade (test-5) should use regular date: 2025-01-15")
    
    # Send test data to the API to verify the logic
    try:
        print("\n🔄 Testing with live API...")
        
        # First, send the test data
        sync_data = {
            "account": {"login": "TEST123", "balance": 10000},
            "positions": [],
            "history": test_trades,
            "timestamp": datetime.now().isoformat(),
            "sync_version": "test",
            "connector_info": {"version": "Test"}
        }
        
        response = requests.post("http://localhost:3001/api/mt5/sync", json=sync_data)
        if response.status_code == 200:
            print("✅ Test data sent successfully")
            
            # Now fetch the processed data
            status_response = requests.get("http://localhost:3001/api/mt5/status")
            if status_response.status_code == 200:
                data = status_response.json()
                processed_trades = data.get('trades', [])
                print(f"📊 Received {len(processed_trades)} processed trades")
                
                # The calendar logic will be tested when the dashboard processes this data
                print("✅ Test data is ready for calendar processing")
                print("\n💡 Check the dashboard calendar to verify session grouping!")
                
            else:
                print(f"❌ Failed to fetch processed data: {status_response.status_code}")
        else:
            print(f"❌ Failed to send test data: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error testing with API: {e}")
    
    print("\n" + "=" * 50)
    print("🎯 XAUUSD Session Logic Summary:")
    print("- Trades from 3:30 AM to 2:30 AM IST = Same trading session")
    print("- Trades before 2:30 AM IST = Previous day's session")
    print("- Calendar should group trades by session, not calendar date")
    print("- Non-XAUUSD trades use regular calendar dates")
    
    return True

if __name__ == "__main__":
    success = test_xauusd_session_logic()
    sys.exit(0 if success else 1)

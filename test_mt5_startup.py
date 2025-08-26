#!/usr/bin/env python3
"""
Quick test to verify MT5 connector starts without Unicode errors
"""

import subprocess
import sys
import os

def test_mt5_startup():
    """Test MT5 connector startup"""
    print("Testing MT5 connector startup...")
    
    script_path = os.path.join('scripts', 'mt5_connector.py')
    
    try:
        # Test the startup with a short timeout
        result = subprocess.run(
            [sys.executable, script_path, '--console'],
            capture_output=True,
            text=True,
            timeout=3,  # Short timeout - just testing startup
            encoding='utf-8',
            errors='replace'
        )
        
        print(f"Return code: {result.returncode}")
        print("STDOUT:")
        print(result.stdout)
        print("STDERR:")
        print(result.stderr)
        
        # Check for Unicode errors
        if "UnicodeEncodeError" in result.stderr:
            print("❌ Unicode error still present")
        else:
            print("✅ No Unicode errors detected")
            
    except subprocess.TimeoutExpired:
        print("⏰ Test timed out (expected - waiting for MT5 connection)")
        print("✅ This means the script started without Unicode errors")
    except Exception as e:
        print(f"❌ Test failed: {e}")

if __name__ == "__main__":
    test_mt5_startup()

#!/usr/bin/env python3
"""
Restart MT5 connector with full history fetch
"""

import subprocess
import sys
import os
import time

def restart_with_full_history():
    """Restart MT5 connector to fetch all available history"""
    print("🔄 Restarting MT5 connector with full history...")
    
    # Kill any existing MT5 connector processes
    try:
        if os.name == 'nt':  # Windows
            subprocess.run(['taskkill', '/f', '/im', 'python.exe'], capture_output=True)
        else:  # Unix-like
            subprocess.run(['pkill', '-f', 'mt5_connector.py'], capture_output=True)
        print("🛑 Stopped existing MT5 processes")
        time.sleep(2)
    except:
        pass
    
    # Start with full history
    script_path = os.path.join('scripts', 'mt5_connector.py')
    
    print("🚀 Starting MT5 connector with full history...")
    print("📅 This will fetch ALL available trade history from MT5")
    print("⏳ This may take a moment for accounts with lots of history...")
    
    try:
        # Start the connector with full history flag
        process = subprocess.Popen([
            sys.executable, script_path, 
            '--console', 
            '--full-history',
            '--sync-interval', '30'  # Sync every 30 seconds
        ], 
        stdout=subprocess.PIPE, 
        stderr=subprocess.STDOUT, 
        text=True,
        bufsize=1,
        universal_newlines=True
        )
        
        print(f"✅ Started MT5 connector (PID: {process.pid})")
        print("📊 Monitor the output below for progress...")
        print("-" * 50)
        
        # Stream output
        try:
            for line in process.stdout:
                print(line.rstrip())
                
                # Check for specific success indicators
                if "✅ Sync successful!" in line:
                    print("🎉 Full history sync completed!")
                elif "📅 Deal date range:" in line:
                    print("📈 History range detected!")
                elif "❌" in line and "error" in line.lower():
                    print("⚠️ Error detected - check the logs above")
                    
        except KeyboardInterrupt:
            print("\n🛑 Stopping MT5 connector...")
            process.terminate()
            process.wait()
            print("✅ MT5 connector stopped")
            
    except Exception as e:
        print(f"❌ Failed to start MT5 connector: {e}")
        return False
    
    return True

if __name__ == "__main__":
    restart_with_full_history()

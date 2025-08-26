#!/usr/bin/env python3
"""
MT5 Setup Script - Install required packages
"""

import subprocess
import sys
import os

def install_package(package):
    """Install a Python package using pip"""
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        return True
    except subprocess.CalledProcessError:
        return False

def main():
    print("🔧 Setting up MT5 Python Connector...")
    print("📦 Installing required packages...")
    
    packages = [
        "MetaTrader5",
        "requests"
    ]
    
    for package in packages:
        print(f"Installing {package}...")
        if install_package(package):
            print(f"✅ {package} installed successfully")
        else:
            print(f"❌ Failed to install {package}")
            return False
    
    print("\n🎉 Setup complete!")
    print("\n📋 Next steps:")
    print("1. Make sure MT5 is running and logged in")
    print("2. Run: python scripts/mt5_connector.py")
    print("3. Your trades will sync automatically!")
    
    return True

if __name__ == "__main__":
    main()

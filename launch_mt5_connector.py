#!/usr/bin/env python3
"""
Enhanced MT5 Connector Launcher
Secure authentication and connection management
"""

import os
import sys
import subprocess
import argparse
from pathlib import Path

def install_requirements():
    """Install required packages"""
    print("📦 Installing required packages...")
    packages = [
        "MetaTrader5",
        "requests",
        "cryptography",
        "tkinter"  # Usually comes with Python but good to check
    ]

    try:
        for package in packages:
            print(f"  Installing {package}...")
            subprocess.run([sys.executable, "-m", "pip", "install", package],
                          check=True, capture_output=True, text=True)
        print("✅ All packages installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"⚠️ Warning: Could not install packages: {e}")
        print("You may need to install them manually:")
        print(f"pip install {' '.join(packages)}")
        return False

def check_files():
    """Check if required files exist"""
    required_files = [
        "scripts/mt5_connector.py",
        "scripts/mt5_auth_gui.py",
        "scripts/mt5_monitor.py"
    ]

    missing_files = []
    for file_path in required_files:
        if not os.path.exists(file_path):
            missing_files.append(file_path)

    if missing_files:
        print("❌ Error: Required files not found:")
        for file_path in missing_files:
            print(f"  - {file_path}")
        print("📁 Make sure you're running this from the project root directory")
        return False

    return True

def show_menu():
    """Show launcher menu"""
    print("\n🔌 MT5 Enhanced Connector Launcher")
    print("=" * 50)
    print("Choose your interface:")
    print("1. 🔐 Secure Authentication GUI (Recommended)")
    print("2. 📊 Original Connector GUI")
    print("3. 💻 Console Mode")
    print("4. 🔧 Connection Monitor Only")
    print("5. ❓ Help & Documentation")
    print("6. 🚪 Exit")
    print("=" * 50)

def run_secure_gui():
    """Run the secure authentication GUI"""
    print("\n🔐 Starting Secure Authentication GUI...")
    print("📋 Enhanced security with encrypted credential storage")
    try:
        subprocess.run([sys.executable, "scripts/mt5_auth_gui.py"])
    except KeyboardInterrupt:
        print("\n⏹️ Stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def run_original_gui():
    """Run the original connector GUI"""
    print("\n📊 Starting Original Connector GUI...")
    try:
        subprocess.run([sys.executable, "scripts/mt5_connector.py"])
    except KeyboardInterrupt:
        print("\n⏹️ Stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def run_console_mode():
    """Run in console mode"""
    print("\n💻 Starting Console Mode...")
    try:
        subprocess.run([sys.executable, "scripts/mt5_connector.py", "--console"])
    except KeyboardInterrupt:
        print("\n⏹️ Stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def run_monitor_only():
    """Run connection monitor only"""
    print("\n🔧 Starting Connection Monitor...")
    try:
        subprocess.run([sys.executable, "scripts/mt5_monitor.py"])
    except KeyboardInterrupt:
        print("\n⏹️ Stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")

def show_help():
    """Show help and documentation"""
    print("\n❓ MT5 Connector Help")
    print("=" * 50)
    print("FEATURES:")
    print("• 🔐 Secure credential storage with encryption")
    print("• 🔄 Automatic connection monitoring and recovery")
    print("• 📊 Real-time trade synchronization")
    print("• 🛡️ Enhanced error handling and validation")
    print("• 📈 Connection health monitoring")
    print("")
    print("INTERFACES:")
    print("1. Secure GUI - Best for regular use with saved credentials")
    print("2. Original GUI - Simple interface for basic usage")
    print("3. Console Mode - Command-line interface for automation")
    print("4. Monitor Only - Just connection monitoring")
    print("")
    print("SECURITY FEATURES:")
    print("• Master password protection for saved credentials")
    print("• AES encryption for credential storage")
    print("• Connection validation and retry logic")
    print("• Secure password handling (no plain text storage)")
    print("")
    print("REQUIREMENTS:")
    print("• MetaTrader 5 installed and running")
    print("• Valid MT5 account credentials")
    print("• Python 3.7+ with required packages")
    print("• Network access for web app synchronization")
    print("")
    print("For more information, see MT5_CONNECTION_GUIDE.md")
    print("=" * 50)

def main():
    """Main launcher function"""
    parser = argparse.ArgumentParser(description="Enhanced MT5 Connector Launcher")
    parser.add_argument("--mode", choices=["secure", "original", "console", "monitor"],
                       help="Run in specific mode without menu")
    parser.add_argument("--install-only", action="store_true",
                       help="Only install requirements and exit")
    parser.add_argument("--check-only", action="store_true",
                       help="Only check files and exit")

    args = parser.parse_args()

    # Check if we're in the right directory
    if not check_files():
        input("Press Enter to exit...")
        return

    # Install requirements if needed
    if args.install_only:
        install_requirements()
        return

    if args.check_only:
        print("✅ All required files found")
        return

    # Install packages
    if not install_requirements():
        print("⚠️ Some packages may not be installed. Continuing anyway...")

    # Run in specific mode if requested
    if args.mode:
        if args.mode == "secure":
            run_secure_gui()
        elif args.mode == "original":
            run_original_gui()
        elif args.mode == "console":
            run_console_mode()
        elif args.mode == "monitor":
            run_monitor_only()
        return

    # Interactive menu
    while True:
        try:
            show_menu()
            choice = input("\nEnter your choice (1-6): ").strip()

            if choice == "1":
                run_secure_gui()
            elif choice == "2":
                run_original_gui()
            elif choice == "3":
                run_console_mode()
            elif choice == "4":
                run_monitor_only()
            elif choice == "5":
                show_help()
            elif choice == "6":
                print("👋 Goodbye!")
                break
            else:
                print("❌ Invalid choice. Please enter 1-6.")

        except KeyboardInterrupt:
            print("\n👋 Goodbye!")
            break
        except Exception as e:
            print(f"\n❌ Error: {e}")
            input("Press Enter to continue...")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Enhanced MT5 Setup Script
Comprehensive setup for secure MT5 integration
"""

import os
import sys
import subprocess
import platform
from pathlib import Path
import json

def print_header():
    """Print setup header"""
    print("=" * 60)
    print("🔐 ENHANCED MT5 CONNECTOR SETUP")
    print("=" * 60)
    print("Setting up secure MT5 integration with:")
    print("• 🔒 Encrypted credential storage")
    print("• 🔄 Connection monitoring")
    print("• 📊 Enhanced authentication")
    print("• 🛡️ Security features")
    print("=" * 60)

def check_python_version():
    """Check Python version compatibility"""
    print("\n📋 Checking Python version...")
    
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 7):
        print(f"❌ Python {version.major}.{version.minor} detected")
        print("⚠️ Python 3.7+ required for enhanced security features")
        return False
    
    print(f"✅ Python {version.major}.{version.minor}.{version.micro} - Compatible")
    return True

def check_system_requirements():
    """Check system requirements"""
    print("\n🖥️ Checking system requirements...")
    
    system = platform.system()
    print(f"Operating System: {system} {platform.release()}")
    
    if system == "Windows":
        print("✅ Windows detected - MT5 compatible")
        # Check if MT5 is likely installed
        mt5_paths = [
            "C:\\Program Files\\MetaTrader 5",
            "C:\\Program Files (x86)\\MetaTrader 5",
            os.path.expanduser("~/AppData/Roaming/MetaQuotes/Terminal")
        ]
        
        mt5_found = False
        for path in mt5_paths:
            if os.path.exists(path):
                print(f"✅ MT5 installation found: {path}")
                mt5_found = True
                break
        
        if not mt5_found:
            print("⚠️ MT5 installation not found in common locations")
            print("   Please ensure MT5 is installed before using the connector")
    
    elif system == "Linux":
        print("⚠️ Linux detected - MT5 may require Wine")
    elif system == "Darwin":
        print("⚠️ macOS detected - MT5 may require virtualization")
    else:
        print(f"⚠️ Unknown system: {system}")
    
    return True

def install_packages():
    """Install required Python packages"""
    print("\n📦 Installing required packages...")
    
    packages = [
        ("MetaTrader5", "MT5 Python API"),
        ("requests", "HTTP client for web app sync"),
        ("cryptography", "Encryption for credential storage"),
    ]
    
    failed_packages = []
    
    for package, description in packages:
        try:
            print(f"  Installing {package} ({description})...")
            result = subprocess.run(
                [sys.executable, "-m", "pip", "install", package],
                check=True,
                capture_output=True,
                text=True
            )
            print(f"  ✅ {package} installed successfully")
        except subprocess.CalledProcessError as e:
            print(f"  ❌ Failed to install {package}: {e}")
            failed_packages.append(package)
    
    if failed_packages:
        print(f"\n⚠️ Failed to install: {', '.join(failed_packages)}")
        print("You may need to install them manually:")
        print(f"pip install {' '.join(failed_packages)}")
        return False
    
    print("\n✅ All packages installed successfully!")
    return True

def create_config_directory():
    """Create configuration directory"""
    print("\n📁 Setting up configuration directory...")
    
    config_dir = Path.home() / ".mt5_connector"
    config_dir.mkdir(exist_ok=True)
    
    print(f"✅ Config directory: {config_dir}")
    
    # Create default config file
    default_config = {
        "version": "2.0",
        "created": "2024-01-01",
        "settings": {
            "web_app_url": "http://localhost:3001",
            "sync_interval": 60,
            "auto_sync": True,
            "connection_monitoring": True,
            "monitor_interval": 30,
            "max_reconnect_attempts": 5
        },
        "security": {
            "encryption_enabled": True,
            "credential_timeout": 3600,
            "auto_lock": True
        }
    }
    
    config_file = config_dir / "default_config.json"
    if not config_file.exists():
        with open(config_file, 'w') as f:
            json.dump(default_config, f, indent=2)
        print(f"✅ Default config created: {config_file}")
    
    return config_dir

def create_desktop_shortcuts():
    """Create desktop shortcuts (Windows only)"""
    if platform.system() != "Windows":
        return
    
    print("\n🖥️ Creating desktop shortcuts...")
    
    try:
        import winshell
        from win32com.client import Dispatch
        
        desktop = winshell.desktop()
        
        # Secure GUI shortcut
        shortcut_path = os.path.join(desktop, "MT5 Secure Connector.lnk")
        target = sys.executable
        arguments = f'"{os.path.abspath("launch_mt5_connector.py")}" --mode secure'
        
        shell = Dispatch('WScript.Shell')
        shortcut = shell.CreateShortCut(shortcut_path)
        shortcut.Targetpath = target
        shortcut.Arguments = arguments
        shortcut.WorkingDirectory = os.path.abspath(".")
        shortcut.IconLocation = target
        shortcut.save()
        
        print(f"✅ Desktop shortcut created: {shortcut_path}")
        
    except ImportError:
        print("⚠️ Desktop shortcut creation requires pywin32")
        print("   Install with: pip install pywin32")
    except Exception as e:
        print(f"⚠️ Could not create desktop shortcut: {e}")

def test_mt5_connection():
    """Test MT5 connection"""
    print("\n🔌 Testing MT5 connection...")
    
    try:
        import MetaTrader5 as mt5
        
        # Try to initialize MT5
        if mt5.initialize():
            print("✅ MT5 connection successful!")
            
            # Get terminal info
            terminal_info = mt5.terminal_info()
            if terminal_info:
                print(f"   Terminal: {terminal_info.name}")
                print(f"   Build: {terminal_info.build}")
                print(f"   Path: {terminal_info.path}")
            
            # Get account info if logged in
            account_info = mt5.account_info()
            if account_info:
                print(f"   Account: {account_info.login}")
                print(f"   Server: {account_info.server}")
                print(f"   Balance: ${account_info.balance:.2f}")
            else:
                print("   ⚠️ No account logged in")
            
            mt5.shutdown()
            return True
        else:
            error_code, error_desc = mt5.last_error()
            print(f"❌ MT5 connection failed: {error_desc} (Code: {error_code})")
            print("   Make sure MT5 is running and try again")
            return False
            
    except ImportError:
        print("❌ MetaTrader5 package not available")
        return False
    except Exception as e:
        print(f"❌ Connection test error: {e}")
        return False

def show_next_steps():
    """Show next steps after setup"""
    print("\n🎯 SETUP COMPLETE!")
    print("=" * 60)
    print("Next steps:")
    print("1. 🚀 Run the launcher: python launch_mt5_connector.py")
    print("2. 🔐 Choose 'Secure Authentication GUI' for best experience")
    print("3. 📝 Enter your MT5 credentials")
    print("4. 💾 Save credentials securely with master password")
    print("5. 🔄 Enable auto-sync for continuous monitoring")
    print("")
    print("Quick start commands:")
    print("• Secure GUI:    python launch_mt5_connector.py --mode secure")
    print("• Original GUI:  python launch_mt5_connector.py --mode original")
    print("• Console mode:  python launch_mt5_connector.py --mode console")
    print("• Monitor only:  python launch_mt5_connector.py --mode monitor")
    print("")
    print("Configuration files:")
    config_dir = Path.home() / ".mt5_connector"
    print(f"• Config dir: {config_dir}")
    print(f"• Credentials: {config_dir}/credentials.enc (encrypted)")
    print(f"• Settings: {config_dir}/config.json")
    print("")
    print("📖 For more help, see MT5_CONNECTION_GUIDE.md")
    print("=" * 60)

def main():
    """Main setup function"""
    print_header()
    
    # Check requirements
    if not check_python_version():
        print("\n❌ Setup failed: Python version incompatible")
        input("Press Enter to exit...")
        return
    
    check_system_requirements()
    
    # Install packages
    if not install_packages():
        print("\n⚠️ Some packages failed to install")
        choice = input("Continue anyway? (y/N): ").lower()
        if choice != 'y':
            return
    
    # Setup configuration
    config_dir = create_config_directory()
    
    # Create shortcuts (Windows only)
    create_desktop_shortcuts()
    
    # Test MT5 connection
    print("\n🧪 Testing MT5 integration...")
    mt5_works = test_mt5_connection()
    
    if not mt5_works:
        print("\n⚠️ MT5 connection test failed")
        print("This is normal if MT5 is not running or no account is logged in")
        print("You can still use the connector - just start MT5 first")
    
    # Show completion message
    show_next_steps()
    
    # Ask if user wants to start the connector
    print("\n🚀 Would you like to start the connector now?")
    choice = input("Start Secure Authentication GUI? (Y/n): ").lower()
    
    if choice != 'n':
        print("\nStarting Secure Authentication GUI...")
        try:
            subprocess.run([sys.executable, "launch_mt5_connector.py", "--mode", "secure"])
        except Exception as e:
            print(f"Error starting GUI: {e}")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n👋 Setup cancelled by user")
    except Exception as e:
        print(f"\n❌ Setup error: {e}")
        input("Press Enter to exit...")

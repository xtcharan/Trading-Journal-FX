#!/usr/bin/env python3
"""
MT5 Trade Connector - Enhanced Security & Authentication
Connects directly to MT5 terminal with secure credential management
"""

try:
    import MetaTrader5 as mt5
except ImportError:
    print("❌ MetaTrader5 package not found!")
    print("📦 Installing required packages...")
    import subprocess
    import sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "MetaTrader5", "requests", "tkinter", "cryptography"])
    import MetaTrader5 as mt5

import json
import time
import requests
from datetime import datetime, timedelta
import sys
import os
import tkinter as tk
from tkinter import ttk, messagebox, scrolledtext
import threading
import hashlib
import base64
import getpass
from pathlib import Path

# Safe print function for Windows console compatibility
def safe_print(msg):
    """Print with encoding fallback for Windows console"""
    try:
        print(msg)
    except UnicodeEncodeError:
        # Replace problematic Unicode characters with ASCII equivalents
        replacements = {
            '🔌': '[*]', '📋': '[i]', '🚫': '[!]', '❌': '[X]', '✅': '[OK]',
            '📊': '[+]', '💰': '[$]', '📈': '[^]', '🔄': '[~]', '🔐': '[#]',
            '🌐': '[N]', '⏳': '[.]', '🔗': '[L]', '📅': '[D]', '🔍': '[S]',
            '📤': '[>]', '🚀': '[*]', '⏹️': '[.]', '🛑': '[X]', '📦': '[P]',
            '📝': '[T]', '⚠️': '[!]'
        }
        for emoji, ascii_equiv in replacements.items():
            msg = msg.replace(emoji, ascii_equiv)
        print(msg)

# Security imports
try:
    from cryptography.fernet import Fernet
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    CRYPTO_AVAILABLE = True
except ImportError:
    print("⚠️ Cryptography package not available. Credentials will be stored in plain text.")
    CRYPTO_AVAILABLE = False

class SecureCredentialManager:
    """Secure credential storage and management"""

    def __init__(self, config_dir=None):
        self.config_dir = Path(config_dir or os.path.expanduser("~/.mt5_connector"))
        self.config_dir.mkdir(exist_ok=True)
        self.credentials_file = self.config_dir / "credentials.enc"
        self.config_file = self.config_dir / "config.json"

    def _derive_key(self, password: str, salt: bytes) -> bytes:
        """Derive encryption key from password"""
        if not CRYPTO_AVAILABLE:
            return password.encode()[:32].ljust(32, b'0')

        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
        )
        return base64.urlsafe_b64encode(kdf.derive(password.encode()))

    def _encrypt_data(self, data: str, password: str) -> bytes:
        """Encrypt data with password"""
        if not CRYPTO_AVAILABLE:
            # Simple base64 encoding if crypto not available (not secure!)
            return base64.b64encode(data.encode())

        salt = os.urandom(16)
        key = self._derive_key(password, salt)
        fernet = Fernet(key)
        encrypted = fernet.encrypt(data.encode())
        return salt + encrypted

    def _decrypt_data(self, encrypted_data: bytes, password: str) -> str:
        """Decrypt data with password"""
        if not CRYPTO_AVAILABLE:
            # Simple base64 decoding if crypto not available
            return base64.b64decode(encrypted_data).decode()

        salt = encrypted_data[:16]
        encrypted = encrypted_data[16:]
        key = self._derive_key(password, salt)
        fernet = Fernet(key)
        return fernet.decrypt(encrypted).decode()

    def save_credentials(self, login: int, password: str, server: str, master_password: str) -> bool:
        """Save encrypted credentials"""
        try:
            credentials = {
                "login": login,
                "password": password,
                "server": server,
                "saved_at": datetime.now().isoformat()
            }

            encrypted_data = self._encrypt_data(json.dumps(credentials), master_password)

            with open(self.credentials_file, 'wb') as f:
                f.write(encrypted_data)

            print("✅ Credentials saved securely")
            return True

        except Exception as e:
            print(f"❌ Failed to save credentials: {e}")
            return False

    def load_credentials(self, master_password: str) -> dict:
        """Load and decrypt credentials"""
        try:
            if not self.credentials_file.exists():
                return {}

            with open(self.credentials_file, 'rb') as f:
                encrypted_data = f.read()

            decrypted_data = self._decrypt_data(encrypted_data, master_password)
            credentials = json.loads(decrypted_data)

            print("✅ Credentials loaded successfully")
            return credentials

        except Exception as e:
            print(f"❌ Failed to load credentials: {e}")
            return {}

    def credentials_exist(self) -> bool:
        """Check if saved credentials exist"""
        return self.credentials_file.exists()

    def delete_credentials(self) -> bool:
        """Delete saved credentials"""
        try:
            if self.credentials_file.exists():
                self.credentials_file.unlink()
                print("✅ Credentials deleted")
            return True
        except Exception as e:
            print(f"❌ Failed to delete credentials: {e}")
            return False

    def save_config(self, config: dict) -> bool:
        """Save application configuration"""
        try:
            with open(self.config_file, 'w') as f:
                json.dump(config, f, indent=2)
            return True
        except Exception as e:
            print(f"❌ Failed to save config: {e}")
            return False

    def load_config(self) -> dict:
        """Load application configuration"""
        try:
            if self.config_file.exists():
                with open(self.config_file, 'r') as f:
                    return json.load(f)
            return {}
        except Exception as e:
            print(f"❌ Failed to load config: {e}")
            return {}

class MT5Connector:
    def __init__(self, web_app_url="http://localhost:3001"):
        self.web_app_url = web_app_url
        self.last_sync = None
        self.running = False
        self.credential_manager = SecureCredentialManager()
        self.history_days = 1825  # Default: 5 years
        self.fetch_all_history = False

    def set_history_days(self, days):
        """Set the number of days of history to fetch"""
        if days is None:
            self.fetch_all_history = True
            print("📅 Set to fetch ALL available history")
        else:
            self.history_days = days
            self.fetch_all_history = False
            print(f"📅 Set to fetch {days} days of history")
        self.connection_attempts = 0
        self.max_retries = 3
        self.retry_delay = 5  # seconds
        self.is_connected = False
        self.account_info_cache = None

    def validate_credentials(self, login: int, password: str, server: str) -> bool:
        """Validate MT5 credentials format"""
        if not login or login <= 0:
            print("❌ Invalid login number")
            return False

        if not password or len(password) < 4:
            print("❌ Password too short (minimum 4 characters)")
            return False

        if not server or len(server) < 3:
            print("❌ Invalid server name")
            return False

        return True

    def connect_mt5(self, login=None, password=None, server=None, retry=True):
        """Enhanced MT5 connection with retry logic and validation"""
        safe_print("🔌 Connecting to MT5...")

        # Reset connection attempts if this is a new connection attempt
        if retry:
            self.connection_attempts = 0

        while self.connection_attempts < self.max_retries:
            try:
                self.connection_attempts += 1

                if login and password and server:
                    # Validate credentials first
                    if not self.validate_credentials(login, password, server):
                        return False

                    print(f"🔐 Attempting login {self.connection_attempts}/{self.max_retries}...")
                    print(f"📊 Account: {login}")
                    print(f"🌐 Server: {server}")

                    # Connect with specific credentials
                    if not mt5.initialize(login=int(login), password=str(password), server=str(server)):
                        error_code, error_desc = mt5.last_error()
                        print(f"❌ Connection failed: {error_desc} (Code: {error_code})")

                        if self.connection_attempts < self.max_retries:
                            print(f"⏳ Retrying in {self.retry_delay} seconds...")
                            time.sleep(self.retry_delay)
                            continue
                        else:
                            print("❌ Max retry attempts reached")
                            return False
                else:
                    # Connect to already logged in terminal
                    print("🔗 Connecting to existing MT5 session...")
                    if not mt5.initialize():
                        error_code, error_desc = mt5.last_error()
                        print(f"❌ Connection failed: {error_desc} (Code: {error_code})")

                        if self.connection_attempts < self.max_retries:
                            print(f"⏳ Retrying in {self.retry_delay} seconds...")
                            time.sleep(self.retry_delay)
                            continue
                        else:
                            print("❌ Max retry attempts reached")
                            return False

                # Verify connection by getting account info
                account_info = mt5.account_info()
                if account_info is None:
                    print("❌ Connected but unable to retrieve account information")
                    mt5.shutdown()
                    if self.connection_attempts < self.max_retries:
                        print(f"⏳ Retrying in {self.retry_delay} seconds...")
                        time.sleep(self.retry_delay)
                        continue
                    else:
                        return False

                # Cache account info
                self.account_info_cache = account_info
                self.is_connected = True

                print("✅ Connected to MT5 successfully!")
                print(f"📊 Account: {account_info.login}")
                print(f"🌐 Server: {account_info.server}")
                print(f"💰 Balance: ${account_info.balance:.2f}")
                print(f"📈 Equity: ${account_info.equity:.2f}")

                return True

            except Exception as e:
                print(f"❌ Connection error: {e}")
                if self.connection_attempts < self.max_retries:
                    print(f"⏳ Retrying in {self.retry_delay} seconds...")
                    time.sleep(self.retry_delay)
                    continue
                else:
                    print("❌ Max retry attempts reached")
                    return False

        return False
    
    def get_account_info(self, use_cache=True):
        """Get account information with caching and validation"""
        if not self.is_connected:
            print("❌ Not connected to MT5")
            return None

        # Use cached info if available and requested
        if use_cache and self.account_info_cache:
            account_info = self.account_info_cache
        else:
            # Fetch fresh account info
            account_info = mt5.account_info()
            if account_info is None:
                error_code, error_desc = mt5.last_error()
                print(f"❌ Failed to get account info: {error_desc} (Code: {error_code})")
                self.is_connected = False
                return None

            # Update cache
            self.account_info_cache = account_info

        # Validate account info
        if not hasattr(account_info, 'login') or account_info.login <= 0:
            print("❌ Invalid account information received")
            return None

        return {
            "login": account_info.login,
            "server": account_info.server,
            "name": getattr(account_info, 'name', 'Unknown'),
            "company": getattr(account_info, 'company', 'Unknown'),
            "currency": getattr(account_info, 'currency', 'USD'),
            "balance": float(account_info.balance),
            "equity": float(account_info.equity),
            "margin": float(getattr(account_info, 'margin', 0)),
            "freeMargin": float(getattr(account_info, 'margin_free', 0)),
            "marginLevel": float(getattr(account_info, 'margin_level', 0)),
            "connected": True,
            "trade_allowed": getattr(account_info, 'trade_allowed', True),
            "trade_expert": getattr(account_info, 'trade_expert', True),
            "leverage": getattr(account_info, 'leverage', 1),
            "last_updated": datetime.now().isoformat()
        }

    def check_connection_health(self):
        """Check if MT5 connection is still healthy"""
        try:
            # Try to get account info to verify connection
            account_info = mt5.account_info()
            if account_info is None:
                self.is_connected = False
                return False

            # Update cache with fresh data
            self.account_info_cache = account_info
            return True

        except Exception as e:
            print(f"❌ Connection health check failed: {e}")
            self.is_connected = False
            return False
    
    def get_positions(self):
        """Get current open positions"""
        positions = mt5.positions_get()
        if positions is None:
            return []
        
        result = []
        for pos in positions:
            result.append({
                "ticket": pos.ticket,
                "symbol": pos.symbol,
                "type": "buy" if pos.type == mt5.POSITION_TYPE_BUY else "sell",
                "volume": pos.volume,
                "openPrice": pos.price_open,
                "currentPrice": pos.price_current,
                "sl": pos.sl,
                "tp": pos.tp,
                "profit": pos.profit,
                "swap": pos.swap,
                "commission": 0,  # Not available in position info
                "openTime": datetime.fromtimestamp(pos.time).isoformat(),
                "comment": pos.comment
            })
        
        return result
    
    def get_trade_history(self, days=None):
        """Get trade history for the last N days or all available history"""
        # Use instance settings if no days specified
        if days is None:
            days = self.history_days

        if self.fetch_all_history:
            print("📅 Fetching ALL available trade history...")
            # Try to get all available history without date range
            deals = mt5.history_deals_get()
            if deals is None:
                print("❌ No deals found when fetching all history")
                return []
        else:
            # Get deals from the last N days
            from_date = datetime.now() - timedelta(days=days)
            to_date = datetime.now()

            print(f"📅 Fetching trade history from {from_date.strftime('%Y-%m-%d')} to {to_date.strftime('%Y-%m-%d')}")
            print(f"🔍 Requesting {days} days of history...")

            deals = mt5.history_deals_get(from_date, to_date)
            if deals is None:
                print("❌ No deals found with date range, trying to get all available history...")
                # Fallback: Try without date range to get all available history
                deals = mt5.history_deals_get()
                if deals is None:
                    print("❌ Still no deals found")
                    return []

        print(f"📊 Retrieved {len(deals)} deals from MT5")

        # Debug: Show date range of retrieved deals
        if len(deals) > 0:
            deal_dates = [datetime.fromtimestamp(deal.time) for deal in deals]
            earliest = min(deal_dates)
            latest = max(deal_dates)
            print(f"📅 Deal date range: {earliest.strftime('%Y-%m-%d')} to {latest.strftime('%Y-%m-%d')}")
            print(f"📊 Total deals spanning {(latest - earliest).days} days")
        else:
            print("⚠️ No deals to analyze")

        # Filter out non-trading deals (deposits, withdrawals, etc.)
        trading_deals = [deal for deal in deals if deal.type in [mt5.DEAL_TYPE_BUY, mt5.DEAL_TYPE_SELL] and deal.symbol]
        print(f"📈 Found {len(trading_deals)} trading deals")

        # Group deals by position ID instead of order ID for better matching
        positions = {}

        for deal in trading_deals:
            position_id = deal.position_id

            if position_id not in positions:
                positions[position_id] = {
                    "id": f"mt5-{position_id}",
                    "user_id": "current-user",
                    "symbol": deal.symbol,
                    "deals": []
                }

            positions[position_id]["deals"].append({
                "ticket": deal.ticket,
                "order": deal.order,
                "price": deal.price,
                "volume": deal.volume,
                "time": datetime.fromtimestamp(deal.time).isoformat(),
                "type": deal.type,
                "entry": deal.entry,
                "profit": deal.profit,
                "commission": deal.commission,
                "swap": deal.swap
            })
        
        # Convert to final trade format
        result = []
        print(f"🔍 Processing {len(positions)} unique positions...")

        for position_id, position in positions.items():
            deals = position["deals"]
            print(f"📋 Position {position_id}: {len(deals)} deals")

            if len(deals) >= 2:  # Complete trade (entry + exit)
                # Sort deals by time to get entry and exit
                deals.sort(key=lambda x: x["time"])
                entry_deal = deals[0]  # First deal is entry
                exit_deal = deals[-1]  # Last deal is exit

                # Calculate total P&L, commission, and swap
                total_pnl = sum(d["profit"] for d in deals)
                total_commission = sum(d["commission"] for d in deals)
                total_swap = sum(d["swap"] for d in deals)

                # Determine trade type from entry deal
                trade_type = "buy" if entry_deal["type"] == mt5.DEAL_TYPE_BUY else "sell"

                print(f"  ✅ Complete trade: {trade_type} {position['symbol']} P&L: {total_pnl}")

                result.append({
                    "id": position["id"],
                    "user_id": position["user_id"],
                    "symbol": position["symbol"],
                    "trade_type": trade_type,
                    "entry_price": entry_deal["price"],
                    "exit_price": exit_deal["price"],
                    "lot_size": entry_deal["volume"],
                    "entry_date": entry_deal["time"],
                    "exit_date": exit_deal["time"],
                    "status": "win" if total_pnl > 0 else "loss" if total_pnl < 0 else "breakeven",
                    "pnl": total_pnl,
                    "commission": total_commission,
                    "swap": total_swap,
                    "notes": f"MT5 Position #{position_id}",
                    "tags": ["mt5-sync"],
                    "created_at": datetime.now().isoformat(),
                    "updated_at": datetime.now().isoformat()
                })
            else:
                print(f"  ⚠️ Incomplete position: only {len(deals)} deals")
        
        return result
    
    def sync_to_web_app(self):
        """Enhanced sync with connection validation and error handling"""
        try:
            print("🔄 Syncing data to web application...")

            # Check connection health first
            if not self.check_connection_health():
                print("❌ MT5 connection lost. Attempting to reconnect...")
                # Could implement auto-reconnect here if credentials are saved
                return False

            # Get all data with error handling
            account = self.get_account_info(use_cache=False)  # Get fresh data for sync
            if not account:
                print("❌ Failed to get account information")
                return False

            positions = self.get_positions()
            history = self.get_trade_history()

            print(f"📈 Found {len(positions)} open positions")
            print(f"📊 Processed {len(history)} complete trades")

            # Validate data before sending
            if account["login"] <= 0:
                print("❌ Invalid account data")
                return False

            # Prepare data with additional metadata
            data = {
                "account": account,
                "positions": positions,
                "history": history,
                "timestamp": datetime.now().isoformat(),
                "sync_version": "2.0",
                "connector_info": {
                    "version": "Enhanced MT5 Connector v2.0",
                    "connection_attempts": self.connection_attempts,
                    "last_health_check": datetime.now().isoformat()
                }
            }

            # Send to web app with enhanced error handling
            print(f"📤 Sending data to {self.web_app_url}/api/mt5/sync")
            response = requests.post(
                f"{self.web_app_url}/api/mt5/sync",
                json=data,
                timeout=15,
                headers={
                    "Content-Type": "application/json",
                    "User-Agent": "MT5-Connector-Enhanced/2.0"
                }
            )

            if response.status_code == 200:
                result = response.json()
                print(f"✅ Sync successful!")
                print(f"📊 Sent: {len(history)} trades, {len(positions)} positions")
                print(f"💰 Account balance: ${account['balance']:.2f}")
                self.last_sync = datetime.now()
                return True
            else:
                print(f"❌ Sync failed: HTTP {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"📝 Error details: {error_data.get('message', 'Unknown error')}")
                except:
                    print(f"📝 Response: {response.text[:200]}...")
                return False

        except requests.exceptions.Timeout:
            print("❌ Sync timeout - web application not responding")
            return False
        except requests.exceptions.ConnectionError:
            print("❌ Connection error - check if web application is running")
            return False
        except Exception as e:
            print(f"❌ Sync error: {e}")
            return False
    
    def start_auto_sync(self, interval_seconds=300):
        """Start automatic synchronization"""
        print(f"🚀 Starting auto-sync every {interval_seconds} seconds...")
        self.running = True
        
        # Initial sync
        self.sync_to_web_app()
        
        try:
            while self.running:
                time.sleep(interval_seconds)
                if self.running:
                    self.sync_to_web_app()
        except KeyboardInterrupt:
            print("\n⏹️ Stopping auto-sync...")
            self.running = False
    
    def stop(self):
        """Stop the connector"""
        self.running = False
        mt5.shutdown()
        print("🛑 MT5 Connector stopped")

class MT5ConnectorGUI:
    def __init__(self):
        self.connector = MT5Connector()
        self.sync_thread = None
        self.is_syncing = False

        # Create main window
        self.root = tk.Tk()
        self.root.title("MT5 Trade Connector")
        self.root.geometry("600x500")
        self.root.resizable(True, True)

        self.setup_ui()

    def setup_ui(self):
        # Main frame
        main_frame = ttk.Frame(self.root, padding="10")
        main_frame.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        # Title
        title_label = ttk.Label(main_frame, text="🔌 MT5 Trade Connector", font=("Arial", 16, "bold"))
        title_label.grid(row=0, column=0, columnspan=2, pady=(0, 10))

        subtitle_label = ttk.Label(main_frame, text="Connect your MT5 account without Expert Advisor", font=("Arial", 10))
        subtitle_label.grid(row=1, column=0, columnspan=2, pady=(0, 20))

        # Connection status frame
        status_frame = ttk.LabelFrame(main_frame, text="Connection Status", padding="10")
        status_frame.grid(row=2, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=(0, 10))

        self.status_label = ttk.Label(status_frame, text="❌ Not Connected", font=("Arial", 12))
        self.status_label.grid(row=0, column=0, sticky=tk.W)

        self.account_info = ttk.Label(status_frame, text="", font=("Arial", 10))
        self.account_info.grid(row=1, column=0, sticky=tk.W)

        # Buttons frame
        buttons_frame = ttk.Frame(main_frame)
        buttons_frame.grid(row=3, column=0, columnspan=2, pady=10)

        self.connect_btn = ttk.Button(buttons_frame, text="Connect to MT5", command=self.connect_mt5)
        self.connect_btn.grid(row=0, column=0, padx=(0, 10))

        self.sync_btn = ttk.Button(buttons_frame, text="Start Auto-Sync", command=self.toggle_sync, state="disabled")
        self.sync_btn.grid(row=0, column=1, padx=(0, 10))

        self.manual_sync_btn = ttk.Button(buttons_frame, text="Sync Now", command=self.manual_sync, state="disabled")
        self.manual_sync_btn.grid(row=0, column=2)

        # Settings frame
        settings_frame = ttk.LabelFrame(main_frame, text="Settings", padding="10")
        settings_frame.grid(row=4, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=10)

        ttk.Label(settings_frame, text="Web App URL:").grid(row=0, column=0, sticky=tk.W)
        self.url_entry = ttk.Entry(settings_frame, width=40)
        self.url_entry.insert(0, "http://localhost:3001")
        self.url_entry.grid(row=0, column=1, padx=(10, 0))

        ttk.Label(settings_frame, text="Sync Interval (seconds):").grid(row=1, column=0, sticky=tk.W, pady=(10, 0))
        self.interval_entry = ttk.Entry(settings_frame, width=10)
        self.interval_entry.insert(0, "60")
        self.interval_entry.grid(row=1, column=1, padx=(10, 0), sticky=tk.W, pady=(10, 0))

        # Log frame
        log_frame = ttk.LabelFrame(main_frame, text="Activity Log", padding="10")
        log_frame.grid(row=5, column=0, columnspan=2, sticky=(tk.W, tk.E, tk.N, tk.S), pady=10)

        self.log_text = scrolledtext.ScrolledText(log_frame, height=10, width=70)
        self.log_text.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        # Configure grid weights
        self.root.columnconfigure(0, weight=1)
        self.root.rowconfigure(0, weight=1)
        main_frame.columnconfigure(1, weight=1)
        main_frame.rowconfigure(5, weight=1)
        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(0, weight=1)

        self.log("🚀 MT5 Trade Connector started")
        self.log("📋 Click 'Connect to MT5' to begin")

    def log(self, message):
        """Add message to log"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        self.log_text.insert(tk.END, f"[{timestamp}] {message}\n")
        self.log_text.see(tk.END)
        self.root.update()

    def connect_mt5(self):
        """Connect to MT5"""
        self.log("🔌 Connecting to MT5...")

        if self.connector.connect_mt5():
            self.status_label.config(text="✅ Connected to MT5")

            # Get account info
            account = self.connector.get_account_info()
            if account:
                info_text = f"Account: {account['login']} | Server: {account['server']} | Balance: ${account['balance']:.2f}"
                self.account_info.config(text=info_text)
                self.log(f"📊 {info_text}")

            # Enable sync buttons
            self.sync_btn.config(state="normal")
            self.manual_sync_btn.config(state="normal")
            self.connect_btn.config(text="Disconnect", command=self.disconnect_mt5)

            self.log("✅ Connected successfully!")
        else:
            self.status_label.config(text="❌ Connection Failed")
            self.log("❌ Failed to connect. Make sure MT5 is running and logged in.")
            messagebox.showerror("Connection Error", "Failed to connect to MT5.\n\nMake sure:\n• MT5 is running\n• You are logged in\n• No other applications are using MT5")

    def disconnect_mt5(self):
        """Disconnect from MT5"""
        if self.is_syncing:
            self.toggle_sync()

        self.connector.stop()
        self.status_label.config(text="❌ Disconnected")
        self.account_info.config(text="")
        self.sync_btn.config(state="disabled", text="Start Auto-Sync")
        self.manual_sync_btn.config(state="disabled")
        self.connect_btn.config(text="Connect to MT5", command=self.connect_mt5)
        self.log("🛑 Disconnected from MT5")

    def toggle_sync(self):
        """Toggle auto-sync"""
        if not self.is_syncing:
            # Start auto-sync
            self.is_syncing = True
            self.sync_btn.config(text="Stop Auto-Sync")

            # Update connector URL
            self.connector.web_app_url = self.url_entry.get()

            # Start sync thread
            interval = int(self.interval_entry.get())
            self.sync_thread = threading.Thread(target=self.auto_sync_worker, args=(interval,), daemon=True)
            self.sync_thread.start()

            self.log(f"🔄 Auto-sync started (every {interval} seconds)")
        else:
            # Stop auto-sync
            self.is_syncing = False
            self.sync_btn.config(text="Start Auto-Sync")
            self.log("⏹️ Auto-sync stopped")

    def auto_sync_worker(self, interval):
        """Auto-sync worker thread"""
        while self.is_syncing:
            try:
                if self.connector.sync_to_web_app():
                    self.log("✅ Sync successful")
                else:
                    self.log("❌ Sync failed")
            except Exception as e:
                self.log(f"❌ Sync error: {e}")

            # Wait for interval
            for _ in range(interval):
                if not self.is_syncing:
                    break
                time.sleep(1)

    def manual_sync(self):
        """Manual sync"""
        self.log("🔄 Manual sync started...")
        self.connector.web_app_url = self.url_entry.get()

        def sync_worker():
            try:
                if self.connector.sync_to_web_app():
                    self.log("✅ Manual sync successful")
                else:
                    self.log("❌ Manual sync failed")
            except Exception as e:
                self.log(f"❌ Manual sync error: {e}")

        threading.Thread(target=sync_worker, daemon=True).start()

    def run(self):
        """Run the GUI"""
        try:
            self.root.mainloop()
        except KeyboardInterrupt:
            pass
        finally:
            if self.is_syncing:
                self.is_syncing = False
            self.connector.stop()

def main():
    """Main function"""
    import argparse

    parser = argparse.ArgumentParser(description='MT5 Trade Connector')
    parser.add_argument('--console', action='store_true', help='Run in console mode')
    parser.add_argument('--history-days', type=int, default=1825, help='Number of days of history to fetch (default: 1825 = 5 years)')
    parser.add_argument('--sync-interval', type=int, default=60, help='Sync interval in seconds (default: 60)')
    parser.add_argument('--full-history', action='store_true', help='Fetch all available history (ignores --history-days)')

    args = parser.parse_args()

    # Check if we should run GUI or console
    if args.console:
        # Console mode
        safe_print("🔌 MT5 Trade Connector Starting...")
        safe_print("📋 This script connects directly to your MT5 terminal")
        safe_print("🚫 No Expert Advisor required!")
        if args.full_history:
            safe_print("📅 Fetching ALL available history")
        else:
            safe_print(f"📅 Fetching {args.history_days} days of history")
        safe_print("-" * 50)

        connector = MT5Connector()

        # Set history days if specified
        if hasattr(connector, 'set_history_days'):
            connector.set_history_days(args.history_days if not args.full_history else None)

        # Connect to MT5 (will use currently logged in account)
        if not connector.connect_mt5():
            safe_print("❌ Failed to connect to MT5. Make sure MT5 is running and logged in.")
            return

        # Show account info
        account = connector.get_account_info()
        if account:
            safe_print(f"📊 Account: {account['login']} on {account['server']}")
            safe_print(f"💰 Balance: ${account['balance']:.2f}")
            safe_print(f"📈 Equity: ${account['equity']:.2f}")

        # Start auto-sync
        try:
            connector.start_auto_sync(interval_seconds=args.sync_interval)
        except KeyboardInterrupt:
            pass
        finally:
            connector.stop()
    else:
        # GUI mode
        app = MT5ConnectorGUI()
        app.run()

if __name__ == "__main__":
    main()

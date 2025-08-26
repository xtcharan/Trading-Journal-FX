#!/usr/bin/env python3
"""
Enhanced MT5 Authentication GUI
Secure login interface with credential management
"""

import tkinter as tk
from tkinter import ttk, messagebox, simpledialog
import threading
from datetime import datetime
import sys
import os

# Import the enhanced connector
from mt5_connector import MT5Connector, SecureCredentialManager

class MT5AuthenticationGUI:
    def __init__(self):
        self.connector = MT5Connector()
        self.credential_manager = SecureCredentialManager()
        self.sync_thread = None
        self.is_syncing = False
        self.master_password = None

        # Create main window
        self.root = tk.Tk()
        self.root.title("🔐 MT5 Secure Authentication")
        self.root.geometry("500x600")
        self.root.resizable(True, True)
        
        # Set window icon and styling
        self.setup_styling()
        self.setup_ui()
        
        # Check for saved credentials
        self.check_saved_credentials()

    def setup_styling(self):
        """Setup modern styling for the GUI"""
        style = ttk.Style()
        
        # Configure styles
        style.configure('Title.TLabel', font=('Arial', 16, 'bold'))
        style.configure('Subtitle.TLabel', font=('Arial', 10))
        style.configure('Success.TLabel', foreground='green', font=('Arial', 10, 'bold'))
        style.configure('Error.TLabel', foreground='red', font=('Arial', 10, 'bold'))
        style.configure('Warning.TLabel', foreground='orange', font=('Arial', 10, 'bold'))

    def setup_ui(self):
        """Setup the user interface"""
        # Main frame with padding
        main_frame = ttk.Frame(self.root, padding="20")
        main_frame.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        # Title section
        title_label = ttk.Label(main_frame, text="🔐 MT5 Secure Login", style='Title.TLabel')
        title_label.grid(row=0, column=0, columnspan=2, pady=(0, 5))

        subtitle_label = ttk.Label(main_frame, text="Enhanced security with encrypted credential storage", style='Subtitle.TLabel')
        subtitle_label.grid(row=1, column=0, columnspan=2, pady=(0, 20))

        # Connection status frame
        self.setup_status_frame(main_frame, row=2)
        
        # Authentication frame
        self.setup_auth_frame(main_frame, row=3)
        
        # Control buttons frame
        self.setup_control_frame(main_frame, row=4)
        
        # Settings frame
        self.setup_settings_frame(main_frame, row=5)
        
        # Activity log frame
        self.setup_log_frame(main_frame, row=6)

        # Configure grid weights
        self.root.columnconfigure(0, weight=1)
        self.root.rowconfigure(0, weight=1)
        main_frame.columnconfigure(1, weight=1)
        main_frame.rowconfigure(6, weight=1)

        self.log("🚀 MT5 Secure Authentication started")

    def setup_status_frame(self, parent, row):
        """Setup connection status display"""
        status_frame = ttk.LabelFrame(parent, text="Connection Status", padding="10")
        status_frame.grid(row=row, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=(0, 10))

        self.status_label = ttk.Label(status_frame, text="❌ Not Connected", font=('Arial', 12))
        self.status_label.grid(row=0, column=0, sticky=tk.W)

        self.account_info = ttk.Label(status_frame, text="", font=('Arial', 10))
        self.account_info.grid(row=1, column=0, sticky=tk.W)

        self.security_info = ttk.Label(status_frame, text="", font=('Arial', 9), foreground='blue')
        self.security_info.grid(row=2, column=0, sticky=tk.W)

    def setup_auth_frame(self, parent, row):
        """Setup authentication form"""
        auth_frame = ttk.LabelFrame(parent, text="MT5 Login Credentials", padding="10")
        auth_frame.grid(row=row, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=(0, 10))

        # Login field
        ttk.Label(auth_frame, text="Login:").grid(row=0, column=0, sticky=tk.W, pady=(0, 5))
        self.login_entry = ttk.Entry(auth_frame, width=20)
        self.login_entry.grid(row=0, column=1, sticky=(tk.W, tk.E), pady=(0, 5))

        # Password field
        ttk.Label(auth_frame, text="Password:").grid(row=1, column=0, sticky=tk.W, pady=(0, 5))
        self.password_entry = ttk.Entry(auth_frame, width=20, show="*")
        self.password_entry.grid(row=1, column=1, sticky=(tk.W, tk.E), pady=(0, 5))

        # Server field
        ttk.Label(auth_frame, text="Server:").grid(row=2, column=0, sticky=tk.W, pady=(0, 5))
        self.server_entry = ttk.Entry(auth_frame, width=30)
        self.server_entry.grid(row=2, column=1, sticky=(tk.W, tk.E), pady=(0, 5))

        # Save credentials checkbox
        self.save_credentials_var = tk.BooleanVar()
        self.save_checkbox = ttk.Checkbutton(
            auth_frame, 
            text="Save credentials securely", 
            variable=self.save_credentials_var
        )
        self.save_checkbox.grid(row=3, column=0, columnspan=2, sticky=tk.W, pady=(10, 0))

        auth_frame.columnconfigure(1, weight=1)

    def setup_control_frame(self, parent, row):
        """Setup control buttons"""
        control_frame = ttk.Frame(parent)
        control_frame.grid(row=row, column=0, columnspan=2, pady=10)

        self.connect_btn = ttk.Button(control_frame, text="🔐 Secure Connect", command=self.secure_connect)
        self.connect_btn.grid(row=0, column=0, padx=(0, 10))

        self.disconnect_btn = ttk.Button(control_frame, text="🔌 Disconnect", command=self.disconnect_mt5, state="disabled")
        self.disconnect_btn.grid(row=0, column=1, padx=(0, 10))

        self.load_btn = ttk.Button(control_frame, text="📂 Load Saved", command=self.load_saved_credentials)
        self.load_btn.grid(row=0, column=2, padx=(0, 10))

        self.delete_btn = ttk.Button(control_frame, text="🗑️ Delete Saved", command=self.delete_saved_credentials)
        self.delete_btn.grid(row=0, column=3)

    def setup_settings_frame(self, parent, row):
        """Setup sync settings"""
        settings_frame = ttk.LabelFrame(parent, text="Sync Settings", padding="10")
        settings_frame.grid(row=row, column=0, columnspan=2, sticky=(tk.W, tk.E), pady=10)

        # Web app URL
        ttk.Label(settings_frame, text="Web App URL:").grid(row=0, column=0, sticky=tk.W)
        self.url_entry = ttk.Entry(settings_frame, width=40)
        self.url_entry.insert(0, "http://localhost:3002")
        self.url_entry.grid(row=0, column=1, padx=(10, 0), sticky=(tk.W, tk.E))

        # Sync interval
        ttk.Label(settings_frame, text="Sync Interval (seconds):").grid(row=1, column=0, sticky=tk.W, pady=(10, 0))
        self.interval_entry = ttk.Entry(settings_frame, width=10)
        self.interval_entry.insert(0, "60")
        self.interval_entry.grid(row=1, column=1, padx=(10, 0), sticky=tk.W, pady=(10, 0))

        # Sync controls
        sync_control_frame = ttk.Frame(settings_frame)
        sync_control_frame.grid(row=2, column=0, columnspan=2, pady=(10, 0))

        self.sync_btn = ttk.Button(sync_control_frame, text="🔄 Start Auto-Sync", command=self.toggle_sync, state="disabled")
        self.sync_btn.grid(row=0, column=0, padx=(0, 10))

        self.manual_sync_btn = ttk.Button(sync_control_frame, text="⚡ Sync Now", command=self.manual_sync, state="disabled")
        self.manual_sync_btn.grid(row=0, column=1)

        settings_frame.columnconfigure(1, weight=1)

    def setup_log_frame(self, parent, row):
        """Setup activity log"""
        log_frame = ttk.LabelFrame(parent, text="Activity Log", padding="10")
        log_frame.grid(row=row, column=0, columnspan=2, sticky=(tk.W, tk.E, tk.N, tk.S), pady=10)

        # Create text widget with scrollbar
        log_container = ttk.Frame(log_frame)
        log_container.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))

        self.log_text = tk.Text(log_container, height=8, width=60, wrap=tk.WORD)
        scrollbar = ttk.Scrollbar(log_container, orient=tk.VERTICAL, command=self.log_text.yview)
        self.log_text.configure(yscrollcommand=scrollbar.set)

        self.log_text.grid(row=0, column=0, sticky=(tk.W, tk.E, tk.N, tk.S))
        scrollbar.grid(row=0, column=1, sticky=(tk.N, tk.S))

        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(0, weight=1)
        log_container.columnconfigure(0, weight=1)
        log_container.rowconfigure(0, weight=1)

    def check_saved_credentials(self):
        """Check if saved credentials exist"""
        if self.credential_manager.credentials_exist():
            self.security_info.config(text="🔒 Encrypted credentials found", foreground='blue')
            self.load_btn.config(state="normal")
            self.delete_btn.config(state="normal")
        else:
            self.security_info.config(text="🔓 No saved credentials", foreground='gray')
            self.load_btn.config(state="disabled")
            self.delete_btn.config(state="disabled")

    def log(self, message):
        """Add message to activity log"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        self.log_text.insert(tk.END, f"[{timestamp}] {message}\n")
        self.log_text.see(tk.END)
        self.root.update()

    def get_master_password(self, for_save=False):
        """Get master password from user"""
        title = "Set Master Password" if for_save else "Enter Master Password"
        prompt = "Create a master password to encrypt your credentials:" if for_save else "Enter your master password:"
        
        password = simpledialog.askstring(title, prompt, show='*')
        
        if for_save and password:
            # Confirm password for new saves
            confirm = simpledialog.askstring("Confirm Password", "Confirm your master password:", show='*')
            if password != confirm:
                messagebox.showerror("Error", "Passwords do not match!")
                return None
                
        return password

    def secure_connect(self):
        """Secure connection with credential validation"""
        try:
            # Get credentials from form
            login = self.login_entry.get().strip()
            password = self.password_entry.get().strip()
            server = self.server_entry.get().strip()

            if not login or not password or not server:
                messagebox.showerror("Error", "Please fill in all fields")
                return

            # Validate login is numeric
            try:
                login_num = int(login)
            except ValueError:
                messagebox.showerror("Error", "Login must be a number")
                return

            self.log("🔐 Starting secure connection...")
            
            # Attempt connection
            if self.connector.connect_mt5(login_num, password, server):
                self.status_label.config(text="✅ Connected Securely")
                
                # Get and display account info
                account = self.connector.get_account_info()
                if account:
                    info_text = f"Account: {account['login']} | Server: {account['server']} | Balance: ${account['balance']:.2f}"
                    self.account_info.config(text=info_text)
                    self.log(f"📊 {info_text}")

                # Save credentials if requested
                if self.save_credentials_var.get():
                    master_password = self.get_master_password(for_save=True)
                    if master_password:
                        if self.credential_manager.save_credentials(login_num, password, server, master_password):
                            self.log("🔒 Credentials saved securely")
                            self.check_saved_credentials()
                        else:
                            self.log("❌ Failed to save credentials")

                # Enable sync controls
                self.sync_btn.config(state="normal")
                self.manual_sync_btn.config(state="normal")
                self.disconnect_btn.config(state="normal")
                self.connect_btn.config(state="disabled")

                self.log("✅ Connection successful!")
                
            else:
                self.status_label.config(text="❌ Connection Failed")
                self.log("❌ Connection failed - check credentials and MT5 status")
                messagebox.showerror("Connection Error", 
                    "Failed to connect to MT5.\n\n"
                    "Please check:\n"
                    "• MT5 is running\n"
                    "• Credentials are correct\n"
                    "• Server name is correct\n"
                    "• Internet connection is stable")

        except Exception as e:
            self.log(f"❌ Connection error: {e}")
            messagebox.showerror("Error", f"Connection error: {e}")

    def load_saved_credentials(self):
        """Load saved credentials"""
        try:
            master_password = self.get_master_password(for_save=False)
            if not master_password:
                return

            credentials = self.credential_manager.load_credentials(master_password)
            if credentials:
                self.login_entry.delete(0, tk.END)
                self.login_entry.insert(0, str(credentials.get('login', '')))
                
                self.password_entry.delete(0, tk.END)
                self.password_entry.insert(0, credentials.get('password', ''))
                
                self.server_entry.delete(0, tk.END)
                self.server_entry.insert(0, credentials.get('server', ''))
                
                self.log("📂 Credentials loaded successfully")
                messagebox.showinfo("Success", "Credentials loaded successfully!")
            else:
                self.log("❌ Failed to load credentials")
                messagebox.showerror("Error", "Failed to load credentials. Check your master password.")
                
        except Exception as e:
            self.log(f"❌ Load error: {e}")
            messagebox.showerror("Error", f"Failed to load credentials: {e}")

    def delete_saved_credentials(self):
        """Delete saved credentials"""
        if messagebox.askyesno("Confirm Delete", "Are you sure you want to delete saved credentials?"):
            if self.credential_manager.delete_credentials():
                self.log("🗑️ Saved credentials deleted")
                self.check_saved_credentials()
                messagebox.showinfo("Success", "Saved credentials deleted successfully!")

    def disconnect_mt5(self):
        """Disconnect from MT5"""
        if self.is_syncing:
            self.toggle_sync()

        self.connector.stop()
        self.status_label.config(text="❌ Disconnected")
        self.account_info.config(text="")
        self.security_info.config(text="🔓 Connection closed", foreground='gray')
        
        # Reset button states
        self.sync_btn.config(state="disabled", text="🔄 Start Auto-Sync")
        self.manual_sync_btn.config(state="disabled")
        self.disconnect_btn.config(state="disabled")
        self.connect_btn.config(state="normal")
        
        self.log("🛑 Disconnected from MT5")

    def toggle_sync(self):
        """Toggle auto-sync"""
        if not self.is_syncing:
            # Start auto-sync
            self.is_syncing = True
            self.sync_btn.config(text="⏹️ Stop Auto-Sync")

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
            self.sync_btn.config(text="🔄 Start Auto-Sync")
            self.log("⏹️ Auto-sync stopped")

    def auto_sync_worker(self, interval):
        """Auto-sync worker thread"""
        while self.is_syncing:
            try:
                if self.connector.sync_to_web_app():
                    self.log("✅ Auto-sync successful")
                else:
                    self.log("❌ Auto-sync failed")
            except Exception as e:
                self.log(f"❌ Auto-sync error: {e}")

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
    """Main function for the authentication GUI"""
    app = MT5AuthenticationGUI()
    app.run()

if __name__ == "__main__":
    main()

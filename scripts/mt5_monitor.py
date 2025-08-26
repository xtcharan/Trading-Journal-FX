#!/usr/bin/env python3
"""
MT5 Connection Monitor
Real-time connection monitoring and automatic reconnection
"""

import time
import threading
from datetime import datetime, timedelta
import logging
from typing import Optional, Callable
import MetaTrader5 as mt5

class MT5ConnectionMonitor:
    """Monitor MT5 connection health and handle automatic reconnection"""
    
    def __init__(self, connector, check_interval=30, max_reconnect_attempts=5):
        self.connector = connector
        self.check_interval = check_interval  # seconds
        self.max_reconnect_attempts = max_reconnect_attempts
        self.is_monitoring = False
        self.monitor_thread = None
        self.last_check = None
        self.consecutive_failures = 0
        self.reconnect_attempts = 0
        self.callbacks = {
            'on_disconnect': [],
            'on_reconnect': [],
            'on_health_check': [],
            'on_error': []
        }
        
        # Setup logging
        self.logger = logging.getLogger('MT5Monitor')
        self.logger.setLevel(logging.INFO)
        
        # Connection statistics
        self.stats = {
            'total_checks': 0,
            'failed_checks': 0,
            'reconnections': 0,
            'uptime_start': None,
            'last_disconnect': None,
            'last_reconnect': None
        }
    
    def add_callback(self, event: str, callback: Callable):
        """Add callback for monitoring events"""
        if event in self.callbacks:
            self.callbacks[event].append(callback)
    
    def remove_callback(self, event: str, callback: Callable):
        """Remove callback for monitoring events"""
        if event in self.callbacks and callback in self.callbacks[event]:
            self.callbacks[event].remove(callback)
    
    def _trigger_callbacks(self, event: str, *args, **kwargs):
        """Trigger all callbacks for an event"""
        for callback in self.callbacks.get(event, []):
            try:
                callback(*args, **kwargs)
            except Exception as e:
                self.logger.error(f"Callback error for {event}: {e}")
    
    def start_monitoring(self):
        """Start connection monitoring"""
        if self.is_monitoring:
            self.logger.warning("Monitoring already started")
            return
        
        self.is_monitoring = True
        self.stats['uptime_start'] = datetime.now()
        self.monitor_thread = threading.Thread(target=self._monitor_loop, daemon=True)
        self.monitor_thread.start()
        
        self.logger.info(f"Connection monitoring started (interval: {self.check_interval}s)")
        self._trigger_callbacks('on_health_check', 'monitoring_started', True)
    
    def stop_monitoring(self):
        """Stop connection monitoring"""
        self.is_monitoring = False
        if self.monitor_thread:
            self.monitor_thread.join(timeout=5)
        
        self.logger.info("Connection monitoring stopped")
        self._trigger_callbacks('on_health_check', 'monitoring_stopped', True)
    
    def _monitor_loop(self):
        """Main monitoring loop"""
        while self.is_monitoring:
            try:
                self._perform_health_check()
                time.sleep(self.check_interval)
            except Exception as e:
                self.logger.error(f"Monitor loop error: {e}")
                self._trigger_callbacks('on_error', 'monitor_loop_error', str(e))
                time.sleep(5)  # Short delay before retrying
    
    def _perform_health_check(self):
        """Perform connection health check"""
        self.last_check = datetime.now()
        self.stats['total_checks'] += 1
        
        try:
            # Check if MT5 is initialized
            if not mt5.terminal_info():
                raise Exception("MT5 terminal not accessible")
            
            # Try to get account info
            account_info = mt5.account_info()
            if account_info is None:
                raise Exception("Cannot retrieve account information")
            
            # Check if account is connected
            if not getattr(account_info, 'trade_allowed', True):
                self.logger.warning("Trading not allowed on account")
            
            # Reset failure counter on successful check
            if self.consecutive_failures > 0:
                self.logger.info(f"Connection restored after {self.consecutive_failures} failures")
                self.consecutive_failures = 0
                self.reconnect_attempts = 0
                self.stats['last_reconnect'] = datetime.now()
                self._trigger_callbacks('on_reconnect', account_info)
            
            # Update connector status
            if hasattr(self.connector, 'is_connected'):
                self.connector.is_connected = True
                self.connector.account_info_cache = account_info
            
            self._trigger_callbacks('on_health_check', 'success', account_info)
            
        except Exception as e:
            self._handle_connection_failure(str(e))
    
    def _handle_connection_failure(self, error_message: str):
        """Handle connection failure"""
        self.consecutive_failures += 1
        self.stats['failed_checks'] += 1
        
        self.logger.warning(f"Health check failed ({self.consecutive_failures}): {error_message}")
        
        # Update connector status
        if hasattr(self.connector, 'is_connected'):
            self.connector.is_connected = False
        
        # Trigger disconnect callback on first failure
        if self.consecutive_failures == 1:
            self.stats['last_disconnect'] = datetime.now()
            self._trigger_callbacks('on_disconnect', error_message)
        
        # Attempt reconnection if enabled
        if self.consecutive_failures >= 3 and self.reconnect_attempts < self.max_reconnect_attempts:
            self._attempt_reconnection()
        
        self._trigger_callbacks('on_health_check', 'failure', error_message)
    
    def _attempt_reconnection(self):
        """Attempt to reconnect to MT5"""
        self.reconnect_attempts += 1
        self.stats['reconnections'] += 1
        
        self.logger.info(f"Attempting reconnection {self.reconnect_attempts}/{self.max_reconnect_attempts}")
        
        try:
            # Try to reinitialize MT5
            mt5.shutdown()
            time.sleep(2)
            
            # Check if connector has saved credentials
            if hasattr(self.connector, 'credential_manager'):
                # Could implement auto-reconnect with saved credentials here
                self.logger.info("Auto-reconnect with saved credentials not implemented yet")
            else:
                # Try to reconnect to existing session
                if mt5.initialize():
                    self.logger.info("Reconnection successful")
                    self.consecutive_failures = 0
                    return True
                else:
                    error_code, error_desc = mt5.last_error()
                    self.logger.error(f"Reconnection failed: {error_desc} (Code: {error_code})")
            
        except Exception as e:
            self.logger.error(f"Reconnection error: {e}")
            self._trigger_callbacks('on_error', 'reconnection_error', str(e))
        
        return False
    
    def get_connection_stats(self) -> dict:
        """Get connection statistics"""
        uptime = None
        if self.stats['uptime_start']:
            uptime = datetime.now() - self.stats['uptime_start']
        
        return {
            'is_monitoring': self.is_monitoring,
            'last_check': self.last_check.isoformat() if self.last_check else None,
            'consecutive_failures': self.consecutive_failures,
            'reconnect_attempts': self.reconnect_attempts,
            'total_checks': self.stats['total_checks'],
            'failed_checks': self.stats['failed_checks'],
            'success_rate': (self.stats['total_checks'] - self.stats['failed_checks']) / max(self.stats['total_checks'], 1) * 100,
            'reconnections': self.stats['reconnections'],
            'uptime_seconds': uptime.total_seconds() if uptime else 0,
            'last_disconnect': self.stats['last_disconnect'].isoformat() if self.stats['last_disconnect'] else None,
            'last_reconnect': self.stats['last_reconnect'].isoformat() if self.stats['last_reconnect'] else None,
            'is_connected': self.consecutive_failures == 0
        }
    
    def force_health_check(self) -> bool:
        """Force an immediate health check"""
        try:
            self._perform_health_check()
            return self.consecutive_failures == 0
        except Exception as e:
            self.logger.error(f"Force health check error: {e}")
            return False
    
    def reset_stats(self):
        """Reset connection statistics"""
        self.stats = {
            'total_checks': 0,
            'failed_checks': 0,
            'reconnections': 0,
            'uptime_start': datetime.now() if self.is_monitoring else None,
            'last_disconnect': None,
            'last_reconnect': None
        }
        self.consecutive_failures = 0
        self.reconnect_attempts = 0
        self.logger.info("Connection statistics reset")

class MT5HealthReporter:
    """Generate health reports for MT5 connection"""
    
    def __init__(self, monitor: MT5ConnectionMonitor):
        self.monitor = monitor
    
    def generate_report(self) -> str:
        """Generate a detailed health report"""
        stats = self.monitor.get_connection_stats()
        
        report = []
        report.append("=" * 50)
        report.append("MT5 CONNECTION HEALTH REPORT")
        report.append("=" * 50)
        report.append(f"Monitoring Status: {'Active' if stats['is_monitoring'] else 'Inactive'}")
        report.append(f"Connection Status: {'Connected' if stats['is_connected'] else 'Disconnected'}")
        report.append("")
        
        # Connection Statistics
        report.append("CONNECTION STATISTICS:")
        report.append(f"  Total Health Checks: {stats['total_checks']}")
        report.append(f"  Failed Checks: {stats['failed_checks']}")
        report.append(f"  Success Rate: {stats['success_rate']:.1f}%")
        report.append(f"  Reconnections: {stats['reconnections']}")
        report.append("")
        
        # Current Status
        report.append("CURRENT STATUS:")
        report.append(f"  Consecutive Failures: {stats['consecutive_failures']}")
        report.append(f"  Reconnect Attempts: {stats['reconnect_attempts']}")
        if stats['last_check']:
            last_check = datetime.fromisoformat(stats['last_check'])
            report.append(f"  Last Check: {last_check.strftime('%Y-%m-%d %H:%M:%S')}")
        report.append("")
        
        # Uptime Information
        if stats['uptime_seconds'] > 0:
            uptime_str = str(timedelta(seconds=int(stats['uptime_seconds'])))
            report.append(f"UPTIME: {uptime_str}")
        
        # Recent Events
        if stats['last_disconnect']:
            disconnect_time = datetime.fromisoformat(stats['last_disconnect'])
            report.append(f"Last Disconnect: {disconnect_time.strftime('%Y-%m-%d %H:%M:%S')}")
        
        if stats['last_reconnect']:
            reconnect_time = datetime.fromisoformat(stats['last_reconnect'])
            report.append(f"Last Reconnect: {reconnect_time.strftime('%Y-%m-%d %H:%M:%S')}")
        
        report.append("=" * 50)
        
        return "\n".join(report)
    
    def get_status_summary(self) -> str:
        """Get a brief status summary"""
        stats = self.monitor.get_connection_stats()
        
        if stats['is_connected']:
            return f"✅ Connected (Success Rate: {stats['success_rate']:.1f}%)"
        else:
            return f"❌ Disconnected ({stats['consecutive_failures']} failures)"

# Example usage and integration
def setup_monitoring_for_connector(connector, gui_log_callback=None):
    """Setup monitoring for an MT5 connector with optional GUI integration"""
    monitor = MT5ConnectionMonitor(connector)
    reporter = MT5HealthReporter(monitor)
    
    # Add callbacks for GUI integration
    if gui_log_callback:
        monitor.add_callback('on_disconnect', lambda error: gui_log_callback(f"❌ Connection lost: {error}"))
        monitor.add_callback('on_reconnect', lambda account: gui_log_callback(f"✅ Connection restored: {account.login}"))
        monitor.add_callback('on_error', lambda event, error: gui_log_callback(f"⚠️ Monitor error: {error}"))
    
    return monitor, reporter

if __name__ == "__main__":
    # Example standalone usage
    from mt5_connector import MT5Connector
    
    connector = MT5Connector()
    monitor, reporter = setup_monitoring_for_connector(connector)
    
    print("Starting MT5 connection monitoring...")
    monitor.start_monitoring()
    
    try:
        while True:
            time.sleep(60)  # Print report every minute
            print(reporter.generate_report())
    except KeyboardInterrupt:
        print("\nStopping monitoring...")
        monitor.stop_monitoring()

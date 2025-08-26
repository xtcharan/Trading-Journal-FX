'use client';

import { useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { X, Wifi, WifiOff, Settings, RefreshCw } from 'lucide-react';
import { MT5ConnectionConfig } from '@/types';
import { useMT5 } from '@/lib/hooks/use-mt5';

interface MT5ConnectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MT5ConnectionDialog({ isOpen, onClose }: MT5ConnectionDialogProps) {
  const { 
    connectionStatus, 
    config, 
    isConnecting, 
    connect, 
    disconnect, 
    updateConfig,
    isConnected 
  } = useMT5();

  const [formData, setFormData] = useState<MT5ConnectionConfig>({
    host: 'localhost',
    port: 8080,
    login: 0,
    password: '',
    server: '',
    autoSync: true,
    syncInterval: 5,
  });

  useEffect(() => {
    if (config) {
      setFormData(config);
    }
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const success = await connect(formData);
    if (success) {
      onClose();
    }
  };

  const handleDisconnect = () => {
    disconnect();
  };

  const handleInputChange = (field: keyof MT5ConnectionConfig, value: string | number | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-4">
                  <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900 flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    MT5 Connection
                  </Dialog.Title>
                  <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Connection Status */}
                <div className="mb-6 p-3 rounded-lg bg-gray-50">
                  <div className="flex items-center gap-2 mb-2">
                    {isConnected ? (
                      <Wifi className="w-4 h-4 text-green-500" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-red-500" />
                    )}
                    <span className={`text-sm font-medium ${isConnected ? 'text-green-700' : 'text-red-700'}`}>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                  
                  {connectionStatus.account && (
                    <div className="text-xs text-gray-600 space-y-1">
                      <div>Account: {connectionStatus.account.login}</div>
                      <div>Server: {connectionStatus.account.server}</div>
                      <div>Balance: ${connectionStatus.account.balance.toFixed(2)}</div>
                    </div>
                  )}
                  
                  {connectionStatus.error && (
                    <div className="text-xs text-red-600 mt-1">
                      Error: {connectionStatus.error}
                    </div>
                  )}
                  
                  {connectionStatus.lastSync && (
                    <div className="text-xs text-gray-500 mt-1">
                      Last sync: {new Date(connectionStatus.lastSync).toLocaleString()}
                    </div>
                  )}
                </div>

                {isConnected ? (
                  <div className="space-y-4">
                    <button
                      onClick={handleDisconnect}
                      className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Disconnect
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Host
                        </label>
                        <input
                          type="text"
                          value={formData.host}
                          onChange={(e) => handleInputChange('host', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="localhost"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Port
                        </label>
                        <input
                          type="number"
                          value={formData.port}
                          onChange={(e) => handleInputChange('port', parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="8080"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Login
                      </label>
                      <input
                        type="number"
                        value={formData.login || ''}
                        onChange={(e) => handleInputChange('login', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Your MT5 login"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Your MT5 password"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Server
                      </label>
                      <input
                        type="text"
                        value={formData.server}
                        onChange={(e) => handleInputChange('server', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Your broker's server"
                        required
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="autoSync"
                        checked={formData.autoSync}
                        onChange={(e) => handleInputChange('autoSync', e.target.checked)}
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                      <label htmlFor="autoSync" className="text-sm text-gray-700">
                        Enable auto-sync
                      </label>
                    </div>

                    {formData.autoSync && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Sync Interval (minutes)
                        </label>
                        <input
                          type="number"
                          value={formData.syncInterval}
                          onChange={(e) => handleInputChange('syncInterval', parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          min="1"
                          max="60"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isConnecting}
                      className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                    >
                      {isConnecting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        'Connect to MT5'
                      )}
                    </button>
                  </form>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

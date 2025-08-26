'use client';

import { useState, useEffect, useCallback } from 'react';
import { Calculator, DollarSign, TrendingUp, AlertTriangle, Info } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface CalculationResult {
  lotSize: number;
  riskAmount: number;
  positionValue: number;
  pipValue: number;
  marginRequired: number;
}

export default function CalculatorPage() {
  const [accountBalance, setAccountBalance] = useState<number>(10000);
  const [riskPercentage, setRiskPercentage] = useState<number>(2);
  const [stopLossPips, setStopLossPips] = useState<number>(20);
  const [entryPrice, setEntryPrice] = useState<number>(2000);
  const [leverage, setLeverage] = useState<number>(100);
  const [symbol, setSymbol] = useState<string>('XAUUSD');
  const [result, setResult] = useState<CalculationResult | null>(null);

  const calculateLotSize = useCallback(() => {
    const riskAmount = (accountBalance * riskPercentage) / 100;

    // Gold (XAUUSD) specific calculations
    const contractSize = symbol === 'XAUUSD' ? 100 : 100000;
    const pipValue = symbol === 'XAUUSD' ? 0.01 : 0.0001;

    // Calculate pip value per lot
    const pipValuePerLot = contractSize * pipValue;

    // Calculate lot size
    const lotSize = riskAmount / (stopLossPips * pipValuePerLot);
    
    // Calculate position value
    const positionValue = lotSize * contractSize * entryPrice;
    
    // Calculate margin required
    const marginRequired = positionValue / leverage;

    setResult({
      lotSize: Math.round(lotSize * 100) / 100,
      riskAmount,
      positionValue,
      pipValue: pipValuePerLot,
      marginRequired,
    });
  }, [accountBalance, riskPercentage, stopLossPips, entryPrice, leverage, symbol]);

  useEffect(() => {
    if (accountBalance > 0 && riskPercentage > 0 && stopLossPips > 0 && entryPrice > 0) {
      calculateLotSize();
    }
  }, [accountBalance, riskPercentage, stopLossPips, entryPrice, leverage, symbol, calculateLotSize]);

  const getRiskLevel = () => {
    if (riskPercentage <= 1) return { level: 'Low', color: 'text-success-600', bg: 'bg-success-50' };
    if (riskPercentage <= 2) return { level: 'Medium', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { level: 'High', color: 'text-danger-600', bg: 'bg-danger-50' };
  };

  const riskLevel = getRiskLevel();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gold Lot Size Calculator</h1>
          <p className="text-gray-600">Calculate optimal position sizes for XAUUSD trading</p>
        </div>
        <div className="flex items-center space-x-2 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-yellow-900">AU</span>
          </div>
          <span className="font-medium text-yellow-800">Gold Trading Specialist</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calculator Form */}
        <div className="card">
          <div className="flex items-center space-x-3 mb-6">
            <Calculator className="h-6 w-6 text-purple-600" />
            <h2 className="text-xl font-semibold text-gray-900">Position Calculator</h2>
          </div>

          <div className="space-y-6">
            {/* Account Balance */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account Balance
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  value={accountBalance}
                  onChange={(e) => setAccountBalance(Number(e.target.value))}
                  className="input-field pl-10"
                  placeholder="10000"
                />
              </div>
            </div>

            {/* Risk Percentage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Risk Percentage
              </label>
              <div className="space-y-3">
                <input
                  type="range"
                  min="0.1"
                  max="10"
                  step="0.1"
                  value={riskPercentage}
                  onChange={(e) => setRiskPercentage(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">0.1%</span>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${riskLevel.bg} ${riskLevel.color}`}>
                    {riskPercentage}% - {riskLevel.level} Risk
                  </div>
                  <span className="text-sm text-gray-600">10%</span>
                </div>
              </div>
            </div>

            {/* Symbol Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Trading Symbol
              </label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="input-field"
              >
                <option value="XAUUSD">XAUUSD (Gold)</option>
                <option value="EURUSD">EURUSD</option>
                <option value="GBPUSD">GBPUSD</option>
                <option value="USDJPY">USDJPY</option>
              </select>
            </div>

            {/* Entry Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Entry Price
              </label>
              <input
                type="number"
                value={entryPrice}
                onChange={(e) => setEntryPrice(Number(e.target.value))}
                className="input-field"
                placeholder="2000.00"
                step="0.01"
              />
            </div>

            {/* Stop Loss */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stop Loss (Pips)
              </label>
              <input
                type="number"
                value={stopLossPips}
                onChange={(e) => setStopLossPips(Number(e.target.value))}
                className="input-field"
                placeholder="20"
              />
            </div>

            {/* Leverage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Leverage
              </label>
              <select
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="input-field"
              >
                <option value={50}>1:50</option>
                <option value={100}>1:100</option>
                <option value={200}>1:200</option>
                <option value={500}>1:500</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6">
          {/* Calculation Results */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Calculation Results</h3>
            
            {result ? (
              <div className="space-y-4">
                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-purple-800">Recommended Lot Size</span>
                    <span className="text-2xl font-bold text-purple-600">
                      {result.lotSize.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">Risk Amount</p>
                    <p className="font-bold text-gray-900">{formatCurrency(result.riskAmount)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">Position Value</p>
                    <p className="font-bold text-gray-900">{formatCurrency(result.positionValue)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">Pip Value</p>
                    <p className="font-bold text-gray-900">{formatCurrency(result.pipValue)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">Margin Required</p>
                    <p className="font-bold text-gray-900">{formatCurrency(result.marginRequired)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Enter your trading parameters to calculate position size</p>
              </div>
            )}
          </div>

          {/* Risk Warning */}
          <div className="card bg-yellow-50 border-yellow-200">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-800 mb-2">Risk Management Tips</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Never risk more than 2% of your account per trade</li>
                  <li>• Always use stop losses to limit potential losses</li>
                  <li>• Consider market volatility when setting position sizes</li>
                  <li>• Gold (XAUUSD) can be highly volatile - adjust accordingly</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Gold Trading Info */}
          <div className="card bg-blue-50 border-blue-200">
            <div className="flex items-start space-x-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-800 mb-2">Gold Trading Facts</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Contract size: 100 troy ounces</li>
                  <li>• Minimum price movement: $0.01 (1 pip)</li>
                  <li>• Trading hours: 24/5 (Sunday 5 PM - Friday 4 PM EST)</li>
                  <li>• Best trading sessions: London & New York overlap</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="card">
            <h4 className="font-medium text-gray-900 mb-3">Quick Risk Presets</h4>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setRiskPercentage(1)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Conservative (1%)
              </button>
              <button
                onClick={() => setRiskPercentage(2)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Moderate (2%)
              </button>
              <button
                onClick={() => setRiskPercentage(3)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Aggressive (3%)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
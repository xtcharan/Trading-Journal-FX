'use client';

import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { mt5DirectConnector } from '@/lib/mt5-direct';
import { useAppStore } from '@/lib/store';

export default function MT5CSVImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    count: number;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { syncTradesFromMT5 } = useAppStore();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const csvContent = await file.text();
      const trades = await mt5DirectConnector.importFromCSV(csvContent);
      
      if (trades.length > 0) {
        syncTradesFromMT5(trades);
        setImportResult({
          success: true,
          count: trades.length,
          message: `Successfully imported ${trades.length} trades from MT5`
        });
      } else {
        setImportResult({
          success: false,
          count: 0,
          message: 'No valid trades found in the CSV file'
        });
      }
    } catch (error) {
      setImportResult({
        success: false,
        count: 0,
        message: error instanceof Error ? error.message : 'Failed to import CSV'
      });
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const downloadSampleCSV = () => {
    const sampleCSV = `Ticket,Symbol,Type,Entry Price,Exit Price,Volume,Entry Time,Exit Time,Profit,Commission,Swap
123456,XAUUSD,Buy,2010.50,2025.30,0.10,2024-01-10 09:30:00,2024-01-10 15:45:00,148.00,2.50,0.00
123457,EURUSD,Sell,1.0850,1.0820,0.50,2024-01-09 14:20:00,2024-01-09 16:30:00,150.00,5.00,-1.20`;

    const blob = new Blob([sampleCSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mt5_trades_sample.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Import from MT5 CSV</h3>
        <button
          onClick={downloadSampleCSV}
          className="inline-flex items-center gap-2 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
        >
          <Download className="w-4 h-4" />
          Sample CSV
        </button>
      </div>

      <div className="space-y-4">
        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">How to export from MT5:</h4>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Open MT5 and go to the &quot;History&quot; tab</li>
            <li>Right-click and select &quot;Save as Report&quot;</li>
            <li>Choose &quot;Open XML&quot; or export to CSV format</li>
            <li>Upload the CSV file below</li>
          </ol>
        </div>

        {/* File Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isImporting}
          />
          
          <div className="space-y-2">
            <Upload className="w-8 h-8 text-gray-400 mx-auto" />
            <div>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
                className="text-purple-600 hover:text-purple-700 font-medium disabled:opacity-50"
              >
                {isImporting ? 'Importing...' : 'Click to upload CSV file'}
              </button>
              <p className="text-sm text-gray-500">or drag and drop</p>
            </div>
            <p className="text-xs text-gray-400">Supports CSV and TXT files</p>
          </div>
        </div>

        {/* Import Result */}
        {importResult && (
          <div className={`flex items-start gap-2 p-3 rounded-lg border ${
            importResult.success 
              ? 'bg-green-50 border-green-200' 
              : 'bg-red-50 border-red-200'
          }`}>
            {importResult.success ? (
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            )}
            <div>
              <p className={`text-sm font-medium ${
                importResult.success ? 'text-green-800' : 'text-red-800'
              }`}>
                {importResult.success ? 'Import Successful' : 'Import Failed'}
              </p>
              <p className={`text-sm ${
                importResult.success ? 'text-green-700' : 'text-red-700'
              }`}>
                {importResult.message}
              </p>
            </div>
          </div>
        )}

        {/* Expected CSV Format */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Expected CSV Format
          </h4>
          <div className="text-xs font-mono bg-white border rounded p-2 overflow-x-auto">
            <div className="text-gray-600">Ticket,Symbol,Type,Entry Price,Exit Price,Volume,Entry Time,Exit Time,Profit,Commission,Swap</div>
            <div className="text-gray-800">123456,XAUUSD,Buy,2010.50,2025.30,0.10,2024-01-10 09:30:00,2024-01-10 15:45:00,148.00,2.50,0.00</div>
          </div>
        </div>
      </div>
    </div>
  );
}

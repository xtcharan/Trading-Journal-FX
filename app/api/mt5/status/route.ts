import { NextRequest, NextResponse } from 'next/server';
import { mt5Store } from '@/lib/mt5-data-store';

// Transform MT5 trades to frontend format
function transformMT5TradesToFrontend(trades: any[]): any[] {
  return trades.map((trade: any) => {
    const pnl = trade.pnl || 0;

    // Determine status based on P&L if not already set correctly
    let status = trade.status;
    if (!status || status === 'closed') {
      if (pnl > 0) status = 'win';
      else if (pnl < 0) status = 'loss';
      else status = 'breakeven';
    }

    return {
      id: trade.id || `mt5-${Date.now()}-${Math.random()}`,
      user_id: 'current-user',
      symbol: trade.symbol || 'UNKNOWN',
      trade_type: trade.trade_type || trade.type || 'buy',
      lot_size: trade.lot_size || trade.volume || 0,
      entry_price: trade.entry_price || trade.entryPrice || 0,
      exit_price: trade.exit_price || trade.exitPrice || 0,
      entry_date: trade.entry_date || trade.entryTime || new Date().toISOString(),
      exit_date: trade.exit_date || trade.exitTime || new Date().toISOString(),
      pnl: pnl,
      commission: trade.commission || 0,
      swap: trade.swap || 0,
      notes: trade.notes || trade.comment || '',
      tags: trade.tags || ['mt5-sync'],
      status: status,
      created_at: trade.created_at || new Date().toISOString(),
      updated_at: trade.updated_at || new Date().toISOString()
    };
  });
}

// This endpoint provides the current MT5 connection status and latest data
// It's separate from the sync endpoint to allow for different access patterns

export async function GET() {
  try {
    // Get data directly from the shared store
    console.log('📊 Status check - hasData:', mt5Store.hasData());

    if (!mt5Store.hasData()) {
      console.log('❌ No MT5 data in store');
      return NextResponse.json({
        connected: false,
        lastSync: null,
        error: null,
        account: null,
        trades: [],
        positions: [],
        message: 'No MT5 data available - connector not active or no data received yet'
      });
    }

    const data = mt5Store.getData();
    const lastUpdate = mt5Store.getLastUpdateTime();

    console.log('✅ MT5 data found in store:', {
      hasAccount: !!data?.account,
      tradesCount: data?.trades?.length || 0,
      positionsCount: data?.positions?.length || 0,
      lastUpdate
    });

    // Transform trades to frontend format if they exist
    const transformedTrades = data?.trades ? transformMT5TradesToFrontend(data.trades) : [];

    return NextResponse.json({
      connected: true,
      lastSync: lastUpdate,
      error: null,
      account: data?.account,
      trades: transformedTrades,
      positions: data?.positions || [],
      metadata: {
        syncVersion: data?.sync_version,
        connectorInfo: data?.connector_info,
        dataTimestamp: data?.timestamp
      }
    });

  } catch (error) {
    console.error('Error fetching MT5 status:', error);

    return NextResponse.json({
      connected: false,
      lastSync: null,
      error: null, // Don't expose internal errors to frontend
      account: null,
      trades: [],
      positions: [],
      message: 'No MT5 data available - connector not active or no data received yet'
    });
  }
}

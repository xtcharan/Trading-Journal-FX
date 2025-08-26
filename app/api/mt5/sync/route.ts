import { NextRequest, NextResponse } from 'next/server';
import { mt5Store } from '@/lib/mt5-data-store';

// Transform MT5 history to Trade format
function transformMT5HistoryToTrades(history: any[]): any[] {
  return history.map((trade: any) => {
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

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    // Log the received data for debugging
    console.log('Received MT5 data:', JSON.stringify(data, null, 2));

    // Store the latest data using the shared store
    const storeData = {
      account: data.account,
      positions: data.positions || [],
      history: data.history || [],
      trades: transformMT5HistoryToTrades(data.history || []),
      timestamp: data.timestamp,
      sync_version: data.sync_version,
      connector_info: data.connector_info
    };

    mt5Store.setData(storeData);

    console.log(`✅ Stored MT5 data: ${storeData.trades.length} trades, ${storeData.positions.length} positions`);

    return NextResponse.json({
      success: true,
      message: 'MT5 data received and stored successfully',
      timestamp: mt5Store.getLastUpdateTime(),
      receivedTrades: data.history?.length || 0,
      receivedPositions: data.positions?.length || 0,
      transformedTrades: storeData.trades.length,
    });

  } catch (error) {
    console.error('Error processing MT5 data:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process MT5 data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Return the latest MT5 data from the shared store
  if (!mt5Store.hasData()) {
    return NextResponse.json({
      status: 'no_data',
      message: 'No MT5 data received yet',
      endpoint: '/api/mt5/sync',
      methods: ['POST', 'GET'],
      description: 'MT5 trade synchronization endpoint',
    });
  }

  return NextResponse.json({
    status: 'success',
    data: mt5Store.getData(),
    lastUpdate: mt5Store.getLastUpdateTime(),
    endpoint: '/api/mt5/sync',
    methods: ['POST', 'GET'],
    description: 'MT5 trade synchronization endpoint',
  });
}

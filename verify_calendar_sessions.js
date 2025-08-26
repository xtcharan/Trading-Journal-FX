// Node.js script to verify XAUUSD trading session logic
// Run with: node verify_calendar_sessions.js

// Simulate the trading session logic from trade-analytics.ts
function getTradeDate(trade, preferExit = true) {
  const exitDate = trade.exit_date || trade.exitTime || trade.exit_time;
  const entryDate = trade.entry_date || trade.entryTime || trade.entry_time;
  
  const dateToUse = preferExit ? (exitDate || entryDate) : (entryDate || exitDate);
  
  if (!dateToUse) {
    return new Date().toISOString();
  }
  
  try {
    let parsedDate;
    
    if (typeof dateToUse === 'string') {
      if (dateToUse.includes('T')) {
        parsedDate = new Date(dateToUse.replace('Z', '+00:00'));
      } else {
        parsedDate = new Date(dateToUse + 'T00:00:00');
      }
    } else {
      parsedDate = new Date(dateToUse);
    }
    
    if (isNaN(parsedDate.getTime())) {
      console.warn('Invalid date found in trade:', dateToUse, trade);
      return new Date().toISOString();
    }
    
    return parsedDate.toISOString();
  } catch (error) {
    console.warn('Error parsing date:', dateToUse, error);
    return new Date().toISOString();
  }
}

function getTradingSessionDate(trade) {
  const tradeDateTime = new Date(getTradeDate(trade, true));
  const symbol = (trade.symbol || '').toUpperCase();

  // For XAUUSD, trading session runs from 3:30 AM to 2:30 AM IST next day
  if (symbol.includes('XAUUSD') || symbol.includes('XAU') || symbol.includes('GOLD')) {
    console.log(`🥇 Processing XAUUSD trade at ${tradeDateTime.toISOString()}`);

    // Convert UTC to Indian Standard Time (UTC+5:30)
    const istTime = new Date(tradeDateTime.getTime() + (5.5 * 60 * 60 * 1000));
    const hour = istTime.getUTCHours(); // Use UTC methods to avoid local timezone issues
    const minute = istTime.getUTCMinutes();

    console.log(`🇮🇳 IST time: ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`);

    // If time is before 2:30 AM IST, it belongs to previous trading session
    if (hour < 2 || (hour === 2 && minute <= 30)) {
      // Trade is before 2:30 AM, belongs to previous day's session
      const sessionDate = new Date(istTime.getTime() - (24 * 60 * 60 * 1000)); // Subtract 1 day
      const sessionDateStr = `${sessionDate.getUTCFullYear()}-${String(sessionDate.getUTCMonth() + 1).padStart(2, '0')}-${String(sessionDate.getUTCDate()).padStart(2, '0')}`;
      console.log(`📅 Trade at ${hour}:${minute.toString().padStart(2, '0')} IST belongs to previous session: ${sessionDateStr}`);
      return sessionDateStr;
    } else {
      // Trade is after 2:30 AM, belongs to current day's session
      const sessionDateStr = `${istTime.getUTCFullYear()}-${String(istTime.getUTCMonth() + 1).padStart(2, '0')}-${String(istTime.getUTCDate()).padStart(2, '0')}`;
      console.log(`📅 Trade at ${hour}:${minute.toString().padStart(2, '0')} IST belongs to current session: ${sessionDateStr}`);
      return sessionDateStr;
    }
  }

  // For other symbols, use regular calendar date
  return `${tradeDateTime.getFullYear()}-${String(tradeDateTime.getMonth() + 1).padStart(2, '0')}-${String(tradeDateTime.getDate()).padStart(2, '0')}`;
}

// Test the logic with sample trades
function testSessionLogic() {
  console.log('🧪 Testing XAUUSD Trading Session Logic');
  console.log('=' .repeat(50));
  
  // Create test trades
  const testTrades = [
    {
      id: 'test-1',
      symbol: 'XAUUSD',
      exit_date: '2025-01-14T19:30:00Z', // 1:00 AM IST
      pnl: 100
    },
    {
      id: 'test-2', 
      symbol: 'XAUUSD',
      exit_date: '2025-01-14T22:30:00Z', // 4:00 AM IST
      pnl: 150
    },
    {
      id: 'test-3',
      symbol: 'XAUUSD',
      exit_date: '2025-01-15T17:30:00Z', // 11:00 PM IST
      pnl: -50
    },
    {
      id: 'test-4',
      symbol: 'XAUUSD', 
      exit_date: '2025-01-15T20:00:00Z', // 1:30 AM IST next day
      pnl: 75
    },
    {
      id: 'test-5',
      symbol: 'EURUSD',
      exit_date: '2025-01-15T01:00:00Z', // 6:30 AM IST
      pnl: 25
    }
  ];
  
  // Group trades by session
  const sessionData = new Map();
  
  testTrades.forEach(trade => {
    const sessionDate = getTradingSessionDate(trade);
    
    if (!sessionData.has(sessionDate)) {
      sessionData.set(sessionDate, {
        trades: 0,
        pnl: 0,
        tradeIds: []
      });
    }
    
    const existing = sessionData.get(sessionDate);
    existing.trades += 1;
    existing.pnl += trade.pnl;
    existing.tradeIds.push(trade.id);
  });
  
  console.log('\n📊 Session Grouping Results:');
  for (const [sessionDate, data] of sessionData.entries()) {
    console.log(`📅 ${sessionDate}: ${data.trades} trades, P&L: $${data.pnl}`);
    console.log(`   Trade IDs: ${data.tradeIds.join(', ')}`);
  }
  
  // Verify expected results
  const expectedSessions = {
    '2025-01-14': { trades: 1, pnl: 100, tradeIds: ['test-1'] },
    '2025-01-15': { trades: 4, pnl: 200, tradeIds: ['test-2', 'test-3', 'test-4', 'test-5'] }
  };
  
  console.log('\n✅ Verification:');
  let allCorrect = true;
  
  for (const [expectedDate, expectedData] of Object.entries(expectedSessions)) {
    const actualData = sessionData.get(expectedDate);
    
    if (!actualData) {
      console.log(`❌ Missing session data for ${expectedDate}`);
      allCorrect = false;
      continue;
    }
    
    if (actualData.trades !== expectedData.trades) {
      console.log(`❌ ${expectedDate}: Expected ${expectedData.trades} trades, got ${actualData.trades}`);
      allCorrect = false;
    }
    
    if (actualData.pnl !== expectedData.pnl) {
      console.log(`❌ ${expectedDate}: Expected P&L $${expectedData.pnl}, got $${actualData.pnl}`);
      allCorrect = false;
    }
    
    if (allCorrect) {
      console.log(`✅ ${expectedDate}: Correct grouping`);
    }
  }
  
  if (allCorrect) {
    console.log('\n🎉 All session grouping tests passed!');
  } else {
    console.log('\n⚠️ Some tests failed - check the logic');
  }
  
  return allCorrect;
}

// Run the test
testSessionLogic();

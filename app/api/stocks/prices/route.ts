import { createRouteHandlerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/stocks/prices?symbols=AAPL,NVDA,TSLA - Batch update prices
export async function GET(request: NextRequest) {
  try {
    // Only allow server-to-server calls (internal use mainly)
    const symbols = request.nextUrl.searchParams.get('symbols')?.split(',').filter(Boolean) || []
    
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    // Check if user is authenticated (this endpoint requires auth)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    if (symbols.length === 0) {
      return NextResponse.json({ prices: [] })
    }
    
    // Fetch prices from Alpaca
    const prices = await fetchBatchPrices(symbols)
    
    // Update database with new prices
    const { error } = await supabase.from('stocks').upsert(
      prices.map(p => ({
        user_id: user.id,
        symbol: p.symbol,
        price: p.price,
        change: p.change,
        change_percent: p.changePercent,
        high_24h: p.high24h,
        low_24h: p.low24h,
        volume: p.volume,
        last_price_update: new Date().toISOString(),
      })),
      { onConflict: 'user_id,symbol' }
    )
    
    if (error) {
      console.error('Failed to update prices:', error)
      return NextResponse.json({ error: 'Failed to update prices' }, { status: 500 })
    }
    
    return NextResponse.json({ prices, updated: prices.length })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function fetchBatchPrices(symbols: string[]) {
  const API_KEY = process.env.ALPACA_API_KEY
  const API_SECRET = process.env.ALPACA_SECRET_KEY
  const BASE_URL = process.env.ALPACA_BASE_URL || 'https://paper-api.alpaca.markets'
  
  if (!API_KEY || !API_SECRET) {
    // Return mock data if no API keys
    return symbols.map(symbol => ({
      symbol: symbol.toUpperCase(),
      price: Math.random() * 200 + 50,
      change: (Math.random() - 0.5) * 20,
      changePercent: (Math.random() - 0.5) * 10,
      high24h: Math.random() * 200 + 60,
      low24h: Math.random() * 200 + 40,
      volume: Math.floor(Math.random() * 100000000),
    }))
  }
  
  const prices = []
  
  // Fetch in batches (Alpaca allows multiple symbols per request)
  const batchSize = 50
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize)
    
    try {
      const res = await fetch(
        `${BASE_URL}/v2/stocks/snapshots?symbols=${batch.join(',')}`,
        {
          headers: {
            'APCA-API-KEY-ID': API_KEY,
            'APCA-API-SECRET-KEY': API_SECRET,
          },
        }
      )
      
      if (!res.ok) {
        console.error(`Alpaca API error: ${res.status}`)
        continue
      }
      
      const data = await res.json()
      
      for (const [symbol, snapshot] of Object.entries(data)) {
        const s = snapshot as any
        const dailyBar = s?.dailyBar
        const prevDailyBar = s?.prevDailyBar
        const price = dailyBar?.c || 0
        const prevClose = prevDailyBar?.c || price
        const change = price - prevClose
        const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0
        
        prices.push({
          symbol: symbol.toUpperCase(),
          price,
          change,
          changePercent,
          high24h: dailyBar?.h || 0,
          low24h: dailyBar?.l || 0,
          volume: dailyBar?.v || 0,
        })
      }
    } catch (error) {
      console.error('Error fetching batch:', error)
    }
  }
  
  return prices
}

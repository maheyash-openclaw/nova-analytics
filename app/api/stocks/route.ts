import { createRouteHandlerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const addStockSchema = z.object({
  symbol: z.string().min(1).max(10).toUpperCase(),
  name: z.string().min(1).optional(),
})

// GET /api/stocks - Get user's watchlist
export async function GET() {
  try {
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { data: stocks, error } = await supabase
      .from('stocks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch stocks' }, { status: 500 })
    }
    
    // If no cached prices or stale (> 5 min), fetch fresh
    const needsUpdate = stocks?.some(s => {
      if (!s.last_price_update) return true
      const lastUpdate = new Date(s.last_price_update)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
      return lastUpdate < fiveMinutesAgo
    })
    
    if (needsUpdate && stocks?.length > 0) {
      // Trigger background update (don't block response)
      const symbols = stocks.map(s => s.symbol).join(',')
      fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/stocks/prices?symbols=${symbols}`)
        .catch(() => {}) // Silently fail background update
    }
    
    return NextResponse.json({ stocks: stocks || [] })
  } catch (error) {
    console.error('Error fetching stocks:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/stocks - Add stock to watchlist
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const result = addStockSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({ error: 'Invalid input', details: result.error.errors }, { status: 400 })
    }
    
    const { symbol, name } = result.data
    
    // Fetch stock details from Alpaca
    const stockDetails = await fetchStockDetails(symbol)
    
    if (!stockDetails) {
      return NextResponse.json({ error: `Stock ${symbol} not found` }, { status: 404 })
    }
    
    const { data: stock, error } = await supabase
      .from('stocks')
      .insert({
        user_id: user.id,
        symbol: stockDetails.symbol,
        name: stockDetails.name,
        price: stockDetails.price,
        change: stockDetails.change,
        change_percent: stockDetails.changePercent,
        market_cap: stockDetails.marketCap,
        volume: stockDetails.volume,
        high_24h: stockDetails.high24h,
        low_24h: stockDetails.low24h,
        pe_ratio: stockDetails.peRatio,
        sector: stockDetails.sector,
        last_price_update: new Date().toISOString(),
      })
      .select('*')
      .single()
    
    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Stock already in watchlist' }, { status: 409 })
      }
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to add stock' }, { status: 500 })
    }
    
    return NextResponse.json({ stock }, { status: 201 })
  } catch (error) {
    console.error('Error adding stock:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Fetch stock details from Alpaca
async function fetchStockDetails(symbol: string) {
  try {
    const API_KEY = process.env.ALPACA_API_KEY
    const API_SECRET = process.env.ALPACA_SECRET_KEY
    const BASE_URL = process.env.ALPACA_BASE_URL || 'https://paper-api.alpaca.markets'
    
    if (!API_KEY || !API_SECRET) {
      // Fallback: return mock data if no API key
      return {
        symbol,
        name: `${symbol} Corporation`,
        price: Math.random() * 200 + 50,
        change: (Math.random() - 0.5) * 20,
        changePercent: (Math.random() - 0.5) * 10,
        marketCap: Math.floor(Math.random() * 1000000000000),
        volume: Math.floor(Math.random() * 100000000),
        high24h: Math.random() * 200 + 60,
        low24h: Math.random() * 200 + 40,
        peRatio: Math.random() * 40 + 10,
        sector: 'Technology',
      }
    }
    
    // Get snapshot
    const snapshotRes = await fetch(`${BASE_URL}/v2/stocks/${symbol}/snapshot`, {
      headers: {
        'APCA-API-KEY-ID': API_KEY,
        'APCA-API-SECRET-KEY': API_SECRET,
      },
    })
    
    if (!snapshotRes.ok) {
      console.error(`Alpaca API error: ${snapshotRes.status} ${snapshotRes.statusText}`)
      return null
    }
    
    const snapshot = await snapshotRes.json()
    
    // Get asset info for name and sector
    const assetRes = await fetch(`${BASE_URL}/v2/assets/${symbol}`, {
      headers: {
        'APCA-API-KEY-ID': API_KEY,
        'APCA-API-SECRET-KEY': API_SECRET,
      },
    })
    
    const asset = assetRes.ok ? await assetRes.json() : { name: `${symbol} Corporation` }
    
    const dailyBar = snapshot?.dailyBar
    const prevDailyBar = snapshot?.prevDailyBar
    
    const price = dailyBar?.c || 0
    const prevClose = prevDailyBar?.c || price
    const change = price - prevClose
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0
    
    return {
      symbol,
      name: asset.name,
      price,
      change,
      changePercent,
      marketCap: asset.market_cap || 0,
      volume: dailyBar?.v || 0,
      high24h: dailyBar?.h || 0,
      low24h: dailyBar?.l || 0,
      peRatio: null,
      sector: asset.sector,
    }
  } catch (error) {
    console.error('Error fetching stock details:', error)
    return null
  }
}

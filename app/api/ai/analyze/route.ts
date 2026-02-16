import { createRouteHandlerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const analyzeSchema = z.object({
  symbol: z.string().min(1).max(10).toUpperCase(),
  type: z.enum(['sentiment', 'prediction', 'analysis', 'recommendation']).default('analysis'),
  force: z.boolean().optional(),
})

// POST /api/ai/analyze - Generate AI insight for a stock
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const result = analyzeSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({ error: 'Invalid input', details: result.error.errors }, { status: 400 })
    }
    
    const { symbol, type, force } = result.data
    
    // Check for cached insight (valid for 1 hour)
    const { data: existingInsight } = force ? { data: null } : await supabase
      .from('ai_insights')
      .select('*')
      .eq('user_id', user.id)
      .eq('symbol', symbol)
      .eq('type', type)
      .gt('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    
    if (existingInsight) {
      return NextResponse.json({ 
        insight: existingInsight,
        cached: true,
      })
    }
    
    // Get stock data
    const { data: stock } = await supabase
      .from('stocks')
      .select('*')
      .eq('user_id', user.id)
      .eq('symbol', symbol)
      .single()
    
    const stockData = stock || { symbol: symbol, name: symbol, price: null }
    
    // Fetch recent price data
    const priceHistory = await fetchPriceHistory(symbol)
    
    // Generate AI analysis
    const aiResponse = await generateAIAnalysis(symbol, stockData, priceHistory, type)
    
    if (!aiResponse) {
      return NextResponse.json({ error: 'AI analysis failed' }, { status: 500 })
    }
    
    // Save to database
    const { data: insight, error } = await supabase
      .from('ai_insights')
      .insert({
        user_id: user.id,
        stock_id: stock?.id || null,
        symbol: symbol,
        type,
        content: aiResponse.content,
        confidence: aiResponse.confidence,
        target_price: aiResponse.targetPrice,
        current_price: stockData.price,
        key_points: aiResponse.keyPoints,
        risk_level: aiResponse.riskLevel,
        timeframe: aiResponse.timeframe,
        model_used: 'kimi-k2.5',
      })
      .select('*')
      .single()
    
    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to save insight' }, { status: 500 })
    }
    
    return NextResponse.json({ insight, cached: false })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Generate AI analysis using Kimi K2.5 (via NV NIM)
async function generateAIAnalysis(
  symbol: string,
  stockData: { price: number | null; name: string; [key: string]: unknown },
  priceHistory: { timestamps: string[]; prices: number[] },
  type: string
) {
  const API_KEY = process.env.MOONSHOT_API_KEY || process.env.NVIDIA_API_KEY
  const BASE_URL = process.env.MOONSHOT_BASE_URL || 'https://integrate.api.nvidia.com/v1'
  
  const prompt = buildPrompt(symbol, stockData, priceHistory, type)
  
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: 'moonshotai/kimi-k2.5',
        messages: [
          {
            role: 'system',
            content: `You are Nova Analytics, an expert financial analyst AI. Provide concise, data-driven stock analysis in JSON format. ` +
              `Include: content (HTML allowed), confidence (0-100), targetPrice (number), keyPoints (array of strings), riskLevel (low/medium/high), timeframe (string). ` +
              `Be objective and mention that this is not financial advice.`
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      }),
    })
    
    if (!response.ok) {
      console.error(`AI API error: ${response.status}`)
      return null
    }
    
    const data = await response.json()
    const content = data.choices?.[0]?.message?.content
    
    if (!content) {
      return null
    }
    
    // Parse JSON response
    const parsed = JSON.parse(content)
    
    return {
      content: parsed.content || parsed.analysis || content,
      confidence: Math.min(100, Math.max(0, parsed.confidence || 75)),
      targetPrice: parsed.targetPrice || parsed.target_price || stockData.price || 0,
      keyPoints: parsed.keyPoints || parsed.key_points || ['AI analysis completed'],
      riskLevel: ['low', 'medium', 'high'].includes(parsed.riskLevel) 
        ? parsed.riskLevel 
        : 'medium',
      timeframe: parsed.timeframe || '3-6 months',
    }
  } catch (error) {
    console.error('AI API error:', error)
    return null
  }
}

function buildPrompt(symbol: string, stockData: { price: number | null; name: string }, priceHistory: { timestamps: string[]; prices: number[] }, type: string) {
  const price = stockData.price ? `$${stockData.price.toFixed(2)}` : 'Unknown'
  const priceChart = priceHistory.prices.slice(-30).join(', ') || 'N/A'
  
  const typePrompts: Record<string, string> = {
    sentiment: `Analyze market sentiment for ${symbol} (${stockData.name}). Current price: ${price}.`,
    prediction: `Predict price movement for ${symbol} over next 3-6 months. Current: ${price}. Recent 30-day prices: ${priceChart}.`,
    analysis: `Provide comprehensive analysis for ${symbol} (${stockData.name}). Current price: ${price}. Recent prices: ${priceChart}.`,
    recommendation: `Recommend buy/hold/sell for ${symbol}. Current price: ${price}. Recent trend: ${priceChart}.`,
  }
  
  return `${typePrompts[type] || typePrompts.analysis}

Output JSON with:
- content: HTML-formatted analysis (2-3 paragraphs)
- confidence: 0-100
- targetPrice: predicted price in USD
- keyPoints: array of 3-5 key insights
- riskLevel: low/medium/high
- timeframe: e.g., "3-6 months"`
}

// Fetch recent price history from Alpaca
async function fetchPriceHistory(symbol: string) {
  try {
    const API_KEY = process.env.ALPACA_API_KEY
    const API_SECRET = process.env.ALPACA_SECRET_KEY
    const BASE_URL = process.env.ALPACA_BASE_URL || 'https://paper-api.alpaca.markets'
    
    if (!API_KEY || !API_SECRET) {
      return { timestamps: [], prices: [] }
    }
    
    // Get 30 day bars
    const end = new Date().toISOString().slice(0, 10)
    const start = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    
    const res = await fetch(
      `${BASE_URL}/v2/stocks/${symbol}/bars?timeframe=1Day&start=${start}&end=${end}&limit=30`,
      {
        headers: {
          'APCA-API-KEY-ID': API_KEY,
          'APCA-API-SECRET-KEY': API_SECRET,
        },
      }
    )
    
    if (!res.ok) return { timestamps: [], prices: [] }
    
    const data = await res.json()
    const bars = data.bars || []
    
    return {
      timestamps: bars.map((b: { t: string }) => b.t),
      prices: bars.map((b: { c: number }) => b.c
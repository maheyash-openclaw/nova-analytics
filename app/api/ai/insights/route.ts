import { createRouteHandlerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/ai/insights - Get user's AI insights
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const symbol = request.nextUrl.searchParams.get('symbol')?.toUpperCase()
    const type = request.nextUrl.searchParams.get('type')
    
    let query = supabase
      .from('ai_insights')
      .select('*, stocks(name)')
      .eq('user_id', user.id)
      .neq('content', 'PENDING')
      .order('created_at', { ascending: false })
      .limit(50)
    
    if (symbol) {
      query = query.eq('symbol', symbol)
    }
    
    if (type) {
      query = query.eq('type', type)
    }
    
    const { data: insights, error } = await query
    
    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch insights' }, { status: 500 })
    }
    
    return NextResponse.json({ insights: insights || [] })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

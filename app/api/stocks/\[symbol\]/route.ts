import { createRouteHandlerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// DELETE /api/stocks/[symbol] - Remove stock from watchlist
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol } = await params
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { error } = await supabase
      .from('stocks')
      .delete()
      .eq('user_id', user.id)
      .eq('symbol', symbol.toUpperCase())
    
    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to remove stock' }, { status: 500 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing stock:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET /api/stocks/[symbol] - Get single stock details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol } = await params
    const cookieStore = cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { data: stock, error } = await supabase
      .from('stocks')
      .select('*')
      .eq('user_id', user.id)
      .eq('symbol', symbol.toUpperCase())
      .single()
    
    if (error && error.code !== 'PGRST116') {
      console.error('Database error:', error)
      return NextResponse.json({ error: 'Failed to fetch stock' }, { status: 500 })
    }
    
    return NextResponse.json({ stock })
  } catch (error) {
    console.error('Error fetching stock:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

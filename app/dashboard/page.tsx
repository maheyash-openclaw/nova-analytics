'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TrendingUp, TrendingDown, DollarSign, Activity, Brain, Plus, Search, Loader2, ArrowRight } from 'lucide-react'
import { formatCurrency, formatPercentage, getChangeColor, cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface Stock {
  id: string
  symbol: string
  name: string
  price: number
  change: number
  change_percent: number
  volume: number
}

interface AIInsight {
  id: string
  symbol: string
  name: string
  type: 'buy' | 'hold' | 'sell'
  confidence: number
  summary: string
  target_price: number
  current_price: number
}

function getTrendIcon(value: number) {
  return value >= 0 ? (
    <TrendingUp className="inline h-3 w-3" />
  ) : (
    <TrendingDown className="inline h-3 w-3" />
  )
}

export default function DashboardPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [stocks, setStocks] = useState<Stock[]>([])
  const [insights, setInsights] = useState<AIInsight[]>([])
  const supabase = createClient()

  useEffect(() => {
    fetchStocks()
    fetchInsights()
  }, [])

  const fetchStocks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      
      const { data, error } = await supabase
        .from('stocks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      
      if (data && data.length > 0) {
        setStocks(data)
      } else {
        // Fallback to demo data
        setStocks([])
      }
    } catch (error) {
      console.error('Error fetching stocks:', error)
    }
  }

  const fetchInsights = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      
      const { data, error } = await supabase
        .from('ai_insights')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(4)
      
      if (error) throw error
      setInsights(data || [])
    } catch (error) {
      console.error('Error fetching insights:', error)
    }
  }

  const handleAddStock = async () => {
    if (!searchTerm.trim()) return
    setLoading(true)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }

      const response = await fetch('/api/stocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: searchTerm.toUpperCase() }),
      })

      if (response.ok) {
        setSearchTerm('')
        await fetchStocks()
      }
    } catch (error) {
      console.error('Error adding stock:', error)
    } finally {
      setLoading(false)
    }
  }

  const totalValue = stocks.reduce((acc, stock) => acc + (stock.price || 0) * 100, 0)
  const totalChange = stocks.reduce((acc, stock) => acc + (stock.change || 0) * 100, 0)
  const totalChangePercent = totalValue > 0 ? (totalChange / (totalValue - totalChange)) * 100 : 0

  const displayStocks = stocks.length > 0 ? stocks : [
    { id: '1', symbol: 'AAPL', name: 'Apple Inc.', price: 185.92, change: 2.45, change_percent: 1.34, volume: 52400000 },
    { id: '2', symbol: 'NVDA', name: 'NVIDIA Corp', price: 485.11, change: -12.30, change_percent: -2.47, volume: 45200000 },
    { id: '3', symbol: 'TSLA', name: 'Tesla Inc.', price: 202.64, change: 8.92, change_percent: 4.61, volume: 98100000 },
    { id: '4', symbol: 'MSFT', name: 'Microsoft', price: 415.50, change: 3.12, change_percent: 0.76, volume: 22100000 },
  ]

  const displayInsights = insights.length > 0 ? insights : [
    { id: '1', symbol: 'AAPL', name: 'Apple Inc.', type: 'buy' as const, confidence: 87, summary: 'Strong momentum ahead of earnings with AI integration driving growth.', target_price: 205, current_price: 185.92 },
    { id: '2', symbol: 'NVDA', name: 'NVIDIA Corp', type: 'hold' as const, confidence: 62, summary: 'Short-term volatility expected despite strong fundamentals.', target_price: 520, current_price: 485.11 },
  ]

  const formatVolume = (vol: number) => {
    if (vol >= 1e9) return `${(vol / 1e9).toFixed(1)}B`
    if (vol >= 1e6) return `${(vol / 1e6).toFixed(1)}M`
    return vol.toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Portfolio Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card className="glass border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Portfolio Value</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
              <p className={cn("text-xs", getChangeColor(totalChange))}>
                {getTrendIcon(totalChange)} {formatCurrency(Math.abs(totalChange))} today
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="glass border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Change</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-bold", getChangeColor(totalChange))}>
                {formatPercentage(totalChangePercent)}
              </div>
              <p className="text-xs text-muted-foreground">Based on current holdings</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">AI Insights</CardTitle>
              <Brain className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-500">{displayInsights.length}</div>
              <p className="text-xs text-muted-foreground">New recommendations</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="glass border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Tracked Stocks</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{displayStocks.length}</div>
              <p
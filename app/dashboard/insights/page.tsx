'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Brain, 
  TrendingUp, 
  TrendingDown,
  Search,
  Sparkles,
  Clock,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react'
import { cn } from '@/lib/utils'

const mockInsights = [
  {
    id: '1',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    type: 'buy',
    confidence: 87,
    summary: 'Strong momentum ahead of earnings with AI integration driving services growth. iPhone 16 cycle showing robust pre-orders.',
    keyPoints: ['Services revenue growing 15% YoY', 'AI features driving upgrade cycle', 'Strong cash position for buybacks'],
    targetPrice: 205,
    currentPrice: 185.92,
    timeframe: '3-6 months',
    riskLevel: 'low',
    generatedAt: '2026-02-15'
  },
  {
    id: '2',
    symbol: 'NVDA',
    name: 'NVIDIA Corp',
    type: 'hold',
    confidence: 62,
    summary: 'Short-term volatility expected despite strong AI demand. Valuation stretched at current levels.',
    keyPoints: ['AI demand remains robust', 'Data center growth exceeds expectations', 'Valuation premium vs historical norms'],
    targetPrice: 520,
    currentPrice: 485.11,
    timeframe: '6-12 months',
    riskLevel: 'medium',
    generatedAt: '2026-02-15'
  },
  {
    id: '3',
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    type: 'buy',
    confidence: 71,
    summary: 'Cybertruck production ramp accelerating. Energy storage business becoming material revenue contributor.',
    keyPoints: ['Cybertruck production ramping', 'Energy business growth 65% YoY', 'FSD v12 showing improvements'],
    targetPrice: 250,
    currentPrice: 202.64,
    timeframe: '6-9 months',
    riskLevel: 'high',
    generatedAt: '2026-02-14'
  },
]

export default function InsightsPage() {
  const [symbol, setSymbol] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')

  const generateInsight = async () => {
    if (!symbol) return
    setLoading(true)
    // Simulate API call to Kimi K2.5
    await new Promise(resolve => setTimeout(resolve, 2000))
    setResult(`AI analysis for ${symbol.toUpperCase()} shows strong bullish sentiment with sentiment score 0.78. Key catalysts include upcoming earnings and AI initiatives.`)
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-emerald-500" />
            AI Insights
          </h1>
          <p className="text-muted-foreground">Powered by Kimi K2.5</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Analyze stock..."
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="pl-9 w-48 bg-muted/50 border-border/50"
            />
          </div>
          <Button 
            onClick={generateInsight}
            disabled={!symbol || loading}
            className="bg-emerald-500 hover:bg-emerald-600"
          >
            {loading ? '...' : <><Sparkles className="mr-2 h-4 w-4" /> Analyze</>}
          </Button>
        </div>
      </div>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="glass border-emerald-500/30 bg-emerald-500/5">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Brain className="h-5 w-5 text-emerald-500 mt-0.5" />
                <div>
                  <p className="text-sm">{result}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <Tabs defaultValue="recommendations" className="space-y-6">
        <TabsList className="bg-muted/50 border border-border/50">
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="sentiment">Market Sentiment</TabsTrigger>
          <TabsTrigger value="prediction">Price Prediction</TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-4">
          <div className="grid gap-4">
            {mockInsights.map((insight, index) => (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="glass border-border/50 hover:border-emerald-500/50 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="font-bold text-lg">{insight.symbol}</h3>
                          <span className="text-sm text-muted-foreground">{insight.name}</span>
                          <Badge 
                            variant="outline" 
                            className={cn(
                              insight.type === 'buy' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
                              insight.type === 'hold' && 'bg-amber-500/10 text-amber-500 border-amber-500/30',
                              insight.type === 'sell' && 'bg-red-500/10 text-red-500 border-red-500/30'
                            )}
                          >
                            {insight.type.toUpperCase()}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Brain className="h-3 w-3" />
                            {insight.confidence}% confidence
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-4">{insight.summary}</p>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {insight.keyPoints.map((point, i) => (
                            <div key={i} className="flex items-center gap-1 text-xs bg-muted/50 px-2 py-1 rounded">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                              {point}
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center gap-6 text-xs text-muted-foreground">
                          <div>Target: <span className="text-emerald-500 font-medium">${insight.targetPrice}</span></div>
                          <div>Current: <span className="text-muted-foreground">${insight.currentPrice}</span></div>
                          <div>Upside: <span className="text-emerald-500 font-medium">+{((insight.targetPrice - insight.currentPrice) / insight.currentPrice * 100).toFixed(1)}%</span></div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {insight.timeframe}
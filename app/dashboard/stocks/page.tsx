'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  TrendingUp, 
  TrendingDown, 
  Search,
  Plus,
  Star,
  LineChart,
  Brain
} from 'lucide-react'
import { formatCurrency, formatPercentage, getChangeColor, cn } from '@/lib/utils'

const mockStocks = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 185.92, change: 2.45, changePercent: 1.34, marketCap: '2.9T', pe: 29.8, sector: 'Technology' },
  { symbol: 'NVDA', name: 'NVIDIA Corp', price: 485.11, change: -12.30, changePercent: -2.47, marketCap: '1.2T', pe: 72.4, sector: 'Technology' },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: 202.64, change: 8.92, changePercent: 4.61, marketCap: '645B', pe: 72.1, sector: 'Automotive' },
  { symbol: 'MSFT', name: 'Microsoft Corp', price: 415.50, change: 3.12, changePercent: 0.76, marketCap: '3.1T', pe: 35.2, sector: 'Technology' },
  { symbol: 'AMZN', name: 'Amazon.com Inc', price: 178.35, change: 4.21, changePercent: 2.42, marketCap: '1.8T', pe: 61.5, sector: 'Consumer Cyclical' },
  { symbol: 'GOOGL', name: 'Alphabet Inc', price: 141.80, change: -1.45, changePercent: -1.01, marketCap: '1.8T', pe: 24.3, sector: 'Communication' },
]

export default function StocksPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [watchlist, setWatchlist] = useState<string[]>(['AAPL', 'NVDA'])

  const filteredStocks = mockStocks.filter(stock => 
    stock.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const toggleWatchlist = (symbol: string) => {
    setWatchlist(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Stock Analysis</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search stocks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 w-64 bg-muted/50 border-border/50"
            />
          </div>
          <Button className="bg-emerald-500 hover:bg-emerald-600">
            <Plus className="mr-2 h-4 w-4" />
            Add Stock
          </Button>
        </div>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList className="bg-muted/50 border border-border/50">
          <TabsTrigger value="all">All Stocks</TabsTrigger>
          <TabsTrigger value="watchlist">Watchlist ({watchlist.length})</TabsTrigger>
          <TabsTrigger value="ai">AI Recommendations</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <div className="rounded-xl border border-border/50 glass overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left p-4 font-medium text-sm text-muted-foreground">Symbol</th>
                  <th className="text-left p-4 font-medium text-sm text-muted-foreground">Name</th>
                  <th className="text-right p-4 font-medium text-sm text-muted-foreground">Price</th>
                  <th className="text-right p-4 font-medium text-sm text-muted-foreground">Change</th>
                  <th className="text-right p-4 font-medium text-sm text-muted-foreground">Market Cap</th>
                  <th className="text-right p-4 font-medium text-sm text-muted-foreground">P/E</th>
                  <th className="text-center p-4 font-medium text-sm text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStocks.map((stock) => (
                  <tr key={stock.symbol} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                    <td className="p-4 font-bold">{stock.symbol}</td>
                    <td className="p-4 text-muted-foreground">{stock.name}</td>
                    <td className="p-4 text-right font-medium">${stock.price.toFixed(2)}</td>
                    <td className={cn("p-4 text-right font-medium", getChangeColor(stock.change))}>
                      {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({formatPercentage(stock.changePercent)})
                    </td>
                    <td className="p-4 text-right text-muted-foreground">{stock.marketCap}</td>
                    <td className="p-4 text-right text-muted-foreground">{stock.pe}</td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => toggleWatchlist(stock.symbol)}
                        >
                          <Star className={cn(
                            "h-4 w-4",
                            watchlist.includes(stock.symbol) ? "fill-amber-500 text-amber-500" : "text-muted-foreground"
                          )} />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <LineChart className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="watchlist">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {mockStocks
              .filter(s => watchlist.includes(s.symbol))
              .map((stock) => (
                <motion.div
                  key={stock.symbol}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className="glass border-border/50 hover:border-emerald-500/50 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-lg">{stock.symbol}</h3>
                          <p className="text-xs text-muted-foreground">{stock.name}</p>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => toggleWatchlist(stock.symbol)}
                        >
                          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold">${stock.price.toFixed(2)}</span>
                          <span className={cn("text-sm", getChangeColor(stock.change))}>
                            {formatPercentage(stock.changePercent)}
                          </span>
                        </div>
                        <div className="flex items
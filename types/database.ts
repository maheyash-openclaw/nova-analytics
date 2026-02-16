export interface Stock {
  id: string
  symbol: string
  name: string
  price: number
  change: number
  changePercent: number
  marketCap: number
  volume: number
  high24h: number
  low24h: number
  user_id: string
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

export interface AIInsight {
  id: string
  stock_id: string
  symbol: string
  type: 'sentiment' | 'prediction' | 'analysis'
  content: string
  confidence: number
  created_at: string
  user_id: string
}

export interface Portfolio {
  id: string
  user_id: string
  name: string
  description?: string
  total_value: number
  total_change: number
  total_change_percent: number
  created_at: string
  updated_at: string
}
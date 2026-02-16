-- Supabase Schema for Nova Analytics
-- Run this in Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- STOCKS TABLE (user's watchlist)
CREATE TABLE stocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  symbol TEXT NOT NULL,
  name TEXT NOT NULL,
  -- Cached price data
  price DECIMAL(15,2),
  change DECIMAL(15,2),
  change_percent DECIMAL(8,4),
  market_cap BIGINT,
  volume BIGINT,
  high_24h DECIMAL(15,2),
  low_24h DECIMAL(15,2),
  pe_ratio DECIMAL(8,2),
  sector TEXT,
  -- Timestamps
  last_price_update TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  -- Constraints
  UNIQUE(user_id, symbol)
);

-- AI INSIGHTS TABLE (cached AI analysis)
CREATE TABLE ai_insights (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  stock_id UUID REFERENCES stocks ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('sentiment', 'prediction', 'analysis', 'recommendation')),
  content TEXT NOT NULL,
  confidence DECIMAL(5,2) CHECK (confidence >= 0 AND confidence <= 100),
  target_price DECIMAL(15,2),
  current_price DECIMAL(15,2),
  key_points TEXT[], -- Array of key points
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high')),
  timeframe TEXT,
  expiration_date TIMESTAMPTZ, -- Cache expiry
  model_used TEXT DEFAULT 'kimi-k2.5',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- PORTFOLIOS TABLE
CREATE TABLE portfolios (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  total_value DECIMAL(15,2) DEFAULT 0,
  total_change DECIMAL(15,2) DEFAULT 0,
  total_change_percent DECIMAL(8,4) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- PORTFOLIO STOCKS (holdings)
CREATE TABLE portfolio_stocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  portfolio_id UUID REFERENCES portfolios ON DELETE CASCADE NOT NULL,
  stock_id UUID REFERENCES stocks ON DELETE SET NULL,
  symbol TEXT NOT NULL,
  quantity DECIMAL(15,4) NOT NULL,
  avg_buy_price DECIMAL(15,4) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- GenerateAIInsights function - call this to request fresh AI analysis
CREATE OR REPLACE FUNCTION request_ai_insight(
  p_user_id UUID,
  p_symbol TEXT,
  p_type TEXT DEFAULT 'analysis'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_stock_id UUID;
  v_insight_id UUID;
BEGIN
  -- Get or create stock
  SELECT id INTO v_stock_id FROM stocks WHERE user_id = p_user_id AND symbol = p_symbol;
  
  IF v_stock_id IS NULL THEN
    INSERT INTO stocks (user_id, symbol, name)
    VALUES (p_user_id, p_symbol, p_symbol) -- Name will be updated via API
    RETURNING id INTO v_stock_id;
  END IF;
  
  -- Create insight request
  INSERT INTO ai_insights (
    user_id, stock_id, symbol, type, content, confidence
  ) VALUES (
    p_user_id, v_stock_id, p_symbol, p_type, 'PENDING', 0
  )
  RETURNING id INTO v_insight_id;
  
  RETURN v_insight_id;
END;
$$;

-- RLS Policies

-- Profiles: users can only see/update their own profile
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Insert profile on signup trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Stocks: users can CRUD their own stocks
ALTER TABLE stocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own stocks" ON stocks FOR ALL USING (auth.uid() = user_id);

-- AI Insights: users can view their own insights
ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own insights" ON ai_insights FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own insights" ON ai_insights FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Portfolios: users CRUD own portfolios
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own portfolios" ON portfolios FOR ALL USING (auth.uid() = user_id);

-- Portfolio stocks
ALTER TABLE portfolio_stocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD portfolio stocks" ON portfolio_stocks FOR ALL USING (
  EXISTS (
    SELECT 1 FROM portfolios p WHERE p.id = portfolio_id AND p.user_id = auth.uid()
  )
);

-- Indexes for performance
CREATE INDEX idx_stocks_user_symbol ON stocks(user_id, symbol);
CREATE INDEX idx_stocks_user ON stocks(user_id);
CREATE INDEX idx_ai_insights_user_stock ON ai_insights(user_id, stock_id);
CREATE INDEX idx_ai_insights_symbol ON ai_insights(symbol);
CREATE INDEX idx portfolios_user ON portfolios(user_id);
CREATE INDEX idx_portfolio_stocks_portfolio ON portfolio_stocks(portfolio_id);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_stocks_updated_at BEFORE UPDATE ON stocks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_portfolios_updated_at BEFORE UPDATE ON portfolios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_portfolio_stocks_updated_at BEFORE UPDATE ON portfolio_stocks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

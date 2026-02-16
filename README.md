# Nova Analytics

AI-powered stock research and financial analysis platform built with Next.js 15, Supabase, and multiple LLM providers.

## Features

- **Stock Dashboard** — Real-time stock tracking with Alpaca Markets API
- **AI Analysis** — Multi-model AI insights (Kimi K2.5, OpenRouter, Groq)
- **Portfolio Tracking** — Watchlist and portfolio management
- **Authentication** — Secure auth with Supabase
- **Responsive Design** — Dark mode UI with Tailwind CSS

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Auth**: Supabase SSR
- **State**: Zustand + TanStack Query
- **Charts**: Recharts
- **APIs**: Alpaca Markets (stocks), Moonshot/OpenRouter/Groq (AI)

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/yashmahe/nova-analytics.git
   cd nova-analytics
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.local.example .env.local
   # Edit .env.local with your API keys
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

## Environment Variables

| Variable | Description | Source |
|----------|-------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Supabase Dashboard |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Supabase Dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role | Supabase Dashboard |
| `ALPACA_API_KEY` | Alpaca API key | Alpaca Markets |
| `ALPACA_SECRET_KEY` | Alpaca secret | Alpaca Markets |
| `MOONSHOT_API_KEY` | Moonshot AI key | Moonshot AI |
| `OPENROUTER_API_KEY` | OpenRouter key | OpenRouter |
| `GROQ_API_KEY` | Groq API key | Groq |

## License

MIT

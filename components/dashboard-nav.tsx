'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { 
  LayoutDashboard, 
  LineChart, 
  Brain, 
  User, 
  Settings,
  LogOut
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Stocks', href: '/dashboard/stocks', icon: LineChart },
  { name: 'AI Insights', href: '/dashboard/insights', icon: Brain },
  { name: 'Profile', href: '/dashboard/profile', icon: User },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
]

export function DashboardNav({ user }: { user: { email: string } }) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col glass border-r border-border">
      <div className="flex h-16 items-center gap-2 px-6 border-b border-border">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-amber-500" />
        <span className="font-bold text-lg">Nova</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-4 py-4">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive 
                  ? 'bg-emerald-500/10 text-emerald-500' 
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          )
        })}
      </div>
      <div className="border-t border-border p-4">
        <div className="mb-4 px-3 py-2">
          <p className="text-sm text-muted-foreground truncate">{user.email}</p>
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start" 
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  )
}
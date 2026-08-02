import { NavLink } from 'react-router-dom'
import { UtensilsCrossed, Leaf, BookOpen, User } from 'lucide-react'

interface Tab {
  to: string
  label: string
  Icon: React.ComponentType<{ className?: string }>
  end?: boolean
}

const TABS: Tab[] = [
  { to: '/', label: '点餐', Icon: UtensilsCrossed, end: true },
  { to: '/ingredients', label: '食材', Icon: Leaf },
  { to: '/recipes', label: '菜谱', Icon: BookOpen },
  { to: '/settings', label: '我的', Icon: User },
]

export default function BottomNav() {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30
                 bg-white/70 backdrop-blur-2xl
                 border-t border-gray-200/50 pb-safe"
    >
      <div className="mx-auto max-w-md grid grid-cols-4">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 transition-all duration-200 ${
                isActive ? 'text-[var(--apple-blue)]' : 'text-gray-400'
              }`
            }
          >
            {({ isActive }) => (
              <div className="flex flex-col items-center gap-0.5">
                <t.Icon className={`w-[22px] h-[22px] transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} />
                <span
                  className={`text-[10px] font-medium transition-all duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-60'
                  }`}
                >
                  {t.label}
                </span>
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-[var(--apple-blue)] mt-0.5 animate-scaleIn" />
                )}
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

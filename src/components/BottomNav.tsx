import { NavLink } from 'react-router-dom'

interface Tab {
  to: string
  icon: string
  label: string
  end?: boolean
}

const TABS: Tab[] = [
  { to: '/', icon: '🍽️', label: '点餐', end: true },
  { to: '/ingredients', icon: '🥬', label: '食材' },
  { to: '/recipes', icon: '📖', label: '菜谱' },
  { to: '/settings', icon: '⚙️', label: '我的' },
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
                <span className={`text-[22px] transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}>
                  {t.icon}
                </span>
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

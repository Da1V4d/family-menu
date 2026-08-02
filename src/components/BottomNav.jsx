import { NavLink } from 'react-router-dom'

const TABS = [
  { to: '/', icon: '🍽️', label: '点餐' },
  { to: '/ingredients', icon: '🥬', label: '食材' },
  { to: '/recipes', icon: '📖', label: '菜谱' },
  { to: '/settings', icon: '⚙️', label: '我的' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-gray-100 pb-safe">
      <div className="mx-auto max-w-md grid grid-cols-4">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center py-2 text-xs ${isActive ? 'text-orange-500 font-medium' : 'text-gray-400'}`
            }
          >
            <span className="text-xl leading-6">{t.icon}</span>
            {t.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

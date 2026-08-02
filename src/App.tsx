import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from './store'
import Login from './pages/Login'
import Order from './pages/Order'
import Ingredients from './pages/Ingredients'
import Recipes from './pages/Recipes'
import Settings from './pages/Settings'
import BottomNav from './components/BottomNav'

export default function App() {
  const { user } = useApp()

  if (!user) return <Login />

  return (
    <div className="mx-auto max-w-md min-h-screen flex flex-col bg-[var(--apple-bg)]">
      <main className="flex-1 pb-20">
        <Routes>
          <Route path="/" element={<Order />} />
          <Route path="/ingredients" element={<Ingredients />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}

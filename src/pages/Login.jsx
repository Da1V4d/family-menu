import { useState } from 'react'
import { useApp } from '../store'
import { USERS } from '../config'

export default function Login() {
  const { login } = useApp()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!username || !password) return setError('请输入用户名和密码')
    setBusy(true)
    setError('')
    const err = await login(username, password)
    if (err) setError(err)
    setBusy(false)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-8">
      <div className="text-6xl mb-4">🍚</div>
      <h1 className="text-2xl font-bold mb-1">家庭点餐</h1>
      <p className="text-gray-400 text-sm mb-8">今天吃点什么好呢？</p>

      <form onSubmit={submit} className="w-full max-w-xs space-y-3">
        <input
          className="input"
          placeholder="用户名"
          autoCapitalize="none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="input"
          type="password"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? '登录中…' : '登录'}
        </button>
      </form>

      <div className="mt-10 flex gap-6 text-sm text-gray-400">
        {USERS.map((u) => (
          <button key={u.username} onClick={() => setUsername(u.username)} className="flex flex-col items-center gap-1">
            <span className="text-3xl">{u.avatar}</span>
            {u.displayName}
          </button>
        ))}
      </div>
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { useApp } from '../store'
import { USERS } from '../config'

export default function Login() {
  const { login } = useApp()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username || !password) return setError('请输入用户名和密码')
    setBusy(true)
    setError('')
    const err = await login(username, password)
    if (err) setError(err)
    setBusy(false)
  }

  const quickFill = (u: typeof USERS[number]) => {
    setUsername(u.username)
    setError('')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-8 bg-[var(--apple-bg)]">
      {/* 顶部 Logo 区域 */}
      <div className="animate-fadeUp">
        <div className="w-24 h-24 rounded-3xl bg-white flex items-center justify-center mb-6 mx-auto"
             style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.08)' }}>
          <span className="text-5xl">🍚</span>
        </div>
      </div>

      <div className="text-center mb-10 animate-fadeUp" style={{ animationDelay: '100ms' }}>
        <h1 className="text-3xl font-bold text-gray-900 mb-1.5 tracking-tight">家庭点餐</h1>
        <p className="text-[var(--apple-secondary)] text-base">今天吃点什么好呢？</p>
      </div>

      {/* 登录表单 */}
      <form
        onSubmit={submit}
        className="w-full max-w-xs space-y-4 animate-fadeUp"
        style={{ animationDelay: '200ms' }}
      >
        <div className="space-y-3">
          <input
            className="input"
            placeholder="用户名"
            autoCapitalize="none"
            autoCorrect="off"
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
        </div>

        {error && (
          <p className="text-[var(--apple-red)] text-sm text-center animate-fadeIn">{error}</p>
        )}

        <button className="btn-primary w-full !py-3 text-base" disabled={busy}>
          {busy ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              登录中…
            </span>
          ) : (
            '登 录'
          )}
        </button>
      </form>

      {/* 快速登录 */}
      <div className="mt-12 flex gap-8 animate-fadeUp" style={{ animationDelay: '300ms' }}>
        {USERS.map((u) => (
          <button
            key={u.username}
            onClick={() => quickFill(u)}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl
                       active:bg-white/60 transition-all duration-200"
          >
            <span className="text-4xl">{u.avatar}</span>
            <span className="text-xs text-[var(--apple-secondary)]">{u.displayName}</span>
          </button>
        ))}
      </div>

      {/* 提示 */}
      <p className="mt-8 text-xs text-[var(--apple-tertiary)] text-center leading-5">
        点击家庭成员头像可快速填入用户名
        <br />
        默认密码：dw123456 / zwc123456
      </p>
    </div>
  )
}

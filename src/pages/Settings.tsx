import { useState } from 'react'
import { useApp } from '../store'
import { getSettings, saveSettings, verifyToken } from '../lib/storage'
import { User, Cloud, LogOut, Check, X } from 'lucide-react'

export default function Settings() {
  const { user, logout, syncState, syncMsg, syncFromRemote, doPush } = useApp()
  const settings = getSettings()
  const [token, setToken] = useState(settings.token || '')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const userName = user?.displayName ?? ''
  const username = user?.username ?? ''

  const avatarColor = (() => {
    const colors = ['bg-blue-500', 'bg-orange-500', 'bg-green-500', 'bg-purple-500']
    let h = 0
    for (let i = 0; i < username.length; i++) h = (h << 5) - h + username.charCodeAt(i)
    return colors[Math.abs(h) % colors.length]
  })()

  const saveToken = async () => {
    const t = token.trim()
    if (!t) return
    setBusy(true)
    setMsg('')
    try {
      await verifyToken(t)
      if (t !== settings.token) saveSettings({ token: t, gistId: settings.gistId || '' })
      else saveSettings({ token: t })
      setMsg('Token 有效，已保存')
      try {
        const remote = await syncFromRemote()
        if (!remote) {
          await doPush()
          setMsg('Token 已保存，已把本地数据同步到新 Gist')
        }
      } catch {
        /* 拉取失败时下次自动重试 */
      }
    } catch (e) {
      setMsg(`验证失败：${(e as Error).message}`)
    }
    setBusy(false)
  }

  const unlinkGist = () => {
    saveSettings({ gistId: '' })
    setMsg('已解除 Gist 绑定，下次保存会新建 Gist')
  }

  const stateText: Record<string, { text: string; color: string }> = {
    idle: { text: '未同步', color: 'text-gray-400' },
    syncing: { text: '同步中…', color: 'text-[var(--apple-blue)]' },
    ok: { text: '已同步', color: 'text-[var(--apple-green)]' },
    error: { text: '同步失败', color: 'text-[var(--apple-red)]' },
  }

  const state = stateText[syncState] ?? stateText.idle

  return (
    <div className="pb-24">
      {/* 标题 */}
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">设置</h1>
      </div>

      {/* 个人信息卡 */}
      <div className="px-5 mb-3">
        <div className="card p-5 flex items-center gap-4 animate-fadeUp" style={{ animationDelay: '50ms' }}>
          <div className={`w-14 h-14 rounded-full ${avatarColor} flex items-center justify-center text-white text-xl font-medium flex-shrink-0`}>
            {userName.charAt(0)}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900 text-lg">{userName}</p>
            <p className="text-sm text-[var(--apple-secondary)]">@{username}</p>
          </div>
          <button
            className="text-sm text-[var(--apple-red)] font-medium active:opacity-60 transition-opacity px-3 py-1.5 rounded-lg active:bg-red-50 flex items-center gap-1.5"
            onClick={logout}
          >
            <LogOut className="w-4 h-4" />
            退出
          </button>
        </div>
      </div>

      {/* 云端同步卡片 */}
      <div className="px-5 mb-3">
        <div className="card p-5 animate-fadeUp" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2.5 mb-1">
            <Cloud className="w-5 h-5 text-[var(--apple-blue)]" />
            <p className="font-semibold text-gray-900">云端同步</p>
          </div>
          <p className="text-sm text-[var(--apple-secondary)] mb-4 leading-relaxed">
            填入 GitHub Token 后，数据自动同步到私有 Gist，多台设备共享库存和点餐。
          </p>

          <input
            className="input mb-3 text-sm"
            type="password"
            placeholder="github_pat_…"
            value={token}
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(e) => setToken(e.target.value)}
          />

          <div className="flex gap-3">
            <button
              className="btn-primary flex-1 !py-2.5 text-sm"
              disabled={busy || !token.trim()}
              onClick={saveToken}
            >
              {busy ? '验证中…' : '保存并同步'}
            </button>
            {settings.token && (
              <button
                className="btn-secondary !py-2.5 text-sm"
                onClick={() =>
                  syncFromRemote()
                    .then(() => setMsg('已拉取最新数据'))
                    .catch((e) => setMsg(`同步失败：${(e as Error).message}`))
                }
              >
                立即同步
              </button>
            )}
          </div>

          {msg && (
            <div className={`flex items-center gap-1.5 text-sm mt-3 animate-fadeIn ${
              msg.includes('失败') ? 'text-[var(--apple-red)]' : 'text-gray-700'
            }`}>
              {msg.includes('失败') ? (
                <X className="w-4 h-4 flex-shrink-0" />
              ) : (
                <Check className="w-4 h-4 flex-shrink-0 text-[var(--apple-green)]" />
              )}
              <span>{msg}</span>
            </div>
          )}

          {settings.gistId && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-[var(--apple-tertiary)] break-all mb-1">
                Gist ID: {settings.gistId}
              </p>
              <button
                className="text-xs text-[var(--apple-red)] font-medium active:opacity-60"
                onClick={unlinkGist}
              >
                解绑 Gist
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 同步状态卡片 */}
      <div className="px-5 mb-3">
        <div className="card p-5 animate-fadeUp" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[var(--apple-secondary)]" />
              <p className="text-sm text-[var(--apple-secondary)]">同步状态</p>
            </div>
            <p className={`text-sm font-medium ${state.color}`}>
              {state.text}
              {syncMsg && <span className="font-normal text-[var(--apple-tertiary)]"> · {syncMsg}</span>}
            </p>
          </div>
          <div className="mt-3 h-1 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                syncState === 'ok'
                  ? 'bg-[var(--apple-green)] w-full'
                  : syncState === 'syncing'
                  ? 'bg-[var(--apple-blue)] w-2/3 animate-pulse'
                  : syncState === 'error'
                  ? 'bg-[var(--apple-red)] w-full'
                  : 'bg-transparent w-0'
              }`}
            />
          </div>
        </div>
      </div>

      {/* 提示卡片 */}
      <div className="px-5">
        <div className="card p-5 animate-fadeUp" style={{ animationDelay: '200ms' }}>
          <p className="text-sm text-[var(--apple-secondary)] leading-relaxed">
            未配置 Token 时，数据仅保存在本设备的浏览器中。
            <br />
            到 GitHub → Settings → Developer settings → Personal access tokens 生成，勾选{' '}
            <span className="font-mono bg-gray-100 px-1 rounded text-xs">gist</span> 权限即可。
          </p>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useApp } from '../store'
import { getSettings, saveSettings, verifyToken } from '../lib/storage'

export default function Settings() {
  const { user, logout, syncState, syncMsg, syncFromRemote, doPush } = useApp()
  const settings = getSettings()
  const [token, setToken] = useState(settings.token || '')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const saveToken = async () => {
    const t = token.trim()
    if (!t) return
    setBusy(true)
    setMsg('')
    try {
      await verifyToken(t)
      // 换了新 token 就清掉旧 gistId，首次保存会重新创建/需手动填写已有 id
      if (t !== settings.token) saveSettings({ token: t, gistId: settings.gistId || '' })
      else saveSettings({ token: t })
      setMsg('✅ Token 有效，已保存')
      try {
        const remote = await syncFromRemote()
        if (!remote) {
          await doPush()
          setMsg('✅ Token 已保存，已把本地数据同步到新 Gist')
        }
      } catch { /* 拉取失败时下次自动重试 */ }
    } catch (e) {
      setMsg(`❌ ${e.message}`)
    }
    setBusy(false)
  }

  const unlinkGist = () => {
    saveSettings({ gistId: '' })
    setMsg('已解除 Gist 绑定，下次保存会新建 Gist')
  }

  const stateText = { idle: '未同步', syncing: '同步中…', ok: '已同步', error: '同步失败' }[syncState]

  return (
    <div className="px-4 pt-4">
      <h1 className="text-xl font-bold mb-4">⚙️ 我的</h1>

      <div className="card p-4 flex items-center gap-3 mb-4">
        <span className="text-4xl">{user.avatar}</span>
        <div className="flex-1">
          <p className="font-semibold">{user.displayName}</p>
          <p className="text-sm text-gray-400">@{user.username}</p>
        </div>
        <button className="btn-ghost !py-1.5 text-sm" onClick={logout}>退出</button>
      </div>

      <div className="card p-4 mb-4">
        <p className="font-semibold mb-1">☁️ 云端同步（GitHub Gist）</p>
        <p className="text-xs text-gray-400 mb-3">
          填入 GitHub Token 后，数据自动同步到私有 Gist，两台手机共享库存和点餐。
          到 GitHub → Settings → Developer settings → Personal access tokens 生成，勾选 gist 权限即可。
        </p>
        <input className="input mb-2 text-sm" type="password" placeholder="github_pat_…" value={token}
          autoCapitalize="none" onChange={(e) => setToken(e.target.value)} />
        <div className="flex gap-2">
          <button className="btn-primary flex-1 !py-2 text-sm" disabled={busy || !token.trim()} onClick={saveToken}>
            {busy ? '验证中…' : '保存并同步'}
          </button>
          {settings.token && (
            <button className="btn-ghost !py-2 text-sm" onClick={() => syncFromRemote().then(() => setMsg('✅ 已拉取最新数据')).catch((e) => setMsg(`❌ ${e.message}`))}>
              立即同步
            </button>
          )}
        </div>
        {msg && <p className="text-sm mt-2">{msg}</p>}
        {settings.gistId && (
          <p className="text-xs text-gray-400 mt-2 break-all">
            Gist: {settings.gistId}
            <button className="text-orange-500 ml-2" onClick={unlinkGist}>解绑</button>
          </p>
        )}
      </div>

      <div className="card p-4">
        <p className="text-sm text-gray-500">
          同步状态：<span className={syncState === 'error' ? 'text-red-500' : 'text-green-600'}>{stateText}</span>
          {syncMsg && <span className="text-gray-400"> · {syncMsg}</span>}
        </p>
        <p className="text-xs text-gray-400 mt-2">未配置 Token 时数据只保存在本设备浏览器里。</p>
      </div>
    </div>
  )
}

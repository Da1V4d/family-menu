import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { APP, USERS } from './config'
import { loadLocal, saveLocal, pullRemote, pushRemote, getSettings } from './lib/storage'
import { seedData } from './lib/data'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function AppProvider({ children }) {
  const [data, setData] = useState(() => loadLocal() || seedData())
  const [user, setUser] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(APP.sessionKey))
      if (s && Date.now() - s.at < APP.sessionDays * 864e5) {
        const u = USERS.find((x) => x.username === s.username)
        if (u) return u
      }
    } catch { /* ignore */ }
    return null
  })
  const [syncState, setSyncState] = useState('idle') // idle | syncing | ok | error
  const [syncMsg, setSyncMsg] = useState('')
  const pushTimer = useRef(null)
  const dataRef = useRef(data)
  dataRef.current = data

  /** 更新数据：立即落本地，防抖推 Gist */
  const update = useCallback((mutator) => {
    setData((prev) => {
      const next = structuredClone(prev)
      mutator(next)
      next.updatedAt = Date.now()
      saveLocal(next)
      clearTimeout(pushTimer.current)
      pushTimer.current = setTimeout(() => doPush(next), 1500)
      return next
    })
  }, [])

  const doPush = useCallback(async (d) => {
    if (!getSettings().token) return
    setSyncState('syncing')
    try {
      await pushRemote(d)
      setSyncState('ok')
      setSyncMsg('已同步')
    } catch (e) {
      setSyncState('error')
      setSyncMsg(e.message)
    }
  }, [])

  /** 从云端拉取（覆盖本地） */
  const syncFromRemote = useCallback(async () => {
    setSyncState('syncing')
    try {
      const remote = await pullRemote()
      if (remote) {
        setData(remote)
        saveLocal(remote)
      }
      setSyncState('ok')
      setSyncMsg(remote ? '已拉取最新数据' : '云端暂无数据')
      return remote
    } catch (e) {
      setSyncState('error')
      setSyncMsg(e.message)
      throw e
    }
  }, [])

  // 启动时拉一次，之后定时拉（多设备同步）
  useEffect(() => {
    if (!getSettings().token) return
    syncFromRemote().catch(() => {})
    const t = setInterval(() => syncFromRemote().catch(() => {}), APP.syncInterval)
    return () => clearInterval(t)
  }, [syncFromRemote])

  const login = useCallback(async (username, password) => {
    const u = USERS.find((x) => x.username === username.trim().toLowerCase())
    if (!u) return '用户不存在'
    const hash = await sha256(password)
    if (hash !== u.passwordHash) return '密码不对，再想想~'
    localStorage.setItem(APP.sessionKey, JSON.stringify({ username: u.username, at: Date.now() }))
    setUser(u)
    return null
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(APP.sessionKey)
    setUser(null)
  }, [])

  return (
    <Ctx.Provider value={{ data, update, user, login, logout, syncState, syncMsg, syncFromRemote, doPush: () => doPush(dataRef.current) }}>
      {children}
    </Ctx.Provider>
  )
}

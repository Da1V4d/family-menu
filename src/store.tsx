import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { APP, USERS } from './config'
import { getSettings, loadLocal, pullRemote, pushRemote, saveLocal } from './lib/storage'
import { migrateData, seedData } from './lib/data'
import type { Account, AppData, SyncState } from './types'

interface AppContextValue {
  data: AppData
  update: (mutator: (draft: AppData) => void) => void
  user: Account | null
  login: (username: string, password: string) => Promise<string | null>
  logout: () => void
  syncState: SyncState
  syncMsg: string
  syncFromRemote: () => Promise<AppData | null | undefined>
  doPush: () => void
}

const Ctx = createContext<AppContextValue | null>(null)

export const useApp = (): AppContextValue => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp 必须在 AppProvider 内使用')
  return ctx
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const STALE_DATA_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

/** 本地数据是否含图片（旧版无图片时需要重置以获取新版数据） */
function hasNoImages(d: AppData): boolean {
  return d.recipes.length > 0 && d.recipes.every((r) => !r.image)
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => {
    const local = loadLocal()
    if (!local) return seedData()
    // 超过 30 天且没有图片 → 旧数据，清除后使用新版 seed
    if (Date.now() - local.updatedAt > STALE_DATA_MS && hasNoImages(local)) {
      localStorage.removeItem(APP.dataKey)
      return seedData()
    }
    const migrated = migrateData(local)
    saveLocal(migrated)
    return migrated
  })
  const [user, setUser] = useState<Account | null>(() => {
    try {
      const raw = localStorage.getItem(APP.sessionKey)
      if (!raw) return null
      const s = JSON.parse(raw) as { username: string; at: number }
      if (Date.now() - s.at >= APP.sessionDays * 864e5) return null
      const u = USERS.find((x) => x.username === s.username)
      return u || null
    } catch {
      return null
    }
  })
  const [syncState, setSyncState] = useState<SyncState>('idle')
  const [syncMsg, setSyncMsg] = useState('')
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const update = useCallback((mutator: (draft: AppData) => void) => {
    setData((prev) => {
      const next: AppData = structuredClone(prev)
      mutator(next)
      next.updatedAt = Date.now()
      saveLocal(next)
      if (pushTimer.current) clearTimeout(pushTimer.current)
      pushTimer.current = setTimeout(() => doPush(next), 1500)
      return next
    })
  }, [])

  const doPush = useCallback(async (d: AppData) => {
    if (!getSettings().token) return
    setSyncState('syncing')
    try {
      await pushRemote(d)
      setSyncState('ok')
      setSyncMsg('已同步')
    } catch (e) {
      setSyncState('error')
      setSyncMsg((e as Error).message)
    }
  }, [])

  const syncFromRemote = useCallback(async () => {
    setSyncState('syncing')
    try {
      const remote = await pullRemote()
      if (remote) {
        const migrated = migrateData(remote)
        setData(migrated)
        saveLocal(migrated)
      }
      setSyncState('ok')
      setSyncMsg(remote ? '已拉取最新数据' : '云端暂无数据')
      return remote
    } catch (e) {
      setSyncState('error')
      setSyncMsg((e as Error).message)
      throw e
    }
  }, [])

  useEffect(() => {
    if (!getSettings().token) return
    syncFromRemote().catch(() => {})
    const t = setInterval(() => syncFromRemote().catch(() => {}), APP.syncInterval)
    return () => clearInterval(t)
  }, [syncFromRemote])

  const login = useCallback(async (username: string, password: string): Promise<string | null> => {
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
    <Ctx.Provider
      value={{
        data,
        update,
        user,
        login,
        logout,
        syncState,
        syncMsg,
        syncFromRemote,
        doPush: () => doPush(dataRef.current),
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

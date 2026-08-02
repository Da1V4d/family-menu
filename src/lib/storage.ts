import { APP } from '../config'
import type { AppData, Settings } from '../types'

// ---------- 本地缓存 ----------
export function loadLocal(): AppData | null {
  try {
    const raw = localStorage.getItem(APP.dataKey)
    return raw ? (JSON.parse(raw) as AppData) : null
  } catch {
    return null
  }
}

export function saveLocal(data: AppData): void {
  localStorage.setItem(APP.dataKey, JSON.stringify(data))
}

// ---------- 设置 ----------
export function getSettings(): Settings {
  try {
    const raw = localStorage.getItem(APP.settingsKey)
    return raw ? (JSON.parse(raw) as Settings) : {}
  } catch {
    return {}
  }
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next: Settings = { ...getSettings(), ...patch }
  localStorage.setItem(APP.settingsKey, JSON.stringify(next))
  return next
}

// ---------- Gist API ----------
const API = 'https://api.github.com'

function headers(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

export async function verifyToken(token: string): Promise<unknown> {
  const res = await fetch(`${API}/user`, { headers: headers(token) })
  if (!res.ok) throw new Error(`Token 校验失败（${res.status}）`)
  return res.json()
}

export async function pullRemote(): Promise<AppData | null> {
  const { token, gistId } = getSettings()
  if (!token || !gistId) return null
  const res = await fetch(`${API}/gists/${gistId}`, { headers: headers(token) })
  if (!res.ok) throw new Error(`拉取失败（${res.status}）`)
  const gist = (await res.json()) as {
    files?: Record<string, { content?: string }>
  }
  const file = gist.files?.[APP.gistFile]
  if (!file?.content) return null
  return JSON.parse(file.content) as AppData
}

export async function pushRemote(
  data: AppData,
): Promise<{ ok?: true; skipped?: true; gistId?: string }> {
  const { token, gistId } = getSettings()
  if (!token) return { skipped: true }

  const body = {
    description: APP.gistDescription,
    files: { [APP.gistFile]: { content: JSON.stringify(data, null, 2) } },
  }

  if (gistId) {
    const res = await fetch(`${API}/gists/${gistId}`, {
      method: 'PATCH',
      headers: headers(token),
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`同步失败（${res.status}）`)
    return { ok: true }
  }

  const res = await fetch(`${API}/gists`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ ...body, public: false }),
  })
  if (!res.ok) throw new Error(`创建 Gist 失败（${res.status}）`)
  const gist = (await res.json()) as { id: string }
  saveSettings({ gistId: gist.id })
  return { ok: true, gistId: gist.id }
}

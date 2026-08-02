import { APP } from '../config'

/**
 * 存储层：localStorage 为本地缓存与兜底，GitHub Gist 为云端同步。
 * - 未配置 Token 时仅本地可用（单设备）。
 * - 配置 Token 后首次保存自动创建私有 Gist，之后读写都走该 Gist。
 */

// ---------- 设置（Token / GistId） ----------
export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(APP.settingsKey)) || {}
  } catch {
    return {}
  }
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch }
  localStorage.setItem(APP.settingsKey, JSON.stringify(next))
  return next
}

// ---------- 本地缓存 ----------
export function loadLocal() {
  try {
    const raw = localStorage.getItem(APP.dataKey)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveLocal(data) {
  localStorage.setItem(APP.dataKey, JSON.stringify(data))
}

// ---------- Gist API ----------
const API = 'https://api.github.com'

function headers(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

/** 验证 Token 是否有效，返回用户信息 */
export async function verifyToken(token) {
  const res = await fetch(`${API}/user`, { headers: headers(token) })
  if (!res.ok) throw new Error(`Token 校验失败（${res.status}）`)
  return res.json()
}

/** 从 Gist 拉取数据；返回 null 表示未配置或 Gist 中还没有数据文件 */
export async function pullRemote() {
  const { token, gistId } = getSettings()
  if (!token || !gistId) return null
  const res = await fetch(`${API}/gists/${gistId}`, { headers: headers(token) })
  if (!res.ok) throw new Error(`拉取失败（${res.status}）`)
  const gist = await res.json()
  const file = gist.files?.[APP.gistFile]
  if (!file?.content) return null
  return JSON.parse(file.content)
}

/**
 * 写回 Gist。没有 gistId 时自动创建私有 Gist 并把 id 存回设置。
 */
export async function pushRemote(data) {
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
  const gist = await res.json()
  saveSettings({ gistId: gist.id })
  return { ok: true, gistId: gist.id }
}

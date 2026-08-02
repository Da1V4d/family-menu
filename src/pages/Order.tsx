import { useMemo, useState } from 'react'
import { useApp } from '../store'
import { APP, MEALS, USERS } from '../config'
import { confirmOrder, rankVotes, reopenOrder, todayStr, toggleVote } from '../lib/data'
import { recipeAvailability } from '../lib/data'
import Modal from '../components/Modal'
import type { Recipe, RecipeAvailability } from '../types'

interface RecipeWithAvailability extends Recipe {
  avail: RecipeAvailability
}

export default function Order() {
  const { data, update, user } = useApp()
  const [meal, setMeal] = useState(() => (new Date().getHours() < 14 ? 'lunch' : 'dinner'))
  const [tip, setTip] = useState('')
  const [confirming, setConfirming] = useState(false)
  const date = todayStr()

  const order = data.orders.find((o) => o.date === date && o.meal === meal)

  const { available, unavailable }: { available: RecipeWithAvailability[]; unavailable: RecipeWithAvailability[] } =
    useMemo(() => {
      const list: RecipeWithAvailability[] = data.recipes
        .filter((r) => r.meal.includes(meal))
        .map((r) => ({ ...r, avail: recipeAvailability(r, data.ingredients) }))
      return {
        available: list.filter((r) => r.avail.available),
        unavailable: list.filter((r) => !r.avail.available),
      }
    }, [data, meal, data.recipes, data.ingredients])

  const ranked = order ? rankVotes(order) : []
  const voteCount = (rid: string) =>
    Object.values(order?.votes || {}).filter((ids) => ids.includes(rid)).length
  const myVotes = order?.votes?.[user!.username] || []

  const toast = (msg: string) => {
    setTip(msg)
    setTimeout(() => setTip(''), 2000)
  }

  const vote = (rid: string) => {
    let err: string | null = null
    update((d) => {
      err = toggleVote(d, date, meal, user!.username, rid)
    })
    if (err) toast(err)
  }

  const doConfirm = () => {
    let err: string | null = null
    update((d) => {
      err = confirmOrder(d, date, meal)
    })
    toast(err || '菜单已确认，食材已扣减 🎉')
    setConfirming(false)
  }

  const doReopen = () => {
    let err: string | null = null
    update((d) => {
      err = reopenOrder(d, date, meal)
    })
    toast(err || '已取消确认，食材已返还')
  }

  const voterName = (rid: string) =>
    USERS.filter((u) => (order?.votes?.[u.username] || []).includes(rid))
      .map((u) => u.avatar)
      .join('')

  const mealInfo = MEALS.find((m) => m.id === meal)
  const previewTop = ranked
    .slice(0, APP.topNConfirm)
    .map((r) => data.recipes.find((x) => x.id === r.recipeId))
    .filter((r): r is Recipe => Boolean(r))

  return (
    <div className="px-5 pt-5 pb-24">
      {/* 页面标题 */}
      <div className="mb-5 animate-fadeUp">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">今天吃什么</h1>
        <p className="text-[var(--apple-secondary)] text-sm mt-1">
          {date} · {user!.displayName}
        </p>
      </div>

      {/* 餐别切换 - 苹果分段控件 */}
      <div className="flex bg-white/60 backdrop-blur-xl rounded-2xl p-1 mb-6 animate-fadeUp"
           style={{ animationDelay: '50ms' }}>
        {MEALS.map((m) => (
          <button
            key={m.id}
            onClick={() => setMeal(m.id)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
              meal === m.id
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-[var(--apple-secondary)]'
            }`}
            style={meal === m.id ? { boxShadow: '0 2px 8px rgba(0,0,0,0.08)' } : undefined}
          >
            <span className="mr-1.5">{m.icon}</span>
            {m.name}
          </button>
        ))}
      </div>

      {/* Toast 提示 */}
      {tip && (
        <div className="fixed top-4 inset-x-0 z-40 flex justify-center px-4 animate-fadeUp">
          <div className="bg-gray-900/80 backdrop-blur text-white text-sm rounded-full px-5 py-2.5 shadow-lg">
            {tip}
          </div>
        </div>
      )}

      {/* 已确认状态 */}
      {order?.status === 'confirmed' ? (
        <div className="animate-fadeUp">
          <div className="card p-5 mb-4">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">✅</span>
              <p className="font-semibold text-gray-900">{mealInfo?.name} 菜单已定</p>
            </div>
            <div className="space-y-3 stagger">
              {order.confirmed.map((rid, i) => {
                const r = data.recipes.find((x) => x.id === rid)
                if (!r) return null
                return (
                  <div
                    key={rid}
                    className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3 animate-fadeUp"
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <span className="text-3xl">{r.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{r.name}</p>
                      {r.steps && <p className="text-xs text-[var(--apple-secondary)] truncate mt-0.5">{r.steps}</p>}
                    </div>
                    <span className="text-xs text-[var(--apple-secondary)] flex-shrink-0 tabular-nums">
                      {voteCount(rid)} 票
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-[var(--apple-tertiary)] mt-4">食材已自动扣减，开饭啦~</p>
          </div>
          <button
            className="w-full py-3 rounded-xl text-[var(--apple-blue)] font-medium
                       active:bg-black/5 transition-colors text-sm"
            onClick={doReopen}
          >
            取消确认（返还食材，重新投票）
          </button>
        </div>
      ) : (
        /* 投票状态 */
        <div>
          {/* 头部信息 */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-[var(--apple-secondary)]">
              可点 <span className="font-semibold text-gray-900">{available.length}</span> 道 · 已投{' '}
              <span className="font-semibold text-gray-900">{myVotes.length}</span>/{APP.maxVotesPerUser}
            </p>
            <button
              className="text-sm text-[var(--apple-blue)] font-medium active:opacity-60 transition-opacity"
              onClick={() => setConfirming(true)}
            >
              确认菜单 ›
            </button>
          </div>

          {available.length === 0 && (
            <div className="card p-10 text-center animate-fadeUp">
              <p className="text-5xl mb-3">🛒</p>
              <p className="text-[var(--apple-secondary)]">没有可点的菜</p>
              <p className="text-xs text-[var(--apple-tertiary)] mt-1">
                先去补充食材或添加菜谱吧
              </p>
            </div>
          )}

          {/* 可点菜品列表 */}
          <div className="space-y-3 mb-6 stagger">
            {available.map((r, i) => {
              const voted = myVotes.includes(r.id)
              const n = voteCount(r.id)
              return (
                <button
                  key={r.id}
                  onClick={() => vote(r.id)}
                  className={`card w-full flex items-center gap-3 px-4 py-3.5 text-left
                             transition-all duration-300 animate-fadeUp ${
                               voted ? 'ring-2 ring-[var(--apple-blue)] !bg-blue-50/30' : 'active:bg-gray-50'
                             }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  {r.image ? (
                    <img src={r.image} alt="" className="w-13 h-13 rounded-2xl object-cover" loading="lazy" />
                  ) : (
                    <div className="w-13 h-13 rounded-2xl bg-gray-50 flex items-center justify-center text-3xl">
                      {r.icon}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">{r.name}</p>
                    <p className="text-xs text-[var(--apple-secondary)] truncate mt-0.5">
                      {r.main.map((m) => m.name).join('、')}
                    </p>
                    {r.avail.missingAux.length > 0 && (
                      <p className="text-xs text-amber-600 mt-0.5">缺辅料：{r.avail.missingAux.join('、')}</p>
                    )}
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                        n > 0 && voted
                          ? 'bg-[var(--apple-blue)] text-white'
                          : voted
                          ? 'bg-[var(--apple-blue)] text-white'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {n || ''}
                    </div>
                    <span className="text-xs">
                      {voterName(r.id) || <span className="text-[var(--apple-tertiary)]">投票</span>}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          {/* 缺料菜品 */}
          {unavailable.length > 0 && (
            <div className="animate-fadeUp">
              <p className="section-title">缺主料，暂不可点</p>
              <div className="space-y-2 opacity-50">
                {unavailable.map((r) => (
                  <div key={r.id} className="card flex items-center gap-3 px-4 py-3">
                    <span className="text-3xl grayscale">{r.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-500">{r.name}</p>
                      <p className="text-xs text-[var(--apple-red)]">缺：{r.avail.missingMain.join('、')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 确认菜单弹窗 */}
      <Modal open={confirming} title={`确认${mealInfo?.name}菜单`} onClose={() => setConfirming(false)}>
        {ranked.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-4xl mb-3">🗳️</p>
            <p className="text-[var(--apple-secondary)]">还没有人投票，先投几道菜吧~</p>
          </div>
        ) : (
          <div className="animate-fadeUp">
            <p className="text-sm text-[var(--apple-secondary)] mb-4">
              按票数取前 <span className="font-semibold text-gray-900">{APP.topNConfirm}</span> 名，确认后立即扣减食材：
            </p>
            <div className="space-y-3 mb-6 stagger">
              {previewTop.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3 animate-fadeUp"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <span className="text-[var(--apple-blue)] font-bold w-5 text-center">{i + 1}</span>
                  <span className="text-2xl">{r.icon}</span>
                  <span className="flex-1 font-medium text-gray-900">{r.name}</span>
                  <span className="text-sm text-[var(--apple-secondary)] tabular-nums">{voteCount(r.id)} 票</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setConfirming(false)}>
                再想想
              </button>
              <button className="btn-primary flex-1" onClick={doConfirm}>
                确认下单
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

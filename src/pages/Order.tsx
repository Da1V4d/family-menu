import { useMemo, useState } from 'react'
import { useApp } from '../store'
import { APP, MEALS, USERS } from '../config'
import { confirmOrder, rankVotes, reopenOrder, todayStr, toggleVote } from '../lib/data'
import { recipeAvailability } from '../lib/data'
import Modal from '../components/Modal'
import RecipeImage from '../components/RecipeImage'
import { Check, ChevronDown, ShoppingBag, Users } from 'lucide-react'
import type { Recipe, RecipeAvailability } from '../types'

interface RecipeWithAvailability extends Recipe {
  avail: RecipeAvailability
}

export default function Order() {
  const { data, update, user } = useApp()
  const [meal, setMeal] = useState(() => (new Date().getHours() < 14 ? 'lunch' : 'dinner'))
  const [tip, setTip] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [showUnavailable, setShowUnavailable] = useState(false)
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
    toast(err || '菜单已确认，食材已扣减')
    setConfirming(false)
  }

  const doReopen = () => {
    let err: string | null = null
    update((d) => {
      err = reopenOrder(d, date, meal)
    })
    toast(err || '已取消确认，食材已返还')
  }

  const voterNames = (rid: string) =>
    USERS.filter((u) => (order?.votes?.[u.username] || []).includes(rid))
      .map((u) => u.displayName)
      .join('、')

  const mealInfo = MEALS.find((m) => m.id === meal)
  const previewTop = ranked
    .slice(0, APP.topNConfirm)
    .map((r) => data.recipes.find((x) => x.id === r.recipeId))
    .filter((r): r is Recipe => Boolean(r))

  return (
    <div className="pb-24">
      {/* 顶部 Hero */}
      <div className="px-5 pt-6 pb-5">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">今天吃什么</h1>
        <p className="text-[var(--apple-secondary)] text-sm mt-1">
          {date} · {user!.displayName}
        </p>
      </div>

      {/* 餐别切换 */}
      <div className="px-5 mb-5">
        <div className="flex bg-white/60 backdrop-blur-xl rounded-2xl p-1 shadow-sm">
          {MEALS.map((m) => (
            <button
              key={m.id}
              onClick={() => setMeal(m.id)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                meal === m.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-[var(--apple-secondary)]'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Toast */}
      {tip && (
        <div className="fixed top-4 inset-x-0 z-40 flex justify-center px-4 animate-fadeUp">
          <div className="bg-gray-900/80 backdrop-blur text-white text-sm rounded-full px-5 py-2.5 shadow-lg">
            {tip}
          </div>
        </div>
      )}

      {/* 已确认状态 */}
      {order?.status === 'confirmed' ? (
        <div className="px-5 animate-fadeUp">
          <div className="card overflow-hidden mb-4">
            {/* 确认页大图头 */}
            <div className="bg-gradient-to-br from-green-400 to-emerald-600 px-5 py-6 text-white">
              <div className="flex items-center gap-2 mb-2">
                <Check className="w-5 h-5" />
                <p className="font-semibold text-lg">{mealInfo?.name} 菜单已定</p>
              </div>
              <p className="text-white/80 text-sm">食材已自动扣减，开饭啦</p>
            </div>
            <div className="p-4 space-y-3">
              {order.confirmed.map((rid, i) => {
                const r = data.recipes.find((x) => x.id === rid)
                if (!r) return null
                return (
                  <div
                    key={rid}
                    className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3 animate-fadeUp"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <RecipeImage
                      src={r.image}
                      name={r.name}
                      className="w-14 h-14 rounded-xl flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{r.name}</p>
                      <p className="text-xs text-[var(--apple-secondary)] mt-0.5 truncate">
                        {r.main.map((m) => m.name).join('、')}
                      </p>
                    </div>
                    <span className="text-xs text-[var(--apple-secondary)] flex-shrink-0 tabular-nums">
                      {voteCount(rid)} 票
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <button
            className="w-full py-3 rounded-xl text-sm font-medium text-[var(--apple-blue)]
                       active:bg-black/5 transition-colors"
            onClick={doReopen}
          >
            取消确认（返还食材，重新投票）
          </button>
        </div>
      ) : (
        /* 投票状态 */
        <div className="px-5">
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

          {/* 空状态 */}
          {available.length === 0 && (
            <div className="card p-12 text-center animate-fadeUp">
              <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-[var(--apple-secondary)] font-medium">没有可点的菜</p>
              <p className="text-xs text-[var(--apple-tertiary)] mt-1">
                先去补充食材或添加菜谱吧
              </p>
            </div>
          )}

          {/* 可点菜品网格 — 美团风格大图卡片 */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {available.map((r, i) => {
              const voted = myVotes.includes(r.id)
              const n = voteCount(r.id)
              return (
                <div
                  key={r.id}
                  className={`card overflow-hidden transition-all duration-300 animate-fadeUp ${
                    voted ? 'ring-2 ring-[var(--apple-blue)]' : ''
                  }`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  {/* 大图 */}
                  <div className="relative aspect-[4/3]">
                    <RecipeImage
                      src={r.image}
                      name={r.name}
                      className="w-full h-full"
                    />
                    {/* 投票按钮 — 右上角 */}
                    <button
                      onClick={() => vote(r.id)}
                      className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center
                                 transition-all duration-200 active:scale-90 ${
                        voted
                          ? 'bg-[var(--apple-blue)] text-white shadow-lg'
                          : 'bg-white/90 backdrop-blur text-gray-500 shadow'
                      }`}
                      aria-label={voted ? '取消投票' : '投票'}
                    >
                      {n > 0 ? (
                        <span className="text-xs font-bold">{n}</span>
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </button>
                    {/* 缺辅料标签 */}
                    {r.avail.missingAux.length > 0 && (
                      <div className="absolute bottom-2 left-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium bg-amber-500/90 text-white px-2 py-0.5 rounded-full">
                          缺辅料
                        </span>
                      </div>
                    )}
                  </div>
                  {/* 卡片信息 */}
                  <div className="p-3">
                    <p className="font-medium text-gray-900 text-sm truncate">{r.name}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <p className="text-[11px] text-[var(--apple-secondary)] truncate flex-1">
                        {r.main.map((m) => m.name).join('、')}
                      </p>
                      {voterNames(r.id) && (
                        <div className="flex items-center gap-0.5 ml-2 flex-shrink-0">
                          <Users className="w-3 h-3 text-[var(--apple-tertiary)]" />
                          <span className="text-[10px] text-[var(--apple-tertiary)]">{voterNames(r.id)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 缺料菜品 — 折叠 */}
          {unavailable.length > 0 && (
            <div className="animate-fadeUp">
              <button
                className="flex items-center justify-between w-full py-3 px-1"
                onClick={() => setShowUnavailable(!showUnavailable)}
              >
                <p className="text-sm text-[var(--apple-secondary)]">
                  缺主料，暂不可点 <span className="text-gray-400">({unavailable.length})</span>
                </p>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--apple-tertiary)] transition-transform duration-200 ${
                    showUnavailable ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showUnavailable && (
                <div className="space-y-2">
                  {unavailable.map((r) => (
                    <div key={r.id} className="card flex items-center gap-3 px-4 py-3 opacity-60">
                      <RecipeImage
                        src={r.image}
                        name={r.name}
                        className="w-12 h-12 rounded-xl flex-shrink-0 grayscale"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-500 text-sm">{r.name}</p>
                        <p className="text-xs text-[var(--apple-red)]">缺：{r.avail.missingMain.join('、')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 确认菜单弹窗 */}
      <Modal open={confirming} title={`确认${mealInfo?.name}菜单`} onClose={() => setConfirming(false)}>
        {ranked.length === 0 ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-[var(--apple-secondary)]">还没有人投票，先投几道菜吧</p>
          </div>
        ) : (
          <div className="animate-fadeUp">
            <p className="text-sm text-[var(--apple-secondary)] mb-4">
              按票数取前 <span className="font-semibold text-gray-900">{APP.topNConfirm}</span> 名，确认后立即扣减食材：
            </p>
            <div className="space-y-3 mb-6">
              {previewTop.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3 animate-fadeUp"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span className="text-[var(--apple-blue)] font-bold w-5 text-center text-lg">{i + 1}</span>
                  <RecipeImage
                    src={r.image}
                    name={r.name}
                    className="w-10 h-10 rounded-lg flex-shrink-0"
                  />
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

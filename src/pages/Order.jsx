import { useMemo, useState } from 'react'
import { useApp } from '../store'
import { APP, MEALS, USERS } from '../config'
import { todayStr, recipeAvailability, toggleVote, confirmOrder, reopenOrder, rankVotes } from '../lib/data'
import Modal from '../components/Modal'

export default function Order() {
  const { data, update, user } = useApp()
  const [meal, setMeal] = useState(() => (new Date().getHours() < 14 ? 'lunch' : 'dinner'))
  const [tip, setTip] = useState('')
  const [confirming, setConfirming] = useState(false)
  const date = todayStr()

  const order = data.orders.find((o) => o.date === date && o.meal === meal)

  // 可点 / 缺料 两组
  const { available, unavailable } = useMemo(() => {
    const list = data.recipes
      .filter((r) => r.meal.includes(meal))
      .map((r) => ({ ...r, avail: recipeAvailability(r, data.ingredients) }))
    return {
      available: list.filter((r) => r.avail.available),
      unavailable: list.filter((r) => !r.avail.available),
    }
  }, [data, meal])

  const ranked = order ? rankVotes(order) : []
  const voteCount = (rid) => Object.values(order?.votes || {}).filter((ids) => ids.includes(rid)).length
  const myVotes = order?.votes?.[user.username] || []

  const toast = (msg) => {
    setTip(msg)
    setTimeout(() => setTip(''), 2000)
  }

  const vote = (rid) => {
    let err = null
    update((d) => { err = toggleVote(d, date, meal, user.username, rid) })
    if (err) toast(err)
  }

  const doConfirm = () => {
    let err = null
    update((d) => { err = confirmOrder(d, date, meal) })
    toast(err || '菜单已确认，食材已扣减 🎉')
    setConfirming(false)
  }

  const doReopen = () => {
    let err = null
    update((d) => { err = reopenOrder(d, date, meal) })
    toast(err || '已取消确认，食材已返还')
  }

  const voterName = (rid) =>
    USERS.filter((u) => (order?.votes?.[u.username] || []).includes(rid)).map((u) => u.avatar).join('')

  const mealInfo = MEALS.find((m) => m.id === meal)
  const previewTop = ranked.slice(0, APP.topNConfirm).map((r) => data.recipes.find((x) => x.id === r.recipeId)).filter(Boolean)

  return (
    <div className="px-4 pt-4">
      <h1 className="text-xl font-bold mb-3">🍽️ 今天吃什么</h1>

      {/* 餐别切换 */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        {MEALS.map((m) => (
          <button key={m.id} onClick={() => setMeal(m.id)}
            className={`rounded-2xl py-3 font-medium transition-colors ${meal === m.id ? 'bg-orange-500 text-white shadow' : 'bg-white text-gray-500 border border-orange-100'}`}>
            {m.icon} {m.name}
          </button>
        ))}
      </div>

      {tip && (
        <div className="fixed top-4 inset-x-0 z-40 flex justify-center px-4">
          <div className="bg-gray-800 text-white text-sm rounded-full px-4 py-2 shadow-lg">{tip}</div>
        </div>
      )}

      {/* 已确认状态 */}
      {order?.status === 'confirmed' ? (
        <div>
          <div className="card p-4 mb-4">
            <p className="font-semibold mb-3">✅ {mealInfo.name}菜单已定</p>
            <div className="space-y-2">
              {order.confirmed.map((rid) => {
                const r = data.recipes.find((x) => x.id === rid)
                if (!r) return null
                return (
                  <div key={rid} className="flex items-center gap-3 bg-orange-50 rounded-xl px-3 py-2">
                    <span className="text-2xl">{r.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{r.name}</p>
                      {r.steps && <p className="text-xs text-gray-400 truncate">{r.steps}</p>}
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">{voteCount(rid)} 票</span>
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-gray-400 mt-3">食材已自动扣减，开饭啦~</p>
          </div>
          <button className="btn-ghost w-full text-sm" onClick={doReopen}>取消确认（返还食材，重新投票）</button>
        </div>
      ) : (
        /* 投票状态 */
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-500">
              可点 {available.length} 道 · 我已投 {myVotes.length}/{APP.maxVotesPerUser}
            </p>
            <button className="text-sm text-orange-500 font-medium" onClick={() => setConfirming(true)}>
              确认菜单 ›
            </button>
          </div>

          {available.length === 0 && (
            <div className="card p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">🛒</p>
              没有可点的菜，先去补充食材或添加菜谱吧
            </div>
          )}

          <div className="space-y-2 mb-4">
            {available.map((r) => {
              const voted = myVotes.includes(r.id)
              const n = voteCount(r.id)
              return (
                <button key={r.id} onClick={() => vote(r.id)}
                  className={`card w-full flex items-center gap-3 px-3 py-2.5 text-left transition-all ${voted ? 'ring-2 ring-orange-400 bg-orange-50' : ''}`}>
                  {r.image ? (
                    <img src={r.image} alt="" className="w-12 h-12 rounded-xl object-cover" loading="lazy" />
                  ) : (
                    <span className="text-3xl w-12 h-12 flex items-center justify-center bg-orange-50 rounded-xl">{r.icon}</span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-gray-400 truncate">{r.main.map((m) => m.name).join('、')}</p>
                    {r.avail.missingAux.length > 0 && (
                      <p className="text-xs text-amber-500">缺辅料：{r.avail.missingAux.join('、')}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${n > 0 ? 'text-orange-500' : 'text-gray-300'}`}>{n || ''}</p>
                    <p className="text-xs">{voterName(r.id)}</p>
                  </div>
                </button>
              )
            })}
          </div>

          {unavailable.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 mb-2">缺主料，暂不可点</p>
              <div className="space-y-2 opacity-60">
                {unavailable.map((r) => (
                  <div key={r.id} className="card flex items-center gap-3 px-3 py-2.5">
                    <span className="text-3xl grayscale">{r.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-500">{r.name}</p>
                      <p className="text-xs text-red-400">缺：{r.avail.missingMain.join('、')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 确认菜单弹窗 */}
      <Modal open={confirming} title={`确认${mealInfo.name}菜单`} onClose={() => setConfirming(false)}>
        {ranked.length === 0 ? (
          <p className="text-gray-400 text-center py-4">还没有人投票，先投几道菜吧~</p>
        ) : (
          <div>
            <p className="text-sm text-gray-500 mb-3">按票数取前 {APP.topNConfirm} 名，确认后立即扣减食材：</p>
            <div className="space-y-2 mb-4">
              {previewTop.map((r, i) => (
                <div key={r.id} className="flex items-center gap-3 bg-orange-50 rounded-xl px-3 py-2">
                  <span className="text-orange-400 font-bold w-4">{i + 1}</span>
                  <span className="text-2xl">{r.icon}</span>
                  <span className="flex-1 font-medium">{r.name}</span>
                  <span className="text-sm text-gray-400">{voteCount(r.id)} 票</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setConfirming(false)}>再想想</button>
              <button className="btn-primary flex-1" onClick={doConfirm}>确认下单</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

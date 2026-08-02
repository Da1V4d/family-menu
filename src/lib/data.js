import { APP } from '../config'

/** 生成简单唯一 id */
export const uid = (p = 'x') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 初始种子数据 */
export function seedData() {
  const ing = (name, qty, unit, category) => ({ id: uid('i'), name, qty, unit, category, updatedAt: Date.now() })
  const ingredients = [
    ing('鸡蛋', 12, '个', '蛋奶'),
    ing('番茄', 4, '个', '蔬菜'),
    ing('土豆', 3, '个', '蔬菜'),
    ing('青椒', 2, '个', '蔬菜'),
    ing('鸡腿', 2, '个', '肉类'),
    ing('猪肉', 500, '克', '肉类'),
    ing('大米', 1, '袋', '主食'),
    ing('小葱', 1, '把', '蔬菜'),
  ]
  const byName = (n) => ingredients.find((i) => i.name === n)
  const recipe = (name, icon, meal, main, aux, steps = '') => ({
    id: uid('r'),
    name,
    icon,
    image: '',
    meal,
    main: main.map(([n, q]) => ({ ingredientId: byName(n)?.id, name: n, qty: q })),
    aux: aux.map(([n, q]) => ({ ingredientId: byName(n)?.id, name: n, qty: q })),
    steps,
  })
  const recipes = [
    recipe('番茄炒蛋', '🍅', ['lunch', 'dinner'], [['番茄', 2], ['鸡蛋', 3]], [['小葱', 1]], '番茄切块，鸡蛋炒熟盛出，番茄炒出沙后回锅拌匀。'),
    recipe('青椒土豆丝', '🥔', ['lunch', 'dinner'], [['土豆', 2], ['青椒', 1]], [], '土豆切丝泡水去淀粉，大火快炒。'),
    recipe('红烧鸡腿', '🍗', ['dinner'], [['鸡腿', 2]], [['小葱', 1]], '鸡腿焯水，加生抽老抽冰糖炖煮 20 分钟。'),
    recipe('青椒炒肉', '🫑', ['lunch', 'dinner'], [['青椒', 1], ['猪肉', 200]], [], '肉片先腌后炒，青椒断生即可。'),
    recipe('蛋炒饭', '🍳', ['lunch'], [['鸡蛋', 2], ['大米', 1]], [['小葱', 1]], '隔夜饭最佳，先炒蛋再下饭。'),
  ]
  return { ingredients, recipes, orders: [], version: 1, updatedAt: Date.now() }
}

/**
 * 宽松模式匹配：所有主料库存 > 0 即可点。
 * 返回 { available, missingMain, missingAux }
 */
export function recipeAvailability(recipe, ingredients) {
  const stock = (item) => {
    const ing = ingredients.find((i) => i.id === item.ingredientId || i.name === item.name)
    return ing ? ing.qty : 0
  }
  const missingMain = recipe.main.filter((m) => stock(m) <= 0).map((m) => m.name)
  const missingAux = recipe.aux.filter((m) => stock(m) <= 0).map((m) => m.name)
  return { available: missingMain.length === 0, missingMain, missingAux }
}

/** 获取（或创建）某天某餐的订单 */
export function ensureOrder(data, date, meal) {
  let order = data.orders.find((o) => o.date === date && o.meal === meal)
  if (!order) {
    order = { date, meal, votes: {}, confirmed: [], status: 'voting', deducted: false, createdAt: Date.now() }
    data.orders.push(order)
  }
  return order
}

/** 投/取消投一道菜。返回错误信息或 null */
export function toggleVote(data, date, meal, username, recipeId) {
  const order = ensureOrder(data, date, meal)
  if (order.status !== 'voting') return '菜单已确认，不能改票啦'
  const mine = order.votes[username] || []
  if (mine.includes(recipeId)) {
    order.votes[username] = mine.filter((id) => id !== recipeId)
  } else {
    if (mine.length >= APP.maxVotesPerUser) return `每人每餐最多投 ${APP.maxVotesPerUser} 道`
    order.votes[username] = [...mine, recipeId]
  }
  return null
}

/** 票数统计：按票数倒序，同票按先投优先 */
export function rankVotes(order) {
  const score = {}
  const firstAt = {}
  Object.values(order.votes).forEach((ids) => {
    ids.forEach((id, idx) => {
      score[id] = (score[id] || 0) + 1
      if (!(id in firstAt)) firstAt[id] = idx
    })
  })
  return Object.keys(score)
    .map((id) => ({ recipeId: id, votes: score[id] }))
    .sort((a, b) => b.votes - a.votes || firstAt[a.recipeId] - firstAt[b.recipeId])
}

/** 确认菜单：取票数前 N，按配料扣减库存 */
export function confirmOrder(data, date, meal) {
  const order = ensureOrder(data, date, meal)
  if (order.status !== 'voting') return '已确认过了'
  const ranked = rankVotes(order)
  if (ranked.length === 0) return '还没有人投票'
  order.confirmed = ranked.slice(0, APP.topNConfirm).map((r) => r.recipeId)
  order.status = 'confirmed'
  order.confirmedAt = Date.now()
  order.deductLog = deductIngredients(data, order.confirmed)
  order.deducted = true
  return null
}

/** 取消确认：返还已扣食材 */
export function reopenOrder(data, date, meal) {
  const order = data.orders.find((o) => o.date === date && o.meal === meal)
  if (!order || order.status !== 'confirmed') return '当前不是已确认状态'
  if (order.deducted) restoreIngredients(data, order.deductLog || [])
  order.status = 'voting'
  order.deducted = false
  order.deductLog = []
  order.confirmed = []
  return null
}

/** 按配料扣减库存，返回实际扣减记录（用于取消确认时精确返还） */
function deductIngredients(data, recipeIds) {
  const log = []
  recipeIds.forEach((rid) => {
    const recipe = data.recipes.find((r) => r.id === rid)
    if (!recipe) return
    ;[...recipe.main, ...recipe.aux].forEach((item) => {
      const ing = data.ingredients.find((i) => i.id === item.ingredientId || i.name === item.name)
      if (!ing) return
      const actual = Math.min(ing.qty, item.qty)
      ing.qty = +(ing.qty - actual).toFixed(2)
      ing.updatedAt = Date.now()
      if (actual > 0) log.push({ ingredientId: ing.id, qty: actual })
    })
  })
  return log
}

/** 按扣减记录精确返还 */
function restoreIngredients(data, deductLog) {
  deductLog.forEach(({ ingredientId, qty }) => {
    const ing = data.ingredients.find((i) => i.id === ingredientId)
    if (ing) {
      ing.qty = +(ing.qty + qty).toFixed(2)
      ing.updatedAt = Date.now()
    }
  })
}

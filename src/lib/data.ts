import { APP } from '../config'
import type {
  AppData,
  Ingredient,
  IngredientItem,
  Order,
  Recipe,
  RecipeAvailability,
  RankedVote,
} from '../types'

/** 生成简单唯一 id */
export const uid = (prefix = 'x'): string =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const todayStr = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 初始种子数据 */
export function seedData(): AppData {
  const ing = (name: string, qty: number, unit: string, category: string): Ingredient => ({
    id: uid('i'),
    name,
    qty,
    unit,
    category,
    updatedAt: Date.now(),
  })
  const ingredients: Ingredient[] = [
    ing('鸡蛋', 12, '个', '蛋奶'),
    ing('番茄', 4, '个', '蔬菜'),
    ing('土豆', 3, '个', '蔬菜'),
    ing('青椒', 2, '个', '蔬菜'),
    ing('鸡腿', 2, '个', '肉类'),
    ing('猪肉', 500, '克', '肉类'),
    ing('大米', 1, '袋', '主食'),
    ing('小葱', 1, '把', '蔬菜'),
    ing('洋葱', 3, '个', '蔬菜'),
    ing('五花肉片', 2, '份', '肉类'),
    ing('小白菜', 1, '把', '蔬菜'),
  ]
  const byName = (n: string) => ingredients.find((i) => i.name === n)
  const recipe = (
    name: string,
    _icon: string,
    image: string,
    meal: string[],
    main: [string, number][],
    aux: [string, number][],
    steps = '',
  ): Recipe => ({
    id: uid('r'),
    name,
    icon: '',
    image,
    meal,
    main: main.map(
      ([n, q]): IngredientItem => ({ ingredientId: byName(n)?.id ?? null, name: n, qty: q }),
    ),
    aux: aux.map(
      ([n, q]): IngredientItem => ({ ingredientId: byName(n)?.id ?? null, name: n, qty: q }),
    ),
    steps,
  })
  const recipes: Recipe[] = [
    recipe('番茄炒蛋', '', '/images/tomato-egg.jpg', ['lunch', 'dinner'], [['番茄', 2], ['鸡蛋', 3]], [['小葱', 1]], '番茄切块，鸡蛋炒熟盛出，番茄炒出沙后回锅拌匀。'),
    recipe('青椒土豆丝', '', '/images/green-pepper-potato.jpg', ['lunch', 'dinner'], [['土豆', 2], ['青椒', 1]], [], '土豆切丝泡水去淀粉，大火快炒。'),
    recipe('红烧鸡腿', '', '/images/braised-chicken-leg.jpg', ['dinner'], [['鸡腿', 2]], [['小葱', 1]], '鸡腿焯水，加生抽老抽冰糖炖煮 20 分钟。'),
    recipe('青椒炒肉', '', '/images/green-pepper-pork.jpg', ['lunch', 'dinner'], [['青椒', 1], ['猪肉', 200]], [], '肉片先腌后炒，青椒断生即可。'),
    recipe('蛋炒饭', '', '/images/egg-fried-rice.jpg', ['lunch'], [['鸡蛋', 2], ['大米', 1]], [['小葱', 1]], '隔夜饭最佳，先炒蛋再下饭。'),
    recipe('洋葱炒蛋', '', '/images/onion-egg.jpg', ['lunch', 'dinner'], [['洋葱', 1], ['鸡蛋', 3]], [], '洋葱切丝炒软，倒入蛋液快速翻炒至凝固。'),
    recipe('洋葱炒肉片', '', '/images/onion-pork-slices.jpg', ['lunch', 'dinner'], [['洋葱', 1], ['五花肉片', 1]], [], '五花肉片煸出油脂，下洋葱丝翻炒断生。'),
    recipe('醋溜小白菜', '', '/images/vinegary-cabbage.jpg', ['lunch', 'dinner'], [['小白菜', 1]], [], '小白菜洗净切段，大火快炒加醋生抽，爽脆可口。'),
    recipe('小白菜炒蛋', '', '/images/bokchoy-egg.jpg', ['lunch', 'dinner'], [['小白菜', 1], ['鸡蛋', 2]], [], '先炒蛋盛出，再炒小白菜至断生后回锅拌匀。'),
    recipe('五花肉炒小白菜', '', '/images/pork-bokchoy.jpg', ['dinner'], [['五花肉片', 1], ['小白菜', 1]], [], '五花肉片煸至微焦，加蒜末炒香，下小白菜快炒。'),
  ]
  return { ingredients, recipes, orders: [], version: 1, updatedAt: Date.now() }
}

/**
 * 宽松模式匹配：所有主料库存 > 0 即可点。
 * 返回 { available, missingMain, missingAux }
 */
export function recipeAvailability(recipe: Recipe, ingredients: Ingredient[]): RecipeAvailability {
  const stock = (item: IngredientItem): number => {
    const ing = ingredients.find((i) => i.id === item.ingredientId || i.name === item.name)
    return ing ? ing.qty : 0
  }
  const missingMain = recipe.main.filter((m) => stock(m) <= 0).map((m) => m.name)
  const missingAux = recipe.aux.filter((m) => stock(m) <= 0).map((m) => m.name)
  return { available: missingMain.length === 0, missingMain, missingAux }
}

/** 获取（或创建）某天某餐的订单 */
export function ensureOrder(data: AppData, date: string, meal: string): Order {
  let order = data.orders.find((o) => o.date === date && o.meal === meal)
  if (!order) {
    order = {
      date,
      meal,
      votes: {},
      confirmed: [],
      status: 'voting',
      deducted: false,
      deductLog: [],
      createdAt: Date.now(),
    }
    data.orders.push(order)
  }
  return order
}

/** 投/取消投一道菜。返回错误信息或 null */
export function toggleVote(
  data: AppData,
  date: string,
  meal: string,
  username: string,
  recipeId: string,
): string | null {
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
export function rankVotes(order: Order): RankedVote[] {
  const score: Record<string, number> = {}
  const firstAt: Record<string, number> = {}
  Object.values(order.votes).forEach((ids) => {
    ids.forEach((id, idx) => {
      score[id] = (score[id] || 0) + 1
      if (!(id in firstAt)) firstAt[id] = idx
    })
  })
  return Object.keys(score)
    .map((id): RankedVote => ({ recipeId: id, votes: score[id] }))
    .sort((a, b) => b.votes - a.votes || firstAt[a.recipeId] - firstAt[b.recipeId])
}

type DataMutator = (data: AppData) => void
type InternalOptions = { skipDeductLog?: boolean }

/** 确认菜单：取票数前 N，按配料扣减库存 */
export function confirmOrder(data: AppData, date: string, meal: string, opts?: InternalOptions): string | null {
  const order = ensureOrder(data, date, meal)
  if (order.status !== 'voting') return '已确认过了'
  const ranked = rankVotes(order)
  if (ranked.length === 0) return '还没有人投票'
  order.confirmed = ranked.slice(0, APP.topNConfirm).map((r) => r.recipeId)
  order.status = 'confirmed'
  order.confirmedAt = Date.now()
  if (!opts?.skipDeductLog) {
    order.deductLog = deductIngredients(data, order.confirmed)
    order.deducted = true
  }
  return null
}

/** 取消确认：返还已扣食材 */
export function reopenOrder(data: AppData, date: string, meal: string): string | null {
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
function deductIngredients(data: AppData, recipeIds: string[]): AppData['orders'][number]['deductLog'] {
  const log: AppData['orders'][number]['deductLog'] = []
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
function restoreIngredients(data: AppData, deductLog: AppData['orders'][number]['deductLog']): void {
  deductLog.forEach(({ ingredientId, qty }) => {
    const ing = data.ingredients.find((i) => i.id === ingredientId)
    if (ing) {
      ing.qty = +(ing.qty + qty).toFixed(2)
      ing.updatedAt = Date.now()
    }
  })
}

/**
 * 数据迁移：将 seedData 中新增的食材/菜谱合并进已有数据。
 * 按 name 去重，保留现有数据的数量和订单等状态不变。
 */
export function migrateData(existing: AppData): AppData {
  const seed = seedData()
  const next: AppData = structuredClone(existing)

  // 合并食材：已有的按原样保留，缺少的按 seed 新增
  seed.ingredients.forEach((seedIng) => {
    const existingIng = next.ingredients.find((i) => i.name === seedIng.name)
    if (!existingIng) {
      next.ingredients.push({ ...seedIng })
    }
  })

  // 图片映射表：菜谱名 -> 图片路径
  const imageMap: Record<string, string> = {}
  seed.recipes.forEach((r) => {
    if (r.image) imageMap[r.name] = r.image
  })

  // 为已有菜谱补充图片路径（如果本地数据缺少图片）
  next.recipes.forEach((recipe) => {
    if (!recipe.image && imageMap[recipe.name]) {
      recipe.image = imageMap[recipe.name]
    }
  })

  // 合并菜谱：已有的按 name 跳过，缺少的按 seed 新增（ingredientId 需指向现有食材）
  seed.recipes.forEach((seedRecipe) => {
    if (next.recipes.some((r) => r.name === seedRecipe.name)) return
    const remapped: Recipe = {
      ...structuredClone(seedRecipe),
      main: seedRecipe.main.map((item) => {
        const ing = next.ingredients.find((i) => i.name === item.name)
        return ing ? { ...item, ingredientId: ing.id } : item
      }),
      aux: seedRecipe.aux.map((item) => {
        const ing = next.ingredients.find((i) => i.name === item.name)
        return ing ? { ...item, ingredientId: ing.id } : item
      }),
    }
    next.recipes.push(remapped)
  })

  return next
}

// 为方便 pages 模块调用，重新导出可能需要的辅助
export type { DataMutator as _DataMutator }

// ============================================================
// 数据模型
// ============================================================

export interface IngredientItem {
  ingredientId: string | null
  name: string
  qty: number
}

export interface Recipe {
  id: string
  name: string
  icon: string
  image: string
  meal: string[]
  main: IngredientItem[]
  aux: IngredientItem[]
  steps: string
}

export interface Ingredient {
  id: string
  name: string
  qty: number
  unit: string
  category: string
  updatedAt: number
}

export interface DeductLogAt {
  ingredientId: string
  qty: number
}

export interface Order {
  date: string
  meal: string
  votes: Record<string, string[]>
  confirmed: string[]
  status: 'voting' | 'confirmed'
  deducted: boolean
  deductLog: DeductLogAt[]
  createdAt: number
  confirmedAt?: number
}

export interface AppData {
  ingredients: Ingredient[]
  recipes: Recipe[]
  orders: Order[]
  version: number
  updatedAt: number
}

// ============================================================
// 配置与账户
// ============================================================

export interface Account {
  username: string
  displayName: string
  avatar: string
  passwordHash: string
}

export interface MealOption {
  id: string
  name: string
  icon: string
}

export interface Settings {
  token?: string
  gistId?: string
}

// ============================================================
// 通用辅助类型
// ============================================================

export interface RecipeAvailability {
  available: boolean
  missingMain: string[]
  missingAux: string[]
}

export interface RankedVote {
  recipeId: string
  votes: number
}

export type SyncState = 'idle' | 'syncing' | 'ok' | 'error'

// ============================================================
// 表单状态
// ============================================================

export interface RecipeForm {
  id: string
  name: string
  icon: string
  image: string
  meal: string[]
  main: IngredientItem[]
  aux: IngredientItem[]
  steps: string
}

export interface IngredientForm {
  id: string
  name: string
  qty: number
  unit: string
  category: string
}

import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { CATEGORIES, UNITS } from '../config'
import { uid } from '../lib/data'
import type { Ingredient, IngredientForm } from '../types'
import Modal from '../components/Modal'
import { Search, Plus, Trash2, Minus, AlertTriangle } from 'lucide-react'

const EMPTY: IngredientForm = { id: '', name: '', qty: 1, unit: '个', category: '蔬菜' }

export default function Ingredients() {
  const { data, update } = useApp()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<IngredientForm | null>(null)
  const [deleting, setDeleting] = useState<Ingredient | null>(null)

  const grouped = useMemo(() => {
    const list = data.ingredients.filter((i) => i.name.includes(search.trim()))
    const map = new Map<string, Ingredient[]>()
    CATEGORIES.forEach((c) => map.set(c, []))
    list.forEach((i) => {
      if (!map.has(i.category)) map.set(i.category, [])
      map.get(i.category)!.push(i)
    })
    return [...map.entries()].filter(([, arr]) => arr.length > 0)
  }, [data.ingredients, search])

  const usedByRecipes = (id: string) =>
    data.recipes.filter((r) => [...r.main, ...r.aux].some((x) => x.ingredientId === id)).map((r) => r.name)

  const save = (form: IngredientForm) => {
    update((d) => {
      if (form.id) {
        const ing = d.ingredients.find((i) => i.id === form.id)
        if (ing) {
          ing.name = form.name
          ing.qty = form.qty
          ing.unit = form.unit
          ing.category = form.category
          ing.updatedAt = Date.now()
        }
      } else {
        d.ingredients.push({ ...form, id: uid('i'), updatedAt: Date.now() })
      }
    })
    setEditing(null)
  }

  const changeQty = (id: string, delta: number) => {
    update((d) => {
      const ing = d.ingredients.find((i) => i.id === id)
      if (ing) {
        ing.qty = Math.max(0, +(ing.qty + delta).toFixed(2))
        ing.updatedAt = Date.now()
      }
    })
  }

  const remove = (id: string) => {
    update((d) => {
      d.ingredients = d.ingredients.filter((i) => i.id !== id)
    })
    setDeleting(null)
  }

  return (
    <div className="pb-24">
      {/* 标题 */}
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">食材库存</h1>
      </div>

      {/* 搜索 */}
      <div className="px-5 mb-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--apple-tertiary)]" />
          <input
            className="input pl-11"
            placeholder="搜索食材"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* 添加按钮 */}
      <div className="px-5 mb-5">
        <button
          className="btn-primary w-full animate-fadeUp"
          style={{ animationDelay: '50ms' }}
          onClick={() => setEditing({ ...EMPTY })}
        >
          <span className="flex items-center justify-center gap-2">
            <Plus className="w-5 h-5" />
            添加食材
          </span>
        </button>
      </div>

      {/* 空状态 */}
      {grouped.length === 0 && (
        <div className="text-center py-20 animate-fadeUp">
          <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-green-300" />
          </div>
          <p className="text-[var(--apple-secondary)] font-medium">没有食材</p>
          <p className="text-xs text-[var(--apple-tertiary)] mt-1">点击上方按钮添加</p>
        </div>
      )}

      {/* 食材分组列表 */}
      {grouped.map(([cat, list], ci) => (
        <div key={cat} className="px-5 mb-5 animate-fadeUp" style={{ animationDelay: `${(ci + 1) * 50}ms` }}>
          <p className="section-title !px-0 mb-2">
            {cat} · {list.length}
          </p>
          <div className="card divide-y divide-gray-100">
            {list.map((ing) => (
              <div
                key={ing.id}
                className="flex items-center px-4 py-3 active:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => setEditing({ id: ing.id, name: ing.name, qty: ing.qty, unit: ing.unit, category: ing.category })}
              >
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${ing.qty <= 0 ? 'line-through text-gray-300' : 'text-gray-900'}`}>
                    {ing.name}
                  </p>
                  {ing.qty <= 0 && <span className="chip chip-red mt-1">缺货</span>}
                </div>

                {/* 数量调整 */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="w-7 h-7 rounded-full bg-gray-100 active:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
                    onClick={() => changeQty(ing.id, -1)}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-14 text-center text-sm tabular-nums font-medium text-gray-900">
                    {ing.qty} {ing.unit}
                  </span>
                  <button
                    className="w-7 h-7 rounded-full bg-blue-50 active:bg-blue-100 flex items-center justify-center text-[var(--apple-blue)] transition-colors"
                    onClick={() => changeQty(ing.id, 1)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    className="text-[var(--apple-tertiary)] active:text-[var(--apple-red)] p-1.5 transition-colors"
                    onClick={() => setDeleting(ing)}
                    aria-label="删除"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* 编辑弹窗 */}
      <EditModal editing={editing} onClose={() => setEditing(null)} onSave={save} />

      {/* 删除确认弹窗 */}
      <Modal open={!!deleting} title="删除食材" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className="animate-fadeUp">
            <p className="text-gray-700 mb-3">
              确定删除「<span className="font-semibold text-gray-900">{deleting.name}</span>」吗？
            </p>
            {usedByRecipes(deleting.id).length > 0 && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-4 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-amber-700">
                    这些菜谱用到了它：{usedByRecipes(deleting.id).join('、')}
                  </p>
                  <p className="text-xs text-amber-600 mt-1">删除后对应菜谱会显示缺料</p>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setDeleting(null)}>
                取消
              </button>
              <button className="btn-danger flex-1" onClick={() => remove(deleting.id)}>
                删除
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function EditModal({
  editing,
  onClose,
  onSave,
}: {
  editing: IngredientForm | null
  onClose: () => void
  onSave: (form: IngredientForm) => void
}) {
  const [form, setForm] = useState<IngredientForm>(EMPTY)

  useEffect(() => {
    if (editing) setForm(editing)
  }, [editing])

  if (!editing) return null

  const set = <K extends keyof IngredientForm>(key: K, value: IngredientForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  return (
    <Modal open title={form.id ? '编辑食材' : '添加食材'} onClose={onClose}>
      <div className="space-y-5 animate-fadeUp">
        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-2 block">名称</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="比如：鸡蛋"
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-sm text-[var(--apple-secondary)] mb-2 block">数量</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={form.qty}
              onChange={(e) => set('qty', Math.max(0, Number(e.target.value)))}
            />
          </div>
          <div className="flex-1">
            <label className="text-sm text-[var(--apple-secondary)] mb-2 block">单位</label>
            <select
              className="input"
              value={form.unit}
              onChange={(e) => set('unit', e.target.value)}
            >
              {UNITS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-2 block">分类</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => set('category', c)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  form.category === c
                    ? 'bg-[var(--apple-blue)] text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 active:bg-gray-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <button
          className="btn-primary w-full !py-3 text-base"
          disabled={!form.name.trim()}
          onClick={() => onSave({ ...form, name: form.name.trim() })}
        >
          保存
        </button>
      </div>
    </Modal>
  )
}

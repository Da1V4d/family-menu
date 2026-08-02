import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { MEALS } from '../config'
import { uid, recipeAvailability } from '../lib/data'
import type { IngredientItem, Recipe, RecipeForm, RecipeAvailability } from '../types'
import Modal from '../components/Modal'
import RecipeImage from '../components/RecipeImage'
import { Plus, Search, BookOpen } from 'lucide-react'

const EMPTY_FORM: RecipeForm = { id: '', name: '', icon: '', image: '', meal: ['lunch', 'dinner'], main: [], aux: [], steps: '' }

interface RecipeWithAvailability extends Recipe {
  avail: RecipeAvailability
}

export default function Recipes() {
  const { data, update } = useApp()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<RecipeForm | null>(null)
  const [deleting, setDeleting] = useState<Recipe | null>(null)

  const list = useMemo((): RecipeWithAvailability[] => {
    return data.recipes
      .filter((r) => r.name.includes(search.trim()))
      .map((r) => ({ ...r, avail: recipeAvailability(r, data.ingredients) }))
  }, [data, search])

  const save = (form: RecipeForm) => {
    update((d) => {
      const ensureIngredient = (item: IngredientItem): IngredientItem => {
        let ing = d.ingredients.find((i) => i.id === item.ingredientId || i.name === item.name)
        if (!ing) {
          ing = { id: uid('i'), name: item.name, qty: 0, unit: '个', category: '其他', updatedAt: Date.now() }
          d.ingredients.push(ing)
        }
        return { ingredientId: ing.id, name: ing.name, qty: item.qty }
      }
      const recipe: Recipe = {
        id: form.id || uid('r'),
        name: form.name,
        icon: '',
        image: form.image,
        meal: form.meal,
        main: form.main.map(ensureIngredient),
        aux: form.aux.map(ensureIngredient),
        steps: form.steps,
      }
      if (form.id) {
        const idx = d.recipes.findIndex((r) => r.id === form.id)
        if (idx >= 0) d.recipes[idx] = recipe
      } else {
        d.recipes.push(recipe)
      }
    })
    setEditing(null)
  }

  const remove = (id: string) => {
    update((d) => {
      d.recipes = d.recipes.filter((r) => r.id !== id)
    })
    setDeleting(null)
  }

  return (
    <div className="pb-24">
      {/* 标题 */}
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">菜谱</h1>
      </div>

      {/* 搜索 */}
      <div className="px-5 mb-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--apple-tertiary)]" />
          <input
            className="input pl-11 animate-fadeUp"
            placeholder="搜索菜谱"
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
          onClick={() => setEditing({ ...EMPTY_FORM })}
        >
          <span className="flex items-center justify-center gap-2">
            <Plus className="w-5 h-5" />
            新菜谱
          </span>
        </button>
      </div>

      {/* 空状态 */}
      {list.length === 0 && (
        <div className="text-center py-20 animate-fadeUp">
          <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-orange-300" />
          </div>
          <p className="text-[var(--apple-secondary)] font-medium">还没有菜谱</p>
          <p className="text-xs text-[var(--apple-tertiary)] mt-1">先添加一道拿手菜吧</p>
        </div>
      )}

      {/* 菜谱网格 */}
      <div className="px-5 grid grid-cols-2 gap-3 stagger">
        {list.map((r, i) => (
          <button
            key={r.id}
            className="card overflow-hidden text-left active:scale-[0.97] transition-transform duration-200 animate-fadeUp"
            style={{ animationDelay: `${(i + 1) * 40}ms` }}
            onClick={() =>
              setEditing({
                id: r.id,
                name: r.name,
                icon: '',
                image: r.image,
                meal: [...r.meal],
                main: r.main.map((m) => ({ ...m })),
                aux: r.aux.map((m) => ({ ...m })),
                steps: r.steps,
              })
            }
          >
            <div className="relative aspect-[4/3]">
              <RecipeImage
                src={r.image}
                name={r.name}
                className="w-full h-full"
              />
              {/* 可点状态标签 */}
              <div className="absolute top-2 left-2">
                {r.avail.available ? (
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-400 shadow-sm" />
                ) : (
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-400 shadow-sm" />
                )}
              </div>
            </div>
            <div className="p-3">
              <p className="font-medium text-gray-900 text-sm truncate">{r.name}</p>
              <p className="text-[11px] text-[var(--apple-secondary)] mt-1 truncate">
                {r.main.map((m) => m.name).join('、') || '未设主料'}
              </p>
              {!r.avail.available && (
                <p className="text-[11px] text-[var(--apple-red)] mt-1 truncate">
                  缺 {r.avail.missingMain.join('、')}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* 编辑弹窗 */}
      <EditModal
        editing={editing}
        onClose={() => setEditing(null)}
        onSave={save}
        onDelete={(r) => {
          setEditing(null)
          setDeleting(r)
        }}
      />

      {/* 删除确认弹窗 */}
      <Modal open={!!deleting} title="删除菜谱" onClose={() => setDeleting(null)}>
        {deleting && (
          <div className="animate-fadeUp">
            <p className="text-gray-700 mb-4">
              确定删除「<span className="font-semibold text-gray-900">{deleting.name}</span>」吗？
            </p>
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
  onDelete,
}: {
  editing: RecipeForm | null
  onClose: () => void
  onSave: (form: RecipeForm) => void
  onDelete: (form: RecipeForm) => void
}) {
  const { data } = useApp()
  const [form, setForm] = useState<RecipeForm>(EMPTY_FORM)

  useEffect(() => {
    if (editing) setForm(editing)
  }, [editing])

  if (!editing) return null

  const set = <K extends keyof RecipeForm>(key: K, value: RecipeForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const toggleMeal = (id: string) =>
    set(
      'meal',
      form.meal.includes(id) ? form.meal.filter((m) => m !== id) : [...form.meal, id],
    )

  return (
    <Modal open title={form.id ? '编辑菜谱' : '新菜谱'} onClose={onClose}>
      <div className="space-y-5 animate-fadeUp">
        {/* 图片预览 + 菜名 */}
        <div className="flex gap-3 items-start">
          <RecipeImage
            src={form.image}
            name={form.name || '新菜'}
            className="w-20 h-20 rounded-2xl flex-shrink-0"
          />
          <div className="flex-1">
            <input
              className="input"
              placeholder="菜名"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
        </div>

        {/* 图片 URL */}
        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-1.5 block">
            图片路径
          </label>
          <input
            className="input !py-2 text-sm"
            placeholder="/images/your-dish.jpg 或 https://…"
            value={form.image}
            onChange={(e) => set('image', e.target.value)}
          />
          <p className="text-xs text-[var(--apple-tertiary)] mt-1.5">
            建议将图片放入 public/images/ 目录
          </p>
        </div>

        {/* 餐别 */}
        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-2 block">适用餐别</label>
          <div className="flex gap-2">
            {MEALS.map((m) => (
              <button
                key={m.id}
                onClick={() => toggleMeal(m.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  form.meal.includes(m.id)
                    ? 'bg-[var(--apple-blue)] text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 active:bg-gray-200'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        {/* 配料选择 */}
        <IngredientPicker
          label="主料（有货才可点）"
          items={form.main}
          ingredients={data.ingredients}
          onChange={(items) => set('main', items)}
        />
        <IngredientPicker
          label="辅料（缺了也能点，仅提示）"
          items={form.aux}
          ingredients={data.ingredients}
          onChange={(items) => set('aux', items)}
        />

        {/* 做法 */}
        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-1.5 block">做法（可选）</label>
          <textarea
            className="input min-h-[80px]"
            placeholder="简单记一下步骤…"
            value={form.steps}
            onChange={(e) => set('steps', e.target.value)}
          />
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3">
          {form.id && (
            <button
              className="px-5 py-3 rounded-xl text-[var(--apple-red)] font-medium active:bg-red-50 transition-colors"
              onClick={() => onDelete(form)}
            >
              删除
            </button>
          )}
          <button
            className="btn-primary flex-1"
            disabled={!form.name.trim() || form.main.length === 0 || form.meal.length === 0}
            onClick={() => onSave({ ...form, name: form.name.trim() })}
          >
            保存
          </button>
        </div>
        {form.main.length === 0 && (
          <p className="text-xs text-[var(--apple-tertiary)] text-center -mt-2">
            至少添加一种主料才能保存
          </p>
        )}
      </div>
    </Modal>
  )
}

function IngredientPicker({
  label,
  items,
  ingredients,
  onChange,
}: {
  label: string
  items: IngredientItem[]
  ingredients: { id: string; name: string }[]
  onChange: (items: IngredientItem[]) => void
}) {
  const [selected, setSelected] = useState('')
  const [qty, setQty] = useState(1)

  const add = () => {
    const n = selected.trim()
    if (!n || items.some((i) => i.name === n)) return
    const ing = ingredients.find((i) => i.name === n)
    onChange([...items, { ingredientId: ing?.id ?? null, name: n, qty: +qty || 1 }])
    setSelected('')
    setQty(1)
  }

  const updateQty = (targetName: string, value: number) => {
    onChange(items.map((i) => (i.name === targetName ? { ...i, qty: value } : i)))
  }

  const remove = (targetName: string) => onChange(items.filter((i) => i.name !== targetName))

  return (
    <div>
      <label className="text-sm text-[var(--apple-secondary)] mb-2 block">{label}</label>
      <div className="space-y-2 mb-2">
        {items.map((item) => (
          <div
            key={item.name}
            className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2"
          >
            <span className="flex-1 text-sm text-gray-900">{item.name}</span>
            <input
              type="number"
              min="0"
              step="any"
              className="w-16 text-center rounded-lg border border-gray-200 py-1 text-sm bg-white"
              value={item.qty}
              onChange={(e) => updateQty(item.name, Number(e.target.value))}
            />
            <button
              className="text-gray-300 active:text-[var(--apple-red)] w-6 text-lg transition-colors"
              onClick={() => remove(item.name)}
              aria-label="移除"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <select
          className="input flex-1 !py-2 text-sm"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">选择食材…</option>
          {ingredients.map((i) => (
            <option key={i.id} value={i.name}>
              {i.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          step="any"
          className="w-16 text-center rounded-xl border border-gray-200 py-2 text-sm bg-white"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
        />
        <button
          className="btn-secondary !py-2 text-sm"
          disabled={!selected}
          onClick={add}
        >
          添加
        </button>
      </div>
    </div>
  )
}

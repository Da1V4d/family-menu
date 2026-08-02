import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { DISH_EMOJIS, MEALS } from '../config'
import { uid, recipeAvailability } from '../lib/data'
import type { IngredientItem, Recipe, RecipeForm, RecipeAvailability } from '../types'
import Modal from '../components/Modal'

const EMPTY_FORM: RecipeForm = { id: '', name: '', icon: '🍳', image: '', meal: ['lunch', 'dinner'], main: [], aux: [], steps: '' }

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
        icon: form.icon,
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
    <div className="px-5 pt-5 pb-24">
      {/* 标题 */}
      <div className="mb-5 animate-fadeUp">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">菜谱</h1>
      </div>

      {/* 搜索 */}
      <input
        className="input mb-5 animate-fadeUp"
        style={{ animationDelay: '50ms' }}
        placeholder="🔍 搜索菜谱"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* 添加按钮 */}
      <button
        className="btn-primary w-full mb-6 animate-fadeUp"
        style={{ animationDelay: '100ms' }}
        onClick={() => setEditing({ ...EMPTY_FORM })}
      >
        + 新菜谱
      </button>

      {/* 空状态 */}
      {list.length === 0 && (
        <div className="text-center py-20 animate-fadeUp">
          <p className="text-5xl mb-3">📖</p>
          <p className="text-[var(--apple-secondary)]">还没有菜谱</p>
          <p className="text-xs text-[var(--apple-tertiary)] mt-1">先添加一道拿手菜吧~</p>
        </div>
      )}

      {/* 菜谱网格 */}
      <div className="grid grid-cols-2 gap-3 stagger">
        {list.map((r, i) => (
          <button
            key={r.id}
            className="card overflow-hidden text-left active:scale-[0.97] transition-transform duration-200 animate-fadeUp"
            style={{ animationDelay: `${(i + 1) * 50}ms` }}
            onClick={() =>
              setEditing({
                id: r.id,
                name: r.name,
                icon: r.icon,
                image: r.image,
                meal: [...r.meal],
                main: r.main.map((m) => ({ ...m })),
                aux: r.aux.map((m) => ({ ...m })),
                steps: r.steps,
              })
            }
          >
            {r.image ? (
              <img src={r.image} alt={r.name} className="w-full h-24 object-cover" loading="lazy" />
            ) : (
              <div className="h-24 flex items-center justify-center text-5xl bg-gray-50">{r.icon}</div>
            )}
            <div className="p-3">
              <p className="font-medium text-gray-900 truncate">{r.name}</p>
              <p className="text-xs text-[var(--apple-secondary)] mt-0.5 truncate">
                {r.main.map((m) => m.name).join('、') || '未设主料'}
              </p>
              <div className="mt-2">
                {r.avail.available ? (
                  <span className="chip chip-green">✓ 可点</span>
                ) : (
                  <span className="chip chip-red">缺 {r.avail.missingMain.join('、')}</span>
                )}
              </div>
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
        {/* 图标与菜名 */}
        <div className="flex gap-3 items-center">
          <div className="text-5xl w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center flex-shrink-0">
            {form.icon}
          </div>
          <input
            className="input flex-1"
            placeholder="菜名"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </div>

        {/* 图标选择 */}
        <div className="flex flex-wrap gap-2">
          {DISH_EMOJIS.map((e) => (
            <button
              key={e}
              onClick={() => set('icon', e)}
              className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all duration-200 ${
                form.icon === e
                  ? 'bg-blue-50 ring-2 ring-[var(--apple-blue)] scale-110'
                  : 'bg-gray-50 active:bg-gray-100'
              }`}
            >
              {e}
            </button>
          ))}
        </div>

        {/* 图片 URL */}
        <div>
          <label className="text-sm text-[var(--apple-secondary)] mb-1.5 block">
            网络图片 URL（可选）
          </label>
          <input
            className="input"
            placeholder="https://…"
            value={form.image}
            onChange={(e) => set('image', e.target.value)}
          />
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
                {m.icon} {m.name}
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

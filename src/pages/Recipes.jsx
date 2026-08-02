import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { DISH_EMOJIS, MEALS } from '../config'
import { uid, recipeAvailability } from '../lib/data'
import Modal from '../components/Modal'

const EMPTY = { name: '', icon: '🍳', image: '', meal: ['lunch', 'dinner'], main: [], aux: [], steps: '' }

export default function Recipes() {
  const { data, update } = useApp()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const list = useMemo(() => {
    return data.recipes
      .filter((r) => r.name.includes(search.trim()))
      .map((r) => ({ ...r, avail: recipeAvailability(r, data.ingredients) }))
  }, [data, search])

  const save = (form) => {
    update((d) => {
      // 配料里引用了新食材名称的，自动创建食材（库存 0）
      const ensureIngredient = (item) => {
        let ing = d.ingredients.find((i) => i.id === item.ingredientId || i.name === item.name)
        if (!ing) {
          ing = { id: uid('i'), name: item.name, qty: 0, unit: '个', category: '其他', updatedAt: Date.now() }
          d.ingredients.push(ing)
        }
        return { ingredientId: ing.id, name: ing.name, qty: item.qty }
      }
      const recipe = {
        ...form,
        main: form.main.map(ensureIngredient),
        aux: form.aux.map(ensureIngredient),
      }
      if (form.id) {
        const idx = d.recipes.findIndex((r) => r.id === form.id)
        if (idx >= 0) d.recipes[idx] = recipe
      } else {
        d.recipes.push({ ...recipe, id: uid('r') })
      }
    })
    setEditing(null)
  }

  const remove = (id) => {
    update((d) => { d.recipes = d.recipes.filter((r) => r.id !== id) })
    setDeleting(null)
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-xl font-bold flex-1">📖 菜谱</h1>
        <button className="btn-primary text-sm !py-2" onClick={() => setEditing({ ...EMPTY })}>+ 新菜谱</button>
      </div>

      <input className="input mb-4" placeholder="🔍 搜索菜谱" value={search} onChange={(e) => setSearch(e.target.value)} />

      {list.length === 0 && <p className="text-center text-gray-400 mt-16">还没有菜谱，先添加一道拿手菜吧~</p>}

      <div className="grid grid-cols-2 gap-3">
        {list.map((r) => (
          <button key={r.id} className="card overflow-hidden text-left" onClick={() => setEditing(JSON.parse(JSON.stringify(r)))}>
            {r.image ? (
              <img src={r.image} alt={r.name} className="w-full h-24 object-cover" loading="lazy" />
            ) : (
              <div className="h-24 flex items-center justify-center text-5xl bg-orange-50">{r.icon}</div>
            )}
            <div className="p-2.5">
              <p className="font-medium truncate">{r.name}</p>
              <p className="text-xs text-gray-400 mt-0.5 truncate">
                {r.main.map((m) => m.name).join('、') || '未设主料'}
              </p>
              <div className="mt-1.5">
                {r.avail.available ? (
                  <span className="chip bg-green-50 text-green-600">✓ 可点</span>
                ) : (
                  <span className="chip bg-red-50 text-red-400">缺 {r.avail.missingMain.join('、')}</span>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      <EditModal key={editing?.id || 'new'} editing={editing} onClose={() => setEditing(null)} onSave={save}
        onDelete={(r) => { setEditing(null); setDeleting(r) }} />

      <Modal open={!!deleting} title="删除菜谱" onClose={() => setDeleting(null)}>
        {deleting && (
          <div>
            <p>确定删除「{deleting.name}」吗？</p>
            <div className="flex gap-2 mt-4">
              <button className="btn-ghost flex-1" onClick={() => setDeleting(null)}>取消</button>
              <button className="btn-primary flex-1 !bg-red-500" onClick={() => remove(deleting.id)}>删除</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function EditModal({ editing, onClose, onSave, onDelete }) {
  const { data } = useApp()
  const [form, setForm] = useState(editing || EMPTY)
  useEffect(() => { if (editing) setForm(editing) }, [editing])
  if (!editing) return null
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const toggleMeal = (id) =>
    set('meal', form.meal.includes(id) ? form.meal.filter((m) => m !== id) : [...form.meal, id])

  const setItems = (key, items) => set(key, items)

  return (
    <Modal open title={form.id ? '编辑菜谱' : '新菜谱'} onClose={onClose}>
      <div className="space-y-4">
        {/* 图标与菜名 */}
        <div className="flex gap-2 items-center">
          <span className="text-4xl">{form.icon}</span>
          <input className="input flex-1" placeholder="菜名" value={form.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DISH_EMOJIS.map((e) => (
            <button key={e} onClick={() => set('icon', e)}
              className={`w-9 h-9 rounded-lg text-xl ${form.icon === e ? 'bg-orange-100 ring-2 ring-orange-400' : 'bg-gray-50'}`}>
              {e}
            </button>
          ))}
        </div>

        <div>
          <label className="text-sm text-gray-500">网络图片 URL（可选，填了优先显示图片）</label>
          <input className="input mt-1" placeholder="https://…" value={form.image} onChange={(e) => set('image', e.target.value)} />
        </div>

        {/* 餐别 */}
        <div>
          <label className="text-sm text-gray-500">适用餐别</label>
          <div className="flex gap-2 mt-1">
            {MEALS.map((m) => (
              <button key={m.id} onClick={() => toggleMeal(m.id)}
                className={`rounded-full px-4 py-1.5 text-sm ${form.meal.includes(m.id) ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {m.icon} {m.name}
              </button>
            ))}
          </div>
        </div>

        <IngredientPicker label="主料（有货才可点）" items={form.main} ingredients={data.ingredients}
          onChange={(items) => setItems('main', items)} />
        <IngredientPicker label="辅料（缺了也能点，仅提示）" items={form.aux} ingredients={data.ingredients}
          onChange={(items) => setItems('aux', items)} />

        <div>
          <label className="text-sm text-gray-500">做法（可选）</label>
          <textarea className="input mt-1" rows={3} placeholder="简单记一下步骤…" value={form.steps}
            onChange={(e) => set('steps', e.target.value)} />
        </div>

        <div className="flex gap-2">
          {form.id && (
            <button className="btn-ghost !text-red-500" onClick={() => onDelete(form)}>删除</button>
          )}
          <button className="btn-primary flex-1" disabled={!form.name.trim() || form.main.length === 0 || form.meal.length === 0}
            onClick={() => onSave({ ...form, name: form.name.trim() })}>
            保存
          </button>
        </div>
        {form.main.length === 0 && <p className="text-xs text-gray-400 text-center">至少添加一种主料才能保存</p>}
      </div>
    </Modal>
  )
}

function IngredientPicker({ label, items, ingredients, onChange }) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState(1)

  const add = () => {
    const n = name.trim()
    if (!n || items.some((i) => i.name === n)) return
    const ing = ingredients.find((i) => i.name === n)
    onChange([...items, { ingredientId: ing?.id || null, name: n, qty: +qty || 1 }])
    setName('')
    setQty(1)
  }

  return (
    <div>
      <label className="text-sm text-gray-500">{label}</label>
      <div className="space-y-1.5 mt-1">
        {items.map((item) => (
          <div key={item.name} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-1.5">
            <span className="flex-1 text-sm">{item.name}</span>
            <input type="number" min="0" step="any" className="w-16 text-center rounded-lg border border-gray-200 py-1 text-sm"
              value={item.qty}
              onChange={(e) => onChange(items.map((i) => (i.name === item.name ? { ...i, qty: +e.target.value } : i)))} />
            <button className="text-gray-300" onClick={() => onChange(items.filter((i) => i.name !== item.name))}>×</button>
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-1.5">
        <input className="input flex-1 !py-1.5 text-sm" placeholder="食材名（可新输入）" value={name}
          list="ingredient-names" onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()} />
        <datalist id="ingredient-names">
          {ingredients.map((i) => <option key={i.id} value={i.name} />)}
        </datalist>
        <input type="number" min="0" step="any" className="w-16 text-center rounded-xl border border-gray-200 py-1.5 text-sm"
          value={qty} onChange={(e) => setQty(e.target.value)} />
        <button className="btn-ghost !py-1.5 text-sm" onClick={add}>添加</button>
      </div>
    </div>
  )
}

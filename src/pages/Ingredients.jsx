import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store'
import { CATEGORIES, UNITS } from '../config'
import { uid } from '../lib/data'
import Modal from '../components/Modal'

const EMPTY = { name: '', qty: 1, unit: '个', category: '蔬菜' }

export default function Ingredients() {
  const { data, update } = useApp()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // null | {id?} 编辑中的食材
  const [deleting, setDeleting] = useState(null)

  const grouped = useMemo(() => {
    const list = data.ingredients.filter((i) => i.name.includes(search.trim()))
    const map = new Map()
    CATEGORIES.forEach((c) => map.set(c, []))
    list.forEach((i) => {
      if (!map.has(i.category)) map.set(i.category, [])
      map.get(i.category).push(i)
    })
    return [...map.entries()].filter(([, arr]) => arr.length > 0)
  }, [data.ingredients, search])

  const usedByRecipes = (id) =>
    data.recipes.filter((r) => [...r.main, ...r.aux].some((x) => x.ingredientId === id)).map((r) => r.name)

  const save = (form) => {
    update((d) => {
      if (form.id) {
        const ing = d.ingredients.find((i) => i.id === form.id)
        if (ing) Object.assign(ing, form, { updatedAt: Date.now() })
      } else {
        d.ingredients.push({ ...form, id: uid('i'), updatedAt: Date.now() })
      }
    })
    setEditing(null)
  }

  const changeQty = (id, delta) => {
    update((d) => {
      const ing = d.ingredients.find((i) => i.id === id)
      if (ing) {
        ing.qty = Math.max(0, +(ing.qty + delta).toFixed(2))
        ing.updatedAt = Date.now()
      }
    })
  }

  const remove = (id) => {
    update((d) => {
      d.ingredients = d.ingredients.filter((i) => i.id !== id)
    })
    setDeleting(null)
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-xl font-bold flex-1">🥬 食材库存</h1>
        <button className="btn-primary text-sm !py-2" onClick={() => setEditing({ ...EMPTY })}>
          + 添加
        </button>
      </div>

      <input className="input mb-4" placeholder="🔍 搜索食材" value={search} onChange={(e) => setSearch(e.target.value)} />

      {grouped.length === 0 && <p className="text-center text-gray-400 mt-16">没有食材啦，点右上角添加~</p>}

      {grouped.map(([cat, list]) => (
        <div key={cat} className="mb-4">
          <p className="text-xs text-gray-400 mb-2">{cat} · {list.length}</p>
          <div className="space-y-2">
            {list.map((ing) => (
              <div key={ing.id} className="card flex items-center px-3 py-2.5">
                <button className="flex-1 text-left" onClick={() => setEditing({ ...ing })}>
                  <span className={`font-medium ${ing.qty <= 0 ? 'text-gray-300 line-through' : ''}`}>{ing.name}</span>
                  {ing.qty <= 0 && <span className="chip bg-red-50 text-red-400 ml-2">缺货</span>}
                </button>
                <div className="flex items-center gap-2">
                  <button className="w-7 h-7 rounded-full bg-gray-100 active:bg-gray-200" onClick={() => changeQty(ing.id, -1)}>−</button>
                  <span className="w-16 text-center text-sm tabular-nums">{ing.qty} {ing.unit}</span>
                  <button className="w-7 h-7 rounded-full bg-orange-100 text-orange-500 active:bg-orange-200" onClick={() => changeQty(ing.id, 1)}>+</button>
                  <button className="text-gray-300 pl-1" onClick={() => setDeleting(ing)}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <EditModal editing={editing} onClose={() => setEditing(null)} onSave={save} />

      <Modal open={!!deleting} title="删除食材" onClose={() => setDeleting(null)}>
        {deleting && (
          <div>
            <p className="mb-2">确定删除「{deleting.name}」吗？</p>
            {usedByRecipes(deleting.id).length > 0 && (
              <p className="text-sm text-orange-500 mb-2">
                ⚠️ 这些菜谱用到了它：{usedByRecipes(deleting.id).join('、')}，删除后对应菜谱会显示缺料。
              </p>
            )}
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

function EditModal({ editing, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY)
  // editing 变化时同步表单
  useEffect(() => { if (editing) setForm(editing) }, [editing])
  if (!editing) return null
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <Modal open title={form.id ? '编辑食材' : '添加食材'} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="text-sm text-gray-500">名称</label>
          <input className="input mt-1" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="比如：鸡蛋" />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-sm text-gray-500">数量</label>
            <input className="input mt-1" type="number" min="0" step="any" value={form.qty}
              onChange={(e) => set('qty', Math.max(0, +e.target.value))} />
          </div>
          <div className="flex-1">
            <label className="text-sm text-gray-500">单位</label>
            <select className="input mt-1" value={form.unit} onChange={(e) => set('unit', e.target.value)}>
              {UNITS.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="text-sm text-gray-500">分类</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => set('category', c)}
                className={`rounded-full px-3 py-1.5 text-sm ${form.category === c ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <button className="btn-primary w-full" disabled={!form.name.trim()} onClick={() => onSave({ ...form, name: form.name.trim() })}>
          保存
        </button>
      </div>
    </Modal>
  )
}

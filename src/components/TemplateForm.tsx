import { useState } from 'react'
import { useData } from '../data'
import { db } from '../db'
import type { Template } from '../types'
import { ExercisePicker } from './ExercisePicker'
import { confirmDialog, Sheet } from './Sheet'

export function TemplateForm({ template, onClose }: { template?: Template; onClose: () => void }) {
  const { exercise } = useData()
  const [name, setName] = useState(template?.name ?? '')
  const [ids, setIds] = useState(template?.exerciseIds ?? [])
  const [picking, setPicking] = useState(false)
  const moveUp = (i: number) => setIds((a) => a.map((id, j) => (j === i - 1 ? a[i] : j === i ? a[i - 1] : id)))
  const save = async () => {
    const values = { name: name.trim(), exerciseIds: ids }
    if (template) await db.templates.update(template.id, values)
    else await db.templates.add(values)
    onClose()
  }
  const remove = async () => {
    if (!template || !(await confirmDialog(`「${template.name}」を削除しますか？`, '削除', true))) return
    await db.templates.delete(template.id)
    onClose()
  }
  return (
    <Sheet title={template ? 'テンプレートを編集' : '新しいテンプレート'} onClose={onClose}
      footer={<button className="primary wide" disabled={!name.trim() || !ids.length} onClick={save}>保存</button>}>
      <label className="field">名前<input value={name} placeholder="例: 胸の日" onChange={(e) => setName(e.target.value)} /></label>
      <ol className="list">
        {ids.map((id, i) => (
          <li key={id} className="row">
            <span className="grow">{exercise(id)?.name}</span>
            <button disabled={i === 0} aria-label={`${exercise(id)?.name}を上へ`} onClick={() => moveUp(i)}>↑</button>
            <button aria-label={`${exercise(id)?.name}を外す`} onClick={() => setIds(ids.filter((x) => x !== id))}>×</button>
          </li>
        ))}
      </ol>
      <button className="wide add" onClick={() => setPicking(true)}>＋ 種目を追加</button>
      {template && <button className="wide danger-text" onClick={remove}>このテンプレートを削除</button>}
      {picking && <ExercisePicker exclude={ids} onClose={() => setPicking(false)} onAdd={(a) => setIds([...ids, ...a])} />}
    </Sheet>
  )
}

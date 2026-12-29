import { useState } from 'react'
import { useData } from '../data'
import { PARTS } from '../types'
import { ExerciseForm } from './ExerciseForm'
import { Sheet } from './Sheet'

/** 種目を複数選んで追加するパネル */
export function ExercisePicker({ exclude, onAdd, onClose }: {
  exclude: number[]; onAdd: (ids: number[]) => void; onClose: () => void
}) {
  const { exercises } = useData()
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<number[]>([])
  const [creating, setCreating] = useState(false)
  const list = exercises.filter((e) => !e.hidden && !exclude.includes(e.id) && e.name.includes(query.trim()))
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  return (
    <Sheet title="種目を追加" onClose={onClose}
      footer={<button className="primary wide" disabled={!picked.length} onClick={() => { onAdd(picked); onClose() }}>
        {picked.length ? `${picked.length}種目を追加` : '種目を選んでください'}</button>}>
      <input type="search" placeholder="種目名で探す" aria-label="種目名で探す" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button className="link" onClick={() => setCreating(true)}>＋ 新しい種目を作る</button>
      {PARTS.map((part) => {
        const items = list.filter((e) => e.part === part)
        return items.length > 0 && (
          <section key={part}>
            <h3>{part}</h3>
            <div className="chips">
              {items.map((e) => (
                <button key={e.id} className="chip" aria-pressed={picked.includes(e.id)} onClick={() => toggle(e.id)}>{e.name}</button>
              ))}
            </div>
          </section>
        )
      })}
      {creating && <ExerciseForm onClose={() => setCreating(false)} onCreated={(id) => { setQuery(''); toggle(id) }} />}
    </Sheet>
  )
}

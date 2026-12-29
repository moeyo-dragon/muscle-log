import { useState } from 'react'
import { useData } from '../data'
import { db } from '../db'
import type { Place } from '../types'
import { confirmDialog, Sheet } from './Sheet'

export function PlaceForm({ place, onClose, onCreated }: {
  place?: Place; onClose: () => void; onCreated?: (id: number) => void
}) {
  const { places, sessions } = useData()
  const [name, setName] = useState(place?.name ?? '')
  const used = !!place && sessions.some((s) => s.placeId === place.id)
  const duplicate = places.some((p) => p.id !== place?.id && p.name === name.trim())
  const save = async () => {
    if (place) await db.places.update(place.id, { name: name.trim() })
    else onCreated?.(await db.places.add({ name: name.trim(), hidden: false }))
    onClose()
  }
  const remove = async () => {
    if (!place || !(await confirmDialog(`「${place.name}」を削除しますか？`, '削除', true))) return
    await db.places.delete(place.id)
    onClose()
  }
  return (
    <Sheet title={place ? '場所を編集' : '場所を追加'} onClose={onClose}
      footer={<button className="primary wide" disabled={!name.trim() || duplicate} onClick={save}>保存</button>}>
      <label className="field">名前<input value={name} placeholder="例: 駅前のジム" onChange={(e) => setName(e.target.value)} /></label>
      {duplicate && <p className="error">同じ名前の場所があります（非表示のものも含む）</p>}
      {place && (used
        ? <button className="wide" onClick={async () => { await db.places.update(place.id, { hidden: !place.hidden }); onClose() }}>
            {place.hidden ? '再び表示する' : '非表示にする（記録は残ります）'}</button>
        : <button className="wide danger-text" onClick={remove}>この場所を削除</button>)}
    </Sheet>
  )
}

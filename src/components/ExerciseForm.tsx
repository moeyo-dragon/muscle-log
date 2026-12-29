import { useState } from 'react'
import { useData } from '../data'
import { db } from '../db'
import { EXERCISE_TYPES, PARTS, TYPE_LABEL, type Exercise } from '../types'
import { parseNumber } from './NumberStepper'
import { confirmDialog, Sheet } from './Sheet'

export function ExerciseForm({ exercise, onClose, onCreated }: {
  exercise?: Exercise; onClose: () => void; onCreated?: (id: number) => void
}) {
  const { exercises, entries } = useData()
  const [name, setName] = useState(exercise?.name ?? '')
  const [part, setPart] = useState(exercise?.part ?? PARTS[0])
  const [type, setType] = useState(exercise?.type ?? 'normal')
  const [step, setStep] = useState(String(exercise?.step ?? 2.5))
  const used = !!exercise && entries.some((e) => e.exerciseId === exercise.id)
  const stepValue = parseNumber(step)
  const duplicate = exercises.some((e) => e.id !== exercise?.id && e.name === name.trim())
  const valid = name.trim() !== '' && !duplicate && stepValue !== null && stepValue > 0

  const save = async () => {
    const values = { name: name.trim(), part, type, step: stepValue! }
    if (exercise) await db.exercises.update(exercise.id, values)
    else onCreated?.(await db.exercises.add({ ...values, hidden: false }))
    onClose()
  }
  const remove = async () => {
    if (!exercise || !(await confirmDialog(`「${exercise.name}」を削除しますか？`, '削除', true))) return
    await db.transaction('rw', db.exercises, db.templates, async () => {
      await db.exercises.delete(exercise.id)
      await db.templates.toCollection().modify((t) => {
        t.exerciseIds = t.exerciseIds.filter((id) => id !== exercise.id)
      })
    })
    onClose()
  }
  return (
    <Sheet title={exercise ? '種目を編集' : '新しい種目'} onClose={onClose}
      footer={<button className="primary wide" disabled={!valid} onClick={save}>保存</button>}>
      <label className="field">名前<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      {duplicate && <p className="error">同じ名前の種目があります（非表示のものも含む）</p>}
      <label className="field">部位
        <select value={part} onChange={(e) => setPart(e.target.value as typeof part)}>
          {PARTS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="field">記録タイプ
        <select value={type} disabled={used} onChange={(e) => setType(e.target.value as typeof type)}>
          {EXERCISE_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
        </select>
      </label>
      {used && <p className="muted">記録があるため、タイプは変更できません</p>}
      {type === 'bodyweight' && <p className="muted">加重なしは0、補助マシンの軽減分はマイナスで記録します</p>}
      <label className="field">±ボタンの増減幅(kg)<input inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} /></label>
      {exercise && (used
        ? <button className="wide" onClick={async () => { await db.exercises.update(exercise.id, { hidden: !exercise.hidden }); onClose() }}>
            {exercise.hidden ? '再び表示する' : '非表示にする（記録は残ります）'}</button>
        : <button className="wide danger-text" onClick={remove}>この種目を削除</button>)}
    </Sheet>
  )
}

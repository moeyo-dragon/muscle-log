import { useState } from 'react'
import { addExercises, addSet, updateSets } from '../actions'
import { useData } from '../data'
import { db } from '../db'
import { today } from '../lib/date'
import { copySets, personalBests } from '../lib/records'
import type { Entry, HistoryItem, Session } from '../types'
import { ExercisePicker } from './ExercisePicker'
import { NoteField } from './NoteField'
import { PreviousRecord } from './PreviousRecord'
import { SetRow } from './SetRow'
import { confirmDialog } from './Sheet'

/** 1回のトレーニングの入力欄。記録中と過去日の編集の両方で使う。変更はその場で保存する */
export function SessionEditor({ session }: { session: Session }) {
  const { entries, history, places } = useData()
  const [picking, setPicking] = useState(false)
  const mine = entries.filter((e) => e.sessionId === session.id).sort((a, b) => a.order - b.order)
  return (
    <>
      <div className="row meta">
        <label className="field">日付
          <input type="date" value={session.date} max={today()} required
            onChange={(e) => e.target.value && e.target.value <= today() && db.sessions.update(session.id, { date: e.target.value })} />
        </label>
        <label className="field grow">場所
          <select value={session.placeId} onChange={(e) => db.sessions.update(session.id, { placeId: Number(e.target.value) })}>
            {places.filter((p) => !p.hidden || p.id === session.placeId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </div>
      {mine.map((e) => <EntryCard key={e.id} entry={e} session={session} />)}
      <button className="wide add" onClick={() => setPicking(true)}>＋ 種目を追加</button>
      <div className="card">
        <NoteField key={session.id} label="この日全体のメモ" value={session.note} onSave={(note) => db.sessions.update(session.id, { note })} />
      </div>
      {picking && (
        <ExercisePicker exclude={mine.map((e) => e.exerciseId)} onClose={() => setPicking(false)}
          onAdd={(ids) => addExercises(session, ids, history)} />
      )}
    </>
  )
}

function EntryCard({ entry, session }: { entry: Entry; session: Session }) {
  const { exercise: getExercise, history } = useData()
  const exercise = getExercise(entry.exerciseId)
  if (!exercise) return null
  // 確定済みのセットは残し、未確定の入力欄だけを置き換える
  const use = (h: HistoryItem) => updateSets(entry.id, (sets) => [...sets.filter((s) => s.done), ...copySets(h)])
  const remove = async () => {
    const touched = entry.sets.some((s) => s.done) || entry.note.trim()
    if (touched && !(await confirmDialog(`「${exercise.name}」の記録をこの日から削除しますか？`, '削除', true))) return
    await db.entries.delete(entry.id)
  }
  return (
    <article className="card">
      <header className="row">
        <h3 className="grow">{exercise.name}</h3>
        <button className="link muted" onClick={remove}>種目を外す</button>
      </header>
      <PreviousRecord exercise={exercise} session={session} onUse={use} />
      <div className="sethead" aria-hidden="true">
        <span /><span>{exercise.type === 'bodyweight' ? '加重 kg' : exercise.type === 'dumbbell' ? '片手 kg' : 'kg'}</span><span>自力の回数</span><span />
      </div>
      <ol className="sets">
        {entry.sets.map((s, i) => (
          <SetRow key={i} entryId={entry.id} index={i} set={s} exercise={exercise}
            bests={personalBests(history, exercise.type, entry, session, i)} />
        ))}
      </ol>
      <button className="wide" onClick={() => addSet(entry.id)}>＋ セットを追加</button>
      <NoteField label="種目のメモ（次回、前回の記録と一緒に表示）" value={entry.note} onSave={(note) => db.entries.update(entry.id, { note })} />
    </article>
  )
}

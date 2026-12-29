import { useEffect, useState } from 'react'
import { cleanSession, deleteSession } from '../actions'
import { SessionEditor } from '../components/SessionEditor'
import { SetList } from '../components/SetText'
import { confirmDialog } from '../components/Sheet'
import { useData } from '../data'
import { db } from '../db'
import { addDays, fmtDate, parseDate, toDateStr, today, weekStart } from '../lib/date'
import { compareSession, doneSets } from '../lib/records'
import type { Session } from '../types'

export function Calendar({ openRecord }: { openRecord: () => void }) {
  const { sessions, places, history } = useData()
  const [date, setDate] = useState(today())
  const [month, setMonth] = useState(today().slice(0, 7))
  const [editing, setEditing] = useState<number | null>(null)
  const target = sessions.find((s) => s.id === editing)
  if (target) return <EditPast session={target} onClose={() => { setEditing(null); setDate(target.date); setMonth(target.date.slice(0, 7)) }} />

  const first = parseDate(`${month}-01`)
  const shift = (n: number) => setMonth(toDateStr(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7))
  const start = weekStart(`${month}-01`)
  const last = toDateStr(new Date(first.getFullYear(), first.getMonth() + 1, 0))
  const days: string[] = []
  for (let d = start; d <= last || days.length % 7; d = addDays(d, 1)) days.push(d)
  const trained = new Set([
    ...sessions.filter((s) => s.note || s.status === 'active').map((s) => s.date),
    ...history.filter((h) => h.entry.note || doneSets(h.entry).length > 0).map((h) => h.session.date),
  ])
  const list = sessions.filter((s) => s.date === date).sort(compareSession)

  const visible = places.filter((p) => !p.hidden)
  const add = async () => {
    const latest = [...sessions].sort(compareSession).at(-1)?.placeId
    const placeId = (visible.find((p) => p.id === latest) ?? visible[0])?.id
    if (placeId !== undefined) setEditing(await db.sessions.add({ date, placeId, note: '', status: 'done' }))
  }
  return (
    <>
      <header className="page"><h1 data-label="Calendar">カレンダー</h1></header>
      <section className="card">
        <div className="row monthnav">
          <button aria-label="前の月" onClick={() => shift(-1)}>‹</button>
          <h2 className="grow">{first.getFullYear()}年{first.getMonth() + 1}月</h2>
          <button aria-label="次の月" onClick={() => shift(1)}>›</button>
        </div>
        <div className="calendar">
          {[...'月火水木金土日'].map((w) => <span key={w} className="wd">{w}</span>)}
          {days.map((d) => (
            <button key={d} className={`day ${d.startsWith(month) ? '' : 'out'} ${d === today() ? 'today' : ''}`}
              aria-pressed={d === date} aria-label={`${fmtDate(d)}${trained.has(d) ? ' 記録あり' : ''}`} onClick={() => setDate(d)}>
              {Number(d.slice(8))}
              <i className={trained.has(d) ? 'dot' : ''} />
            </button>
          ))}
        </div>
      </section>
      <h2 className="dayhead">{fmtDate(date)}</h2>
      {list.map((s) => (
        <SessionSummary key={s.id} session={s} onEdit={() => (s.status === 'active' ? openRecord() : setEditing(s.id))} />
      ))}
      {list.length === 0 && <p className="muted">この日の記録はありません</p>}
      {date <= today() && visible.length > 0 && <button className="wide add" onClick={add}>＋ この日の記録を追加</button>}
    </>
  )
}

function EditPast({ session, onClose }: { session: Session; onClose: () => void }) {
  const { entries } = useData()
  // 別のタブへ移ったときは空の記録だけ片付ける（入力した値は残す）
  useEffect(() => () => void cleanSession(session.id), [session.id])
  const close = async () => {
    const rest = entries.filter((e) => e.sessionId === session.id).flatMap((e) => e.sets).filter((s) => !s.done).length
    if (rest > 0 && !(await confirmDialog(`✓していないセットが${rest}件あります。これらは記録されません。編集を終えますか？`, '編集を終える'))) return
    await cleanSession(session.id, true)
    onClose()
  }
  return (
    <>
      <header className="page"><h1 data-label="Edit">記録を編集</h1><button onClick={close}>完了</button></header>
      <SessionEditor session={session} />
      <button className="primary wide" onClick={close}>編集を終える</button>
    </>
  )
}

function SessionSummary({ session, onEdit }: { session: Session; onEdit: () => void }) {
  const { entries, exercise, placeName } = useData()
  const mine = entries
    .filter((e) => e.sessionId === session.id && (doneSets(e).length > 0 || e.note))
    .sort((a, b) => a.order - b.order)
  const unconfirmed = entries.filter((e) => e.sessionId === session.id).flatMap((e) => e.sets).filter((s) => !s.done).length
  const remove = async () => {
    if (await confirmDialog(`${fmtDate(session.date)} ${placeName(session.placeId)}の記録を削除しますか？元に戻せません。`, '削除', true))
      await deleteSession(session.id)
  }
  return (
    <article className="card">
      <header className="row">
        <h3 className="grow">{placeName(session.placeId)}{session.status === 'active' && '（記録中）'}</h3>
        <button className="link" onClick={onEdit}>編集</button>
        <button className="link danger-text" onClick={remove}>削除</button>
      </header>
      {mine.map((e) => {
        const ex = exercise(e.exerciseId)
        return ex && (
          <section key={e.id} className="summary">
            <h4>{ex.name}</h4>
            <SetList sets={doneSets(e)} type={ex.type} />
            {e.note && <p className="note">{e.note}</p>}
          </section>
        )
      })}
      {session.note && <p className="note">{session.note}</p>}
      {unconfirmed > 0 && <p className="muted">✓していないセットが{unconfirmed}件あります（集計には入りません）</p>}
    </article>
  )
}

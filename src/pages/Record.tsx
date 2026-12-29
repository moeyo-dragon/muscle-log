import { useState } from 'react'
import { addExercises, deleteSession, finishSession } from '../actions'
import { PlaceForm } from '../components/PlaceForm'
import { RmCalculator } from '../components/RmCalculator'
import { SessionEditor } from '../components/SessionEditor'
import { confirmDialog } from '../components/Sheet'
import { useData } from '../data'
import { db } from '../db'
import { needsBackup } from '../lib/backupReminder'
import { fmtDate, parseDate, today } from '../lib/date'
import { compareSession } from '../lib/records'
import type { Session, Template } from '../types'

const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function Record({ openMore }: { openMore: () => void }) {
  const { sessions } = useData()
  const [calc, setCalc] = useState(false)
  const active = sessions.find((s) => s.status === 'active')
  return (
    <>
      <header className="page">
        <h1 data-label={active ? 'In session' : 'Workout'}>{active ? '記録中' : '記録'}</h1>
        <button onClick={() => setCalc(true)}>RM計算</button>
      </header>
      {active ? <Active session={active} /> : <Start openMore={openMore} />}
      {calc && <RmCalculator onClose={() => setCalc(false)} />}
    </>
  )
}

function Active({ session }: { session: Session }) {
  const { entries } = useData()
  const sets = entries.filter((e) => e.sessionId === session.id).flatMap((e) => e.sets)
  const done = sets.filter((s) => s.done).length
  const finish = async () => {
    const rest = sets.length - done
    if (rest > 0 && !(await confirmDialog(`✓していないセットが${rest}件あります。これらは記録されません。終了しますか？`, '終了する'))) return
    await finishSession(session.id)
    window.scrollTo(0, 0)
  }
  const discard = async () => {
    if (await confirmDialog('この日の入力をすべて破棄しますか？元に戻せません。', '破棄する', true)) await deleteSession(session.id)
  }
  return (
    <>
      {session.date !== today() && (
        <p className="banner">
          <b>{fmtDate(session.date)} の記録が終了していません。</b>
          このまま入力すると、{fmtDate(session.date)} の記録になります。今日の分は、終了してから新しく始めてください。
          <button className="link" onClick={finish}>この記録を終了する</button>
        </p>
      )}
      <SessionEditor session={session} />
      <button className="primary wide" onClick={finish}>トレーニングを終了（{done}セット）</button>
      <button className="wide danger-text" onClick={discard}>破棄する</button>
    </>
  )
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function DateHero({ date }: { date: string }) {
  const d = parseDate(date)
  return (
    <p className="datehero" aria-label={fmtDate(date)}>
      <b aria-hidden="true">{date.slice(5).replace('-', '.')}</b>
      <span aria-hidden="true">{WEEKDAYS[d.getDay()]}<br />{d.getFullYear()}</span>
    </p>
  )
}

function Start({ openMore }: { openMore: () => void }) {
  const { places, templates, sessions, history, exercise } = useData()
  const visible = places.filter((p) => !p.hidden)
  const lastPlace = [...sessions].sort(compareSession).at(-1)?.placeId
  const [picked, setPicked] = useState<number | null>(null)
  const [addingPlace, setAddingPlace] = useState(false)
  const placeId = [picked, lastPlace].find((id) => visible.some((p) => p.id === id)) ?? visible[0]?.id

  const start = async (template?: Template) => {
    if (placeId === undefined) return
    const values = { date: today(), placeId, note: '', status: 'active' as const }
    const id = await db.sessions.add(values)
    const ids = template?.exerciseIds.filter((x) => exercise(x)?.hidden === false) ?? []
    await addExercises({ ...values, id }, ids, history)
  }
  return (
    <>
      {!isStandalone() && (
        <p className="banner">
          <b>ホーム画面に追加して、そのアイコンから使ってください。</b>
          ブラウザのタブとは記録の保存場所が別になります。Chromeでは、アドレスバーの共有ボタン →「ホーム画面に追加」です。
        </p>
      )}
      {needsBackup(sessions) && (
        <p className="banner">
          <b>バックアップから14日以上たっています。</b>スマホの故障に備えて書き出しておきましょう。
          <button className="link" onClick={openMore}>バックアップへ</button>
        </p>
      )}
      <DateHero date={today()} />
      <section className="card">
        <h2>場所</h2>
        <div className="chips">
          {visible.map((p) => (
            <button key={p.id} className="chip" aria-pressed={p.id === placeId} onClick={() => setPicked(p.id)}>{p.name}</button>
          ))}
          <button className="chip dashed" onClick={() => setAddingPlace(true)}>＋ 場所を追加</button>
        </div>
        {visible.length === 0 && <p className="muted">まず、いつも行くジムを追加してください</p>}
      </section>
      <section className="card">
        <h2>メニューを選んで開始</h2>
        {templates.map((t) => (
          <button key={t.id} className="wide item" disabled={placeId === undefined} onClick={() => start(t)}>
            <b>{t.name}</b>
            <small>{t.exerciseIds.map((id) => exercise(id)?.name).filter(Boolean).join('、')}</small>
          </button>
        ))}
        {templates.length === 0 && <p className="muted">「その他」でテンプレートを作ると、ここから種目をまとめて呼び出せます</p>}
        <button className="primary wide" disabled={placeId === undefined} onClick={() => start()}>種目を選びながら開始</button>
      </section>
      {addingPlace && <PlaceForm onClose={() => setAddingPlace(false)} onCreated={setPicked} />}
    </>
  )
}

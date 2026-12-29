import { useMemo, useState } from 'react'
import { LineChart } from '../components/LineChart'
import { weightText } from '../components/SetText'
import { useData } from '../data'
import { addDays, daysBetween, fmtDate, fmtShort, today, weekStart } from '../lib/date'
import { doneSets } from '../lib/records'
import { fmt1 } from '../lib/rm'
import { dailyPoints, lastTrained, weeklySets, type DailyPoint } from '../lib/stats'
import { PARTS } from '../types'

const RANGES = [{ label: '3か月', days: 91 }, { label: '1年', days: 365 }, { label: '全期間', days: null }]

export function Analytics() {
  return (
    <>
      <header className="page"><h1 data-label="Progress">分析</h1></header>
      <Progress />
      <Weekly />
    </>
  )
}

function Progress() {
  const { history, exercises, placeName } = useData()
  const [picked, setPicked] = useState<number | null>(null)
  const [place, setPlace] = useState<number | null>(null)
  const [range, setRange] = useState(0)
  const recorded = history.filter((h) => doneSets(h.entry).length > 0)
  const options = exercises.filter((e) => recorded.some((h) => h.entry.exerciseId === e.id))
  // 選んでいなければ、最後に行った種目を出す
  const exercise = options.find((e) => e.id === picked) ?? options.find((e) => e.id === recorded.at(-1)?.entry.exerciseId)
  const placeIds = [...new Set(recorded.filter((h) => h.entry.exerciseId === exercise?.id).map((h) => h.session.placeId))]
  const placeId = place !== null && placeIds.includes(place) ? place : null
  const all = useMemo(() => (exercise ? dailyPoints(history, exercise, placeId) : []), [history, exercise, placeId])
  if (!exercise) return <section className="card"><h2>1RMの推移</h2><p className="muted">記録がたまると、ここにグラフが出ます</p></section>

  const days = RANGES[range].days
  const from = days === null ? '' : addDays(today(), -days)
  const points = all.filter((p) => p.date >= from)
  const body = exercise.type === 'bodyweight'
  const unit = body ? '回' : 'kg'
  const describe = (p: DailyPoint) => `${weightText(p.set.weight, exercise.type)} × ${p.set.reps}回`
  const diff = points.length > 1 ? points.at(-1)!.value - points[0].value : null
  return (
    <section className="card">
      <h2>{body ? '最高回数の推移' : '1RMの推移'}</h2>
      <div className="row filters">
        <select className="grow" aria-label="種目" value={exercise.id} onChange={(e) => setPicked(Number(e.target.value))}>
          {PARTS.map((part) => {
            const items = options.filter((e) => e.part === part)
            return items.length > 0 && <optgroup key={part} label={part}>{items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>
          })}
        </select>
        <select aria-label="場所" value={placeId ?? ''} onChange={(e) => setPlace(e.target.value ? Number(e.target.value) : null)}>
          <option value="">全体</option>
          {placeIds.map((id) => <option key={id} value={id}>{placeName(id)}</option>)}
        </select>
      </div>
      <div className="segment">
        {RANGES.map((r, i) => <button key={r.label} aria-pressed={i === range} onClick={() => setRange(i)}>{r.label}</button>)}
      </div>
      {points.length === 0 ? <p className="muted">この期間の記録はありません</p> : (
        <>
          {diff !== null && (
            <p className="delta">
              <b>{diff > 0 ? '+' : diff < 0 ? '−' : '±'}{fmt1(Math.abs(diff))}{unit}</b>
              <small>{fmtDate(points[0].date)} の {fmt1(points[0].value)}{unit} から</small>
            </p>
          )}
          <LineChart points={points} unit={unit} describe={describe} />
          <p className="legend"><i /> {body ? '最高回数を更新した日' : '1RMの自己ベストを更新した日'}</p>
          <details>
            <summary>数値で見る</summary>
            <table>
              <thead><tr><th>日付</th><th>{body ? '回数' : '1RM'}</th><th>セット</th></tr></thead>
              <tbody>{[...points].reverse().map((p) => (
                <tr key={p.date}><td>{fmtDate(p.date)}</td><td>{fmt1(p.value)}{unit}{p.isBest && ' ★'}</td><td>{describe(p)}</td></tr>
              ))}</tbody>
            </table>
          </details>
        </>
      )}
    </section>
  )
}

function Weekly() {
  const { history, exercises } = useData()
  const thisWeek = weekStart(today())
  // 日付が変わっても「今週」がずれないよう、今週から何週前かで持つ
  const [weeksAgo, setWeeksAgo] = useState(0)
  const monday = addDays(thisWeek, -7 * weeksAgo)
  const counts = weeklySets(history, exercises, monday)
  const last = lastTrained(history, exercises)
  const max = Math.max(1, ...counts.values())
  const ago = (d: string) => { const n = daysBetween(d, today()); return n === 0 ? '今日' : `${n}日前` }
  return (
    <section className="card">
      <h2>部位別の週間セット数</h2>
      <div className="row monthnav">
        <button aria-label="前の週" onClick={() => setWeeksAgo(weeksAgo + 1)}>‹</button>
        <span className="grow">{fmtShort(monday)}〜{fmtShort(addDays(monday, 6))}{monday === thisWeek && '（今週）'}</span>
        <button aria-label="次の週" disabled={weeksAgo === 0} onClick={() => setWeeksAgo(weeksAgo - 1)}>›</button>
      </div>
      <table className="bars">
        <thead><tr><th>部位</th><th>セット数</th><th>最後に鍛えた日</th></tr></thead>
        <tbody>
          {PARTS.map((p) => {
            const n = counts.get(p) ?? 0
            const d = last.get(p)
            return (
              <tr key={p}>
                <td>{p}</td>
                <td><div className="bar"><i style={{ width: `${(n / max) * 80}%` }} /><b>{n}</b></div></td>
                <td>{d ? ago(d) : '–'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

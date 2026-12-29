import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { MuscleDB } from '../db'
import type { Entry, Exercise, HistoryItem, Session, SetRecord } from '../types'
import { exportBackup, parseBackup, restoreBackup } from './backup'
import { daysBetween, weekStart } from './date'
import { buildHistory, copySets, findPrevious, personalBests } from './records'
import { estimate1RM, fmt1, weightForReps } from './rm'
import { dailyPoints, lastTrained, weeklySets } from './stats'

const set = (weight: number, reps: number, extra: Partial<SetRecord> = {}): SetRecord => ({ weight, reps, done: true, ...extra })
let nextId = 1
const item = (date: string, placeId: number, sets: SetRecord[], exerciseId = 1): HistoryItem => {
  const id = nextId++
  const session: Session = { id, date, placeId, note: '', status: 'done' }
  const entry: Entry = { id, sessionId: id, exerciseId, order: 0, note: '', sets }
  return { session, entry }
}
const hist = (...items: HistoryItem[]) => buildHistory(items.map((i) => i.session), items.map((i) => i.entry))
const best = (h: HistoryItem[], cur: HistoryItem, i = 0, type: Exercise['type'] = 'normal') =>
  personalBests(h, type, cur.entry, cur.session, i)
const ex = (id: number, part: Exercise['part'], type: Exercise['type'] = 'normal'): Exercise =>
  ({ id, name: `e${id}`, part, type, step: 2.5, hidden: false })

describe('1RM', () => {
  it('Epley式。1回は重量そのもの、高回数も例外なし', () => {
    expect(estimate1RM(100, 1)).toBe(100)
    expect(fmt1(estimate1RM(60, 10)!)).toBe('80')
    expect(fmt1(estimate1RM(60, 20)!)).toBe('100')
  })
  it('自力0回・重量なしは計算しない', () => {
    expect(estimate1RM(60, 0)).toBeNull()
    expect(estimate1RM(0, 10)).toBeNull()
    expect(estimate1RM(null, 10)).toBeNull()
  })
  it('目安重量は1RMの逆算と一致する', () => {
    for (let r = 1; r <= 20; r++) expect(estimate1RM(weightForReps(100, r), r)).toBeCloseTo(100)
  })
})

describe('前回の検索', () => {
  const a1 = item('2026-01-01', 1, [set(60, 10, { assist: 2 }), set(60, 8, { done: false })])
  const b = item('2026-01-05', 2, [set(70, 10)])
  const empty = item('2026-01-06', 1, [set(99, 9, { done: false })])
  const cur = item('2026-01-08', 1, [])
  const later = item('2026-02-01', 1, [set(80, 10)])
  const h = hist(later, cur, empty, b, a1)
  it('同じ場所の、現在より前の、確定済みの記録を返す', () => {
    expect(findPrevious(h, 1, cur.session, 'here')?.entry.id).toBe(a1.entry.id)
    expect(findPrevious(h, 1, cur.session, 'elsewhere')?.entry.id).toBe(b.entry.id)
    expect(findPrevious(h, 2, cur.session, 'here')).toBeUndefined()
  })
  it('コピーは確定セットだけで、補助回数を含まない', () => {
    expect(copySets(a1)).toEqual([{ weight: 60, reps: 10, done: false }])
  })
})

describe('自己ベスト', () => {
  const past = item('2026-01-01', 1, [set(60, 10)])
  it('初回は出さない（同じ日の2セット目が上でも）', () => {
    const cur = item('2026-01-01', 1, [set(60, 10), set(70, 10)])
    expect(best(hist(cur), cur, 1)).toEqual([])
  })
  it('同値は出さず、上回れば出す', () => {
    const same = item('2026-01-08', 1, [set(60, 10)])
    expect(best(hist(past, same), same)).toEqual([])
    const up = item('2026-01-08', 1, [set(60, 11)])
    expect(best(hist(past, up), up)).toEqual([{ metric: 'rm', here: true, all: true }])
    const heavy = item('2026-01-08', 1, [set(65, 1)])
    expect(best(hist(past, heavy), heavy)).toEqual([{ metric: 'weight', here: true, all: true }])
  })
  it('20回のセットも判定に使う', () => {
    const cur = item('2026-01-08', 1, [set(50, 20)])
    expect(best(hist(past, cur), cur).map((b) => b.metric)).toEqual(['rm'])
  })
  it('場所別と全体を区別する', () => {
    const other = item('2026-01-02', 2, [set(100, 10)])
    const cur = item('2026-01-08', 1, [set(60, 12)])
    expect(best(hist(past, other, cur), cur)).toEqual([{ metric: 'rm', here: true, all: false }])
  })
  it('補助回数は影響しない', () => {
    const cur = item('2026-01-08', 1, [set(60, 10, { assist: 5 }), set(80, 0, { assist: 3 })])
    const h = hist(past, cur)
    expect(best(h, cur, 0)).toEqual([])
    expect(best(h, cur, 1)).toEqual([])
  })
  it('自重は同じ加重での回数を比べる', () => {
    const p = item('2026-01-01', 1, [set(0, 10), set(10, 5)])
    const cur = item('2026-01-08', 1, [set(10, 6), set(0, 9), set(20, 3)])
    const h = hist(p, cur)
    expect(best(h, cur, 0, 'bodyweight')).toEqual([{ metric: 'reps', here: true, all: true }])
    expect(best(h, cur, 1, 'bodyweight')).toEqual([])
    expect(best(h, cur, 2, 'bodyweight')).toEqual([])
  })
})

describe('集計', () => {
  it('週は月曜に始まる', () => {
    expect(weekStart('2026-01-05')).toBe('2026-01-05')
    expect(weekStart('2026-01-11')).toBe('2026-01-05')
    expect(weekStart('2026-01-01')).toBe('2025-12-29')
    expect(daysBetween('2025-12-29', '2026-01-05')).toBe(7)
  })
  it('週間セット数は日曜まで・確定分だけ', () => {
    const h = hist(
      item('2026-01-04', 1, [set(60, 10)]),
      item('2026-01-05', 1, [set(60, 10), set(60, 9, { done: false })]),
      item('2026-01-11', 1, [set(60, 10)]),
      item('2026-01-12', 1, [set(60, 10)]),
    )
    expect(weeklySets(h, [ex(1, '胸')], '2026-01-05').get('胸')).toBe(2)
    expect(lastTrained(h, [ex(1, '胸')]).get('胸')).toBe('2026-01-12')
  })
  it('グラフは1日1点で、場所を絞れ、更新日に印が付く', () => {
    const h = hist(
      item('2026-01-01', 1, [set(60, 10), set(60, 5, { assist: 9 })]),
      item('2026-01-02', 2, [set(90, 10)]),
      item('2026-01-03', 1, [set(66, 10)]),
    )
    const all = dailyPoints(h, ex(1, '胸'), null)
    expect(all.map((p) => [Math.round(p.value), p.isBest])).toEqual([[80, false], [120, true], [88, false]])
    expect(dailyPoints(h, ex(1, '胸'), 1).map((p) => p.isBest)).toEqual([false, true])
  })
})

describe('バックアップ', () => {
  const seed = async (db: MuscleDB) => {
    const placeId = await db.places.add({ name: 'ジムA', hidden: false })
    await db.templates.add({ name: '胸の日', exerciseIds: [1, 2] })
    const sessionId = await db.sessions.add({ date: '2026-01-01', placeId, note: 'メモ', status: 'done' })
    await db.entries.add({ sessionId, exerciseId: 1, order: 0, note: '', sets: [set(60, 10, { assist: 2 }), set(62.5, 8)] })
  }
  it('書き出し→復元で一致する', async () => {
    const a = new MuscleDB('a')
    await seed(a)
    const text = JSON.stringify(await exportBackup(a))
    const b = new MuscleDB('b')
    await restoreBackup(b, parseBackup(text))
    expect((await exportBackup(b)).data).toEqual((await exportBackup(a)).data)
  })
  it('壊れたファイルを拒否する', async () => {
    const a = new MuscleDB('c')
    await seed(a)
    const good = await exportBackup(a)
    const broken = (f: (b: any) => void) => {
      const copy = structuredClone(good)
      f(copy)
      return () => parseBackup(JSON.stringify(copy))
    }
    expect(() => parseBackup('{"app":')).toThrow('読み取れません')
    expect(() => parseBackup('{}')).toThrow('バックアップファイルではありません')
    expect(broken((b) => (b.version = 99))).toThrow('バージョン')
    expect(broken((b) => delete b.data.entries)).toThrow('記録')
    expect(broken((b) => (b.data.entries[0].sets[0].weight = '60'))).toThrow('記録')
    expect(broken((b) => (b.data.entries[0].sessionId = 999))).toThrow('記録')
    expect(broken((b) => (b.data.sessions[0].date = '2026-02-31'))).toThrow('トレーニング日')
    expect(broken((b) => b.data.places.push(b.data.places[0]))).toThrow('場所')
  })
})

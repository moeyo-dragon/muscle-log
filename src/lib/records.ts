import type { Entry, ExerciseType, HistoryItem, Session, SetRecord } from '../types'
import { set1RM } from './rm'

export const doneSets = (e: Entry) => e.sets.filter((s) => s.done)

/** 日付順。同じ日なら作成順 */
export const compareSession = (a: Session, b: Session) =>
  a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1

export function buildHistory(sessions: Session[], entries: Entry[]): HistoryItem[] {
  const byId = new Map(sessions.map((s) => [s.id, s]))
  return entries
    .flatMap((entry) => {
      const session = byId.get(entry.sessionId)
      return session ? [{ entry, session }] : []
    })
    .sort((a, b) => compareSession(a.session, b.session) || a.entry.order - b.entry.order)
}

/** current より前で、その種目を最後に行った記録。同じ場所／他の場所を分けて探す */
export function findPrevious(
  history: HistoryItem[], exerciseId: number, current: Session, where: 'here' | 'elsewhere',
): HistoryItem | undefined {
  return history.findLast(
    (h) =>
      h.entry.exerciseId === exerciseId &&
      (h.session.placeId === current.placeId) === (where === 'here') &&
      compareSession(h.session, current) < 0 &&
      doneSets(h.entry).length > 0,
  )
}

/** 前回の確定セットを、未確定の入力値としてコピーする。補助回数は引き継がない */
export const copySets = (prev?: HistoryItem): SetRecord[] =>
  prev ? doneSets(prev.entry).map((s) => ({ weight: s.weight, reps: s.reps, done: false })) : []

export type Metric = 'rm' | 'weight' | 'reps'
export interface PersonalBest { metric: Metric; here: boolean; all: boolean }

const EPS = 1e-9

/**
 * entry の index 番目のセットが、それ以前の記録を上回ったか。
 * 比較相手は過去のセッションと、同じ日のそれより前のセット。
 * 過去のセッションがない（初回）ときは自己ベストとしない。
 */
export function personalBests(
  history: HistoryItem[], type: ExerciseType, entry: Entry, session: Session, index: number,
): PersonalBest[] {
  const target = entry.sets[index]
  if (!target?.done || !target.reps || target.weight === null) return []
  const past = history.filter(
    (h) => h.entry.exerciseId === entry.exerciseId && compareSession(h.session, session) < 0,
  )
  const earlierToday = entry.sets.slice(0, index).filter((s) => s.done)

  const beats = (items: HistoryItem[], value: (s: SetRecord) => number | null) => {
    const mine = value(target)
    const base = items.flatMap((h) => doneSets(h.entry)).map(value).filter((v) => v !== null)
    if (mine === null || base.length === 0) return false
    const today = earlierToday.map(value).filter((v) => v !== null)
    return mine > Math.max(...base, ...today) + EPS
  }
  const here = past.filter((h) => h.session.placeId === session.placeId)
  const check = (metric: Metric, value: (s: SetRecord) => number | null): PersonalBest => ({
    metric, here: beats(here, value), all: beats(past, value),
  })
  const checks =
    type === 'bodyweight'
      ? [check('reps', (s) => (s.weight === target.weight && s.reps ? s.reps : null))]
      : [check('rm', set1RM), check('weight', (s) => (s.reps ? s.weight : null))]
  return checks.filter((c) => c.here || c.all)
}

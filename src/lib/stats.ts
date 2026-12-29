import type { Exercise, HistoryItem, Part, SetRecord } from '../types'
import { addDays } from './date'
import { doneSets } from './records'
import { set1RM } from './rm'

export interface DailyPoint { date: string; value: number; set: SetRecord; isBest: boolean }

/**
 * 1日1点の推移。値はその日の最高1RM（自重種目は最高回数）。
 * isBest はそれまでの最高を更新した日（初日は除く）。
 */
export function dailyPoints(history: HistoryItem[], exercise: Exercise, placeId: number | null): DailyPoint[] {
  const byDate = new Map<string, { value: number; set: SetRecord }>()
  for (const h of history) {
    if (h.entry.exerciseId !== exercise.id) continue
    if (placeId !== null && h.session.placeId !== placeId) continue
    for (const set of doneSets(h.entry)) {
      const value = exercise.type === 'bodyweight' ? set.reps || null : set1RM(set)
      if (value === null) continue
      const cur = byDate.get(h.session.date)
      if (!cur || value > cur.value) byDate.set(h.session.date, { value, set })
    }
  }
  let max: number | null = null
  return [...byDate]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, p]) => {
      const isBest = max !== null && p.value > max + 1e-9
      max = Math.max(max ?? p.value, p.value)
      return { date, ...p, isBest }
    })
}

export function weeklySets(history: HistoryItem[], exercises: Exercise[], monday: string): Map<Part, number> {
  const next = addDays(monday, 7)
  const partOf = new Map(exercises.map((e) => [e.id, e.part]))
  const out = new Map<Part, number>()
  for (const h of history) {
    if (h.session.date < monday || h.session.date >= next) continue
    const part = partOf.get(h.entry.exerciseId)
    if (part) out.set(part, (out.get(part) ?? 0) + doneSets(h.entry).length)
  }
  return out
}

export function lastTrained(history: HistoryItem[], exercises: Exercise[]): Map<Part, string> {
  const partOf = new Map(exercises.map((e) => [e.id, e.part]))
  const out = new Map<Part, string>()
  for (const h of history) {
    const part = partOf.get(h.entry.exerciseId)
    if (!part || doneSets(h.entry).length === 0) continue
    if (h.session.date > (out.get(part) ?? '')) out.set(part, h.session.date)
  }
  return out
}

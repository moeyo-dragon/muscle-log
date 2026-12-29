import { fmt1, fmtWeight, set1RM } from '../lib/rm'
import type { ExerciseType, SetRecord } from '../types'

export function weightText(weight: number | null, type: ExerciseType) {
  if (type !== 'bodyweight') return `${fmtWeight(weight ?? 0)}kg`
  return !weight ? '自重' : `自重${weight > 0 ? '+' : '−'}${fmtWeight(Math.abs(weight))}kg`
}

/** 確定済みセットの一覧。最高1RMも添える */
export function SetList({ sets, type }: { sets: SetRecord[]; type: ExerciseType }) {
  const best = type === 'bodyweight' ? 0 : Math.max(0, ...sets.map((s) => set1RM(s) ?? 0))
  return (
    <>
      <ol className="setlist">
        {sets.map((s, i) => (
          <li key={i}>
            {weightText(s.weight, type)} × {s.reps ?? 0}回
            {!!s.assist && <span className="assist"> ＋補助{s.assist}回</span>}
          </li>
        ))}
      </ol>
      {best > 0 && <p className="rmline">1RM <b>{fmt1(best)}</b>kg</p>}
    </>
  )
}

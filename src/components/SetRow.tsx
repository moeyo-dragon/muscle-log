import { updateSet, updateSets } from '../actions'
import type { PersonalBest } from '../lib/records'
import { fmt1, set1RM } from '../lib/rm'
import type { Exercise, SetRecord } from '../types'
import { NumberStepper } from './NumberStepper'
import { confirmDialog } from './Sheet'

const METRIC = { rm: '1RM', weight: '最高重量', reps: '最高回数' }
const scope = (b: PersonalBest) => (b.here && b.all ? 'この場所・全体' : b.all ? '全体' : 'この場所')

export function SetRow({ entryId, index, set, exercise, bests }: {
  entryId: number; index: number; set: SetRecord; exercise: Exercise; bests: PersonalBest[]
}) {
  const body = exercise.type === 'bodyweight'
  const patch = (fn: (s: SetRecord) => Partial<SetRecord>) =>
    updateSet(entryId, index, (s) => {
      const next = { ...s, ...fn(s) }
      // 確定済みの値は、欄を空にしても消さず元に戻す（自重の重量は「加重なし」にする）
      if (next.done) {
        next.weight ??= body ? 0 : s.weight
        next.reps ??= s.reps
        // 自力も補助も0回なら、行っていないので確定を外す
        if (!next.reps && !next.assist) next.done = false
      }
      return next
    })
  // 自重は重量が空なら「加重なし」、補助だけのセットは自力0回とみなす
  const filled = (s: SetRecord) => ({ weight: s.weight ?? (body ? 0 : null), reps: s.reps ?? (s.assist ? 0 : null) })
  const { weight, reps } = filled(set)
  const ready = weight !== null && reps !== null && reps + (set.assist ?? 0) > 0
  const rm = body ? null : set1RM(set)
  const remove = async () => {
    if (set.done && !(await confirmDialog(`確定済みの${index + 1}セット目を削除しますか？`, '削除', true))) return
    await updateSets(entryId, (sets) => sets.filter((_, i) => i !== index))
  }

  return (
    <li className={`setrow ${set.done ? 'done' : ''}`}>
      <div className="setmain">
        <span className="setno">{index + 1}</span>
        <NumberStepper label={`${index + 1}セット目の重量`} value={set.weight} step={exercise.step} negative={body}
          onChange={(v) => patch(() => ({ weight: v }))} onStep={(fn) => patch((s) => ({ weight: fn(s.weight) }))} />
        <NumberStepper label={`${index + 1}セット目の回数`} value={set.reps} step={1} integer
          onChange={(v) => patch(() => ({ reps: v }))} onStep={(fn) => patch((s) => ({ reps: fn(s.reps) }))} />
        <button className="check" aria-label={`${index + 1}セット目を確定`} aria-pressed={set.done}
          disabled={!set.done && !ready} onClick={() => patch((s) => (s.done ? { done: false } : { ...filled(s), done: true }))}>
          ✓
        </button>
      </div>
      <div className="setsub">
        {!body && <span className="rm">1RM <b>{rm === null ? '–' : fmt1(rm)}</b>{rm !== null && 'kg'}</span>}
        <span className="grow" />
        {set.assist === undefined ? (
          <button className="link" onClick={() => patch(() => ({ assist: 1 }))}>＋補助</button>
        ) : (
          <span className="assistbox">
            補助
            <NumberStepper label={`${index + 1}セット目の補助回数`} value={set.assist} step={1} integer
              onChange={(v) => patch(() => ({ assist: v || undefined }))}
              onStep={(fn) => patch((s) => ({ assist: fn(s.assist ?? 0) || undefined }))} />
            回
          </span>
        )}
        <button className="link muted" aria-label={`${index + 1}セット目を削除`} onClick={remove}>削除</button>
      </div>
      {bests.length > 0 && (
        <p className="best" role="status">
          <span aria-hidden="true">★</span> 自己ベスト更新 {bests.map((b) => `${METRIC[b.metric]}（${scope(b)}）`).join('・')}
        </p>
      )}
    </li>
  )
}

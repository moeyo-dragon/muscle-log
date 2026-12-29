import { useState } from 'react'
import { estimate1RM, fmt1, weightForReps } from '../lib/rm'
import { NumberStepper } from './NumberStepper'
import { Sheet } from './Sheet'

export function RmCalculator({ onClose }: { onClose: () => void }) {
  const [weight, setWeight] = useState<number | null>(60)
  const [reps, setReps] = useState<number | null>(10)
  const rm = estimate1RM(weight, reps)
  return (
    <Sheet title="RM計算" onClose={onClose}>
      <div className="calc">
        <div className="field">重量(kg)<NumberStepper label="重量" value={weight} step={2.5} onChange={setWeight} onStep={setWeight} /></div>
        <div className="field">回数<NumberStepper label="回数" value={reps} step={1} integer onChange={setReps} onStep={setReps} /></div>
      </div>
      <p className="hero">推定1RM<b>{rm === null ? '–' : fmt1(rm)}</b>kg</p>
      {rm !== null && (
        <table>
          <thead><tr><th>回数</th><th>目安重量</th><th>1RM比</th></tr></thead>
          <tbody>
            {Array.from({ length: 20 }, (_, i) => i + 1).map((r) => (
              <tr key={r} className={r === reps ? 'current' : ''}>
                <td>{r}回</td><td>{fmt1(weightForReps(rm, r))}kg</td><td>{Math.round((weightForReps(rm, r) / rm) * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Sheet>
  )
}

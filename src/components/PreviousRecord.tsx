import { useData } from '../data'
import { doneSets, findPrevious } from '../lib/records'
import { fmtDate } from '../lib/date'
import type { Exercise, HistoryItem, Session } from '../types'
import { SetList } from './SetText'

export function PreviousRecord({ exercise, session, onUse }: {
  exercise: Exercise; session: Session; onUse: (h: HistoryItem) => void
}) {
  const { history, placeName } = useData()
  const here = findPrevious(history, exercise.id, session, 'here')
  const other = findPrevious(history, exercise.id, session, 'elsewhere')
  return (
    <div className="previous">
      {here ? (
        <section>
          <div className="row">
            <h4 className="grow">前回 {fmtDate(here.session.date)}</h4>
            <button className="link" onClick={() => onUse(here)}>この値を使う</button>
          </div>
          <SetList sets={doneSets(here.entry)} type={exercise.type} />
          {here.entry.note && <p className="note">{here.entry.note}</p>}
        </section>
      ) : (
        <p className="muted">この場所での記録はまだありません</p>
      )}
      {other && (
        <section className="other">
          <h4>{placeName(other.session.placeId)} {fmtDate(other.session.date)}</h4>
          <SetList sets={doneSets(other.entry)} type={exercise.type} />
          {other.entry.note && <p className="note">{other.entry.note}</p>}
          <button className="link" onClick={() => onUse(other)}>この値を使う</button>
        </section>
      )}
    </div>
  )
}

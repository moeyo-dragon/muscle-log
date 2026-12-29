import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from './db'
import { today } from './lib/date'
import { buildHistory } from './lib/records'
import type { Entry, Exercise, HistoryItem, Place, Session, Template } from './types'

interface Data {
  places: Place[]; exercises: Exercise[]; templates: Template[]; sessions: Session[]; entries: Entry[]
  history: HistoryItem[]
  placeName: (id: number) => string
  exercise: (id: number) => Exercise | undefined
}
const Ctx = createContext<Data | null>(null)
export const useData = () => useContext(Ctx)!

/** 開いたまま日付が変わったとき、画面を描き直すための今日の日付 */
function useToday() {
  const [date, setDate] = useState(today)
  useEffect(() => {
    const update = () => setDate(today())
    const timer = setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return date
}

/** DBの全データを読み込み、変更があれば画面へ反映する */
export function DataProvider({ children }: { children: ReactNode }) {
  const places = useLiveQuery(() => db.places.toArray())
  const exercises = useLiveQuery(() => db.exercises.toArray())
  const templates = useLiveQuery(() => db.templates.toArray())
  const log = useLiveQuery(() =>
    db.transaction('r', db.sessions, db.entries, async () => ({
      sessions: await db.sessions.toArray(),
      entries: await db.entries.toArray(),
    })),
  )
  const date = useToday()
  const value = useMemo<Data | null>(() => {
    if (!places || !exercises || !templates || !log) return null
    const placeMap = new Map(places.map((p) => [p.id, p.name]))
    const exMap = new Map(exercises.map((e) => [e.id, e]))
    return {
      places, exercises, templates, ...log,
      history: buildHistory(log.sessions, log.entries),
      placeName: (id) => placeMap.get(id) ?? '（不明な場所）',
      exercise: (id) => exMap.get(id),
    }
  }, [places, exercises, templates, log, date])
  if (!value) return null
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

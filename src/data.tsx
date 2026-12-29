import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { db } from './db'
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
  }, [places, exercises, templates, log])
  if (!value) return null
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

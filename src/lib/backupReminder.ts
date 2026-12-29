import type { Session } from '../types'
import { daysBetween, toDateStr, today } from './date'

const KEY = 'lastBackupAt'

export const getLastBackup = () => localStorage.getItem(KEY)
export const markBackup = (iso: string) => localStorage.setItem(KEY, iso)

/** 前回の書き出し（なければ最初の記録）から14日たち、記録があるか */
export function needsBackup(sessions: Session[]): boolean {
  if (sessions.length === 0) return false
  const last = getLastBackup()
  const since = last ? toDateStr(new Date(last)) : sessions.reduce((m, s) => (s.date < m ? s.date : m), today())
  return daysBetween(since, today()) >= 14
}

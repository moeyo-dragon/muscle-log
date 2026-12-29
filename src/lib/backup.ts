import type { MuscleDB } from '../db'
import { EXERCISE_TYPES, PARTS, type Entry, type Exercise, type Place, type Session, type Template } from '../types'
import { parseDate, toDateStr } from './date'

const APP = 'muscle-log'
const VERSION = 1

export interface BackupData {
  places: Place[]; exercises: Exercise[]; templates: Template[]; sessions: Session[]; entries: Entry[]
}
export interface Backup { app: string; version: number; exportedAt: string; data: BackupData }

const tables = (db: MuscleDB) => [db.places, db.exercises, db.templates, db.sessions, db.entries]

export async function exportBackup(db: MuscleDB): Promise<Backup> {
  const data = await db.transaction('r', tables(db), async () => ({
    places: await db.places.toArray(),
    exercises: await db.exercises.toArray(),
    templates: await db.templates.toArray(),
    sessions: await db.sessions.toArray(),
    entries: await db.entries.toArray(),
  }))
  return { app: APP, version: VERSION, exportedAt: new Date().toISOString(), data }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0
const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && toDateStr(parseDate(v)) === v

const isSet = (v: unknown) =>
  isObj(v) && (v.weight === null || isNum(v.weight)) && (v.reps === null || isCount(v.reps)) &&
  (v.assist === undefined || isCount(v.assist)) && isBool(v.done) &&
  (!v.done || (v.weight !== null && v.reps !== null))

/** ファイルの中身を検査して返す。問題があれば日本語のメッセージで例外を投げる */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('ファイルを読み取れません。壊れているか、別の種類のファイルです。')
  }
  if (!isObj(raw) || raw.app !== APP || !isObj(raw.data) || !isStr(raw.exportedAt) || Number.isNaN(Date.parse(raw.exportedAt)))
    throw new Error('このアプリのバックアップファイルではありません。')
  if (raw.version !== VERSION) throw new Error('対応していないバージョンのバックアップです。')

  const data = raw.data
  const check = (name: keyof BackupData, label: string, ok: (r: Obj) => boolean): Set<unknown> => {
    const rows = data[name]
    const valid = Array.isArray(rows) && rows.every((r) => isObj(r) && isId(r.id) && ok(r))
    const ids = new Set(valid ? (rows as Obj[]).map((r) => r.id) : [])
    if (!valid || ids.size !== (rows as unknown[]).length) throw new Error(`バックアップの「${label}」のデータが壊れています。`)
    return ids
  }
  const places = check('places', '場所', (r) => isStr(r.name) && isBool(r.hidden))
  const exercises = check('exercises', '種目', (r) =>
    isStr(r.name) && PARTS.includes(r.part as never) && EXERCISE_TYPES.includes(r.type as never) &&
    isNum(r.step) && r.step > 0 && isBool(r.hidden))
  check('templates', 'テンプレート', (r) =>
    isStr(r.name) && Array.isArray(r.exerciseIds) && r.exerciseIds.every((id) => exercises.has(id)))
  const sessions = check('sessions', 'トレーニング日', (r) =>
    isDate(r.date) && places.has(r.placeId) && isStr(r.note) && (r.status === 'active' || r.status === 'done'))
  check('entries', '記録', (r) =>
    sessions.has(r.sessionId) && exercises.has(r.exerciseId) && isNum(r.order) && isStr(r.note) &&
    Array.isArray(r.sets) && r.sets.every(isSet))
  return raw as unknown as Backup
}

/** 全データを置き換える。途中で失敗したら元のまま残る */
export async function restoreBackup(db: MuscleDB, { data }: Backup): Promise<void> {
  await db.transaction('rw', tables(db), async () => {
    await Promise.all(tables(db).map((t) => t.clear()))
    await db.places.bulkAdd(data.places)
    await db.exercises.bulkAdd(data.exercises)
    await db.templates.bulkAdd(data.templates)
    await db.sessions.bulkAdd(data.sessions)
    await db.entries.bulkAdd(data.entries)
  })
}

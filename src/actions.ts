import { db } from './db'
import { copySets, doneSets, findPrevious } from './lib/records'
import type { Entry, HistoryItem, Session, SetRecord } from './types'

const blankSet = (): SetRecord => ({ weight: null, reps: null, done: false })

/** 種目を追加し、同じ場所での前回のセットを入力欄に入れておく。すでにある種目は飛ばす */
export async function addExercises(session: Session, exerciseIds: number[], history: HistoryItem[]) {
  await db.transaction('rw', db.entries, async () => {
    const existing = await db.entries.where({ sessionId: session.id }).toArray()
    const have = new Set(existing.map((e) => e.exerciseId))
    let order = Math.max(-1, ...existing.map((e) => e.order)) + 1
    for (const exerciseId of exerciseIds) {
      if (have.has(exerciseId)) continue
      const sets = copySets(findPrevious(history, exerciseId, session, 'here'))
      await db.entries.add({
        sessionId: session.id, exerciseId, order: order++, note: '', sets: sets.length ? sets : [blankSet()],
      })
    }
  })
}

export const updateSets = (entryId: number, fn: (sets: SetRecord[]) => SetRecord[]) =>
  db.entries.where({ id: entryId }).modify((e: Entry) => {
    e.sets = fn(e.sets)
  })

export const updateSet = (entryId: number, index: number, fn: (s: SetRecord) => SetRecord) =>
  updateSets(entryId, (sets) => sets.map((s, i) => (i === index ? fn(s) : s)))

/** 直前のセットと同じ値で追加する（補助回数は引き継がない） */
export const addSet = (entryId: number) =>
  updateSets(entryId, (sets) => {
    const last = sets.at(-1)
    return [...sets, last ? { weight: last.weight, reps: last.reps, done: false } : blankSet()]
  })

export async function deleteSession(id: number) {
  await db.transaction('rw', db.sessions, db.entries, async () => {
    await db.entries.where({ sessionId: id }).delete()
    await db.sessions.delete(id)
  })
}

/**
 * 空のセットを取り除き、何も残らない種目とセッションを消す。
 * 値の入った未確定セットを消すのは、利用者が確認したとき（discardUnconfirmed）だけ。
 */
export async function cleanSession(id: number, discardUnconfirmed = false) {
  await db.transaction('rw', db.sessions, db.entries, async () => {
    const session = await db.sessions.get(id)
    if (!session) return
    let kept = 0
    for (const e of await db.entries.where({ sessionId: id }).toArray()) {
      const sets = discardUnconfirmed
        ? doneSets(e)
        : e.sets.filter((s) => s.done || s.weight !== null || s.reps !== null)
      if (sets.length === 0 && !e.note.trim()) await db.entries.delete(e.id)
      else {
        kept++
        if (sets.length !== e.sets.length) await db.entries.update(e.id, { sets })
      }
    }
    if (kept === 0 && !session.note.trim()) await db.sessions.delete(id)
  })
}

/** 過去日の編集中にアプリが閉じられたときの、空の記録の片付け */
export async function cleanFinishedSessions() {
  for (const s of await db.sessions.where({ status: 'done' }).toArray()) await cleanSession(s.id)
}

export async function finishSession(id: number) {
  await db.sessions.update(id, { status: 'done' })
  await cleanSession(id, true)
}

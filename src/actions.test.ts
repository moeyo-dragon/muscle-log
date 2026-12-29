import 'fake-indexeddb/auto'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { cleanFinishedSessions, cleanSession, finishSession } from './actions'
import { SetList } from './components/SetText'
import { db, saveFailure } from './db'
import type { SetRecord } from './types'

const add = async (sets: SetRecord[], status: 'active' | 'done' = 'done') => {
  const sessionId = await db.sessions.add({ date: '2026-01-01', placeId: 1, note: '', status })
  const entryId = await db.entries.add({ sessionId, exerciseId: 1, order: 0, note: '', sets })
  return { sessionId, sets: async () => (await db.entries.get(entryId))?.sets }
}
const done = { weight: 100, reps: 10, done: true }
const undone = { weight: 100, reps: 8, done: false }
const empty = { weight: null, reps: null, done: false }

it('起動時の片付けは、値の入った未確定セットを消さない', async () => {
  const a = await add([done, undone, empty])
  const b = await add([undone])
  const c = await add([empty])
  await cleanFinishedSessions()
  expect(await a.sets()).toEqual([done, undone])
  expect(await b.sets()).toEqual([undone])
  expect(await db.sessions.get(c.sessionId)).toBeUndefined()
})
it('確認して終了したときは、確定セットだけを残す', async () => {
  const a = await add([done, undone], 'active')
  await finishSession(a.sessionId)
  expect(await a.sets()).toEqual([done])
  const b = await add([undone])
  await cleanSession(b.sessionId, true)
  expect(await db.sessions.get(b.sessionId)).toBeUndefined()
})
it('自重種目には1RMを出さない', () => {
  const html = (type: 'normal' | 'bodyweight') => renderToStaticMarkup(createElement(SetList, { sets: [done], type }))
  expect(html('normal')).toContain('1RM')
  expect(html('bodyweight')).not.toContain('1RM')
})
it('書き込みに失敗したら通知し、成功時は通知しない', async () => {
  let failures = 0
  saveFailure.listener = () => failures++
  await db.places.add({ name: '成功', hidden: false })
  expect(failures).toBe(0)
  const id = await db.places.add({ name: '重複', hidden: false })
  await expect(db.places.add({ id, name: '重複', hidden: false })).rejects.toThrow()
  await new Promise((r) => setTimeout(r, 20))
  saveFailure.listener = undefined
  expect(failures).toBeGreaterThan(0)
})

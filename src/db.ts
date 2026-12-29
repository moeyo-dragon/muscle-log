import Dexie, { type EntityTable } from 'dexie'
import type { Entry, Exercise, ExerciseType, Part, Place, Session, Template } from './types'

export class MuscleDB extends Dexie {
  places!: EntityTable<Place, 'id'>
  exercises!: EntityTable<Exercise, 'id'>
  templates!: EntityTable<Template, 'id'>
  sessions!: EntityTable<Session, 'id'>
  entries!: EntityTable<Entry, 'id'>

  constructor(name = 'muscle-log') {
    super(name)
    this.version(1).stores({
      places: '++id',
      exercises: '++id',
      templates: '++id',
      sessions: '++id, date, status',
      entries: '++id, sessionId, exerciseId',
    })
    this.on('populate', () => {
      this.exercises.bulkAdd(
        INITIAL_EXERCISES.map(([name, part, type, step]) => ({ name, part, type, step, hidden: false })),
      )
    })
  }
}

const INITIAL_EXERCISES: [string, Part, ExerciseType, number][] = [
  ['ベンチプレス', '胸', 'normal', 2.5],
  ['インクラインベンチプレス', '胸', 'normal', 2.5],
  ['ダンベルプレス', '胸', 'dumbbell', 2],
  ['チェストプレス', '胸', 'normal', 2.5],
  ['ペックフライ', '胸', 'normal', 2.5],
  ['ディップス', '胸', 'bodyweight', 2.5],
  ['デッドリフト', '背中', 'normal', 2.5],
  ['ラットプルダウン', '背中', 'normal', 2.5],
  ['シーテッドロウ', '背中', 'normal', 2.5],
  ['ベントオーバーロウ', '背中', 'normal', 2.5],
  ['懸垂', '背中', 'bodyweight', 2.5],
  ['ショルダープレス', '肩', 'normal', 2.5],
  ['ダンベルショルダープレス', '肩', 'dumbbell', 2],
  ['サイドレイズ', '肩', 'dumbbell', 1],
  ['リアデルトフライ', '肩', 'normal', 2.5],
  ['バーベルカール', '腕', 'normal', 2.5],
  ['ダンベルカール', '腕', 'dumbbell', 1],
  ['ケーブルプレスダウン', '腕', 'normal', 2.5],
  ['スクワット', '脚', 'normal', 2.5],
  ['レッグプレス', '脚', 'normal', 5],
  ['レッグエクステンション', '脚', 'normal', 2.5],
  ['レッグカール', '脚', 'normal', 2.5],
  ['カーフレイズ', '脚', 'normal', 5],
  ['アブドミナルクランチ', '腹', 'normal', 2.5],
  ['ハンギングレッグレイズ', '腹', 'bodyweight', 2.5],
]

export const db = new MuscleDB()

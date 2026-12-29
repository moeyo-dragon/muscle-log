export const PARTS = ['胸', '背中', '肩', '腕', '脚', '腹', 'その他'] as const
export type Part = (typeof PARTS)[number]

export const EXERCISE_TYPES = ['normal', 'dumbbell', 'bodyweight'] as const
export type ExerciseType = (typeof EXERCISE_TYPES)[number]
export const TYPE_LABEL: Record<ExerciseType, string> = {
  normal: '通常（バーベル・マシン）',
  dumbbell: 'ダンベル（片手分の重量）',
  bodyweight: '自重（加重・軽減の重量）',
}

export interface Place { id: number; name: string; hidden: boolean }
export interface Exercise {
  id: number; name: string; part: Part; type: ExerciseType
  /** ±ボタンの増減幅(kg) */
  step: number
  hidden: boolean
}
export interface Template { id: number; name: string; exerciseIds: number[] }
export interface Session {
  id: number
  /** 端末の現地日付 YYYY-MM-DD */
  date: string
  placeId: number; note: string; status: 'active' | 'done'
}
export interface SetRecord {
  weight: number | null
  /** 自力でできた回数 */
  reps: number | null
  /** 補助を受けて行った回数（受けたときだけ） */
  assist?: number
  /** ✓で確定済みか。確定したセットだけを集計する */
  done: boolean
}
export interface Entry {
  id: number; sessionId: number; exerciseId: number; order: number; note: string; sets: SetRecord[]
}
/** 種目の記録と、それを行った日・場所の組 */
export interface HistoryItem { entry: Entry; session: Session }

import type { SetRecord } from '../types'

/** Epley式の推定1RM。回数は自力分だけを渡す。計算できないときは null */
export function estimate1RM(weight: number | null, reps: number | null): number | null {
  if (weight === null || reps === null || weight <= 0 || reps < 1) return null
  return reps === 1 ? weight : weight * (1 + reps / 30)
}

/** 1RMから、指定回数をちょうどできる目安重量を逆算する */
export function weightForReps(oneRM: number, reps: number): number {
  return reps === 1 ? oneRM : oneRM / (1 + reps / 30)
}

export const set1RM = (s: SetRecord) => estimate1RM(s.weight, s.reps)

/** 小数第1位まで（45.0 のような末尾の0は付けない） */
export const fmt1 = (n: number) => String(Math.round(n * 10) / 10)
/** 入力された重量の表示（1.25kg刻みを丸めない） */
export const fmtWeight = (n: number) => String(Math.round(n * 100) / 100)

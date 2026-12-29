import { useState } from 'react'

const round = (n: number) => Math.round(n * 100) / 100

/** 全角数字やカンマも受け付ける。数値でなければ null */
export function parseNumber(text: string): number | null {
  const t = text.normalize('NFKC').replace(',', '.').replace(/[ー−]/g, '-').trim()
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null
}

/** ±ボタン付きの数値入力。入力中の文字はここで持ち、数値として読めたときだけ親へ渡す */
export function NumberStepper({ label, value, step, integer, negative, onChange, onStep }: {
  label: string; value: number | null; step: number; integer?: boolean; negative?: boolean
  onChange: (v: number | null) => void
  /** ±ボタン。連打しても取りこぼさないよう、最新の値から計算する関数を渡す */
  onStep: (fn: (v: number | null) => number) => void
}) {
  const [text, setText] = useState<string | null>(null)
  const clamp = (n: number) => (negative ? n : Math.max(0, n))
  const read = (t: string) => {
    const n = parseNumber(t)
    return n === null ? null : clamp(integer ? Math.round(n) : round(n))
  }
  const bump = (d: number) => {
    setText(null)
    onStep((v) => clamp(round((v ?? 0) + d)))
  }
  return (
    <div className="stepper">
      <button type="button" aria-label={`${label}を減らす`} onClick={() => bump(-step)}>−</button>
      <input
        aria-label={label}
        type="text"
        inputMode={negative ? 'text' : integer ? 'numeric' : 'decimal'}
        value={text ?? value ?? ''}
        placeholder="–"
        onFocus={(e) => { setText(String(value ?? '')); const el = e.currentTarget; requestAnimationFrame(() => el.select()) }}
        onChange={(e) => {
          setText(e.target.value)
          const n = read(e.target.value)
          if (n !== null) onChange(n)
        }}
        // 読める値は入力時に保存済み。ここで再保存すると、行の削除や±の直後に古い値で上書きしてしまう
        onBlur={(e) => { if (read(e.target.value) === null) onChange(null); setText(null) }}
      />
      <button type="button" aria-label={`${label}を増やす`} onClick={() => bump(step)}>＋</button>
    </div>
  )
}

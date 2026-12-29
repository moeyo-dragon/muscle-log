import { useState } from 'react'

/** 入力のたびに保存するメモ欄。日本語変換が途切れないよう、入力中の文字は自分で持つ */
export function NoteField({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value)
  return (
    <label className="notefield">
      <span>{label}</span>
      <textarea rows={2} value={text} onChange={(e) => { setText(e.target.value); onSave(e.target.value) }} />
    </label>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'

/** 画面の上に重ねて開くパネル。下の画面の入力は失われない */
export function Sheet({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <header>
        <h2>{title}</h2>
        <button className="ghost" onClick={onClose}>閉じる</button>
      </header>
      <div className="sheet-body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </dialog>
  )
}

interface Ask { message: string; ok: string; danger?: boolean; resolve: (v: boolean) => void }
let show: ((a: Ask) => void) | undefined

export const confirmDialog = (message: string, ok: string, danger = false) =>
  new Promise<boolean>((resolve) => show?.({ message, ok, danger, resolve }))

export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    show = setAsk
    return () => { show = undefined }
  }, [])
  useEffect(() => {
    if (ask) ref.current?.showModal()
  }, [ask])
  if (!ask) return null
  const answer = (v: boolean) => { ask.resolve(v); setAsk(null) }
  return (
    <dialog ref={ref} className="confirm" onCancel={(e) => { e.preventDefault(); answer(false) }}>
      <p>{ask.message}</p>
      <div className="row">
        <button className="grow" onClick={() => answer(false)}>キャンセル</button>
        <button className={`grow ${ask.danger ? 'danger' : 'primary'}`} onClick={() => answer(true)}>{ask.ok}</button>
      </div>
    </dialog>
  )
}

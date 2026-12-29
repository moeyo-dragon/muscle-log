import { useRef, useState } from 'react'
import { ExerciseForm } from '../components/ExerciseForm'
import { PlaceForm } from '../components/PlaceForm'
import { RmCalculator } from '../components/RmCalculator'
import { confirmDialog, Sheet } from '../components/Sheet'
import { TemplateForm } from '../components/TemplateForm'
import { useData } from '../data'
import { db } from '../db'
import { exportBackup, parseBackup, restoreBackup } from '../lib/backup'
import { getLastBackup, markBackup } from '../lib/backupReminder'
import { fmtDate, toDateStr } from '../lib/date'
import { PARTS, type Exercise, type Place, type Template } from '../types'

type Panel = 'rm' | 'templates' | 'exercises' | 'places' | null

export function More() {
  const [panel, setPanel] = useState<Panel>(null)
  const close = () => setPanel(null)
  return (
    <>
      <header className="page"><h1 data-label="Menu">その他</h1></header>
      <section className="card">
        <button className="wide item" onClick={() => setPanel('rm')}><b>RM計算</b></button>
        <button className="wide item" onClick={() => setPanel('templates')}><b>テンプレート</b></button>
        <button className="wide item" onClick={() => setPanel('exercises')}><b>種目</b></button>
        <button className="wide item" onClick={() => setPanel('places')}><b>場所</b></button>
      </section>
      <BackupCard />
      {panel === 'rm' && <RmCalculator onClose={close} />}
      {panel === 'templates' && <Templates onClose={close} />}
      {panel === 'exercises' && <Exercises onClose={close} />}
      {panel === 'places' && <Places onClose={close} />}
    </>
  )
}

function Templates({ onClose }: { onClose: () => void }) {
  const { templates, exercise } = useData()
  const [edit, setEdit] = useState<Template | 'new' | null>(null)
  return (
    <Sheet title="テンプレート" onClose={onClose} footer={<button className="primary wide" onClick={() => setEdit('new')}>＋ 新しいテンプレート</button>}>
      {templates.length === 0 && <p className="muted">「胸の日」「脚の日」など、よく行う種目の組み合わせを登録できます</p>}
      {templates.map((t) => (
        <button key={t.id} className="wide item" onClick={() => setEdit(t)}>
          <b>{t.name}</b><small>{t.exerciseIds.map((id) => exercise(id)?.name).filter(Boolean).join('、')}</small>
        </button>
      ))}
      {edit && <TemplateForm template={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Sheet>
  )
}

function Exercises({ onClose }: { onClose: () => void }) {
  const { exercises } = useData()
  const [edit, setEdit] = useState<Exercise | 'new' | null>(null)
  return (
    <Sheet title="種目" onClose={onClose} footer={<button className="primary wide" onClick={() => setEdit('new')}>＋ 新しい種目</button>}>
      {PARTS.map((part) => {
        const items = exercises.filter((e) => e.part === part)
        return items.length > 0 && (
          <section key={part}><h3>{part}</h3>
            {items.map((e) => <button key={e.id} className="wide item" onClick={() => setEdit(e)}>{e.name}{e.hidden && <small>非表示</small>}</button>)}
          </section>
        )
      })}
      {edit && <ExerciseForm exercise={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Sheet>
  )
}

function Places({ onClose }: { onClose: () => void }) {
  const { places } = useData()
  const [edit, setEdit] = useState<Place | 'new' | null>(null)
  return (
    <Sheet title="場所" onClose={onClose} footer={<button className="primary wide" onClick={() => setEdit('new')}>＋ 場所を追加</button>}>
      {places.map((p) => <button key={p.id} className="wide item" onClick={() => setEdit(p)}>{p.name}{p.hidden && <small>非表示</small>}</button>)}
      {edit && <PlaceForm place={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Sheet>
  )
}

function BackupCard() {
  const { sessions } = useData()
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const last = getLastBackup()

  const save = async () => {
    setMessage(null)
    try {
      const backup = await exportBackup(db)
      const f = new File([JSON.stringify(backup)], `muscle-log-${toDateStr(new Date())}.json`, { type: 'application/json' })
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f] })
      } else {
        const url = URL.createObjectURL(f)
        const a = document.createElement('a')
        a.href = url
        a.download = f.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      }
      markBackup(backup.exportedAt)
      setMessage({ text: 'バックアップを書き出しました。保存先にファイルがあるか確認してください。' })
    } catch (e) {
      // 共有シートを閉じただけのときは、書き出し済みにしない
      if ((e as Error).name !== 'AbortError') setMessage({ text: `書き出せませんでした: ${(e as Error).message}`, error: true })
    }
  }
  const restore = async (f: File) => {
    setMessage(null)
    try {
      const backup = parseBackup(await f.text())
      const ok = await confirmDialog(
        `${fmtDate(toDateStr(new Date(backup.exportedAt)))} のバックアップ（トレーニング${backup.data.sessions.length}回分）に置き換えます。` +
        `今の記録（${sessions.length}回分）は消え、元に戻せません。`, '置き換える', true)
      if (!ok) return
      await restoreBackup(db, backup)
      markBackup(backup.exportedAt)
      setMessage({ text: '復元しました。' })
    } catch (e) {
      setMessage({ text: `${(e as Error).message} 今の記録は変更していません。`, error: true })
    }
  }
  return (
    <section className="card">
      <h2>バックアップ</h2>
      <p className="muted">記録はこのスマホの中だけにあります。書き出したファイルは、iCloud Driveなどスマホの外にも残る場所へ保存してください。</p>
      <p className="muted">前回の書き出し: {last ? fmtDate(toDateStr(new Date(last))) : 'まだありません'}</p>
      <button className="primary wide" onClick={save}>書き出す</button>
      <button className="wide" onClick={() => file.current?.click()}>ファイルから復元</button>
      <input ref={file} type="file" accept=".json,application/json" hidden aria-label="バックアップファイル"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void restore(f) }} />
      {message && <p className={message.error ? 'error' : 'ok'} role="status">{message.text}</p>}
    </section>
  )
}

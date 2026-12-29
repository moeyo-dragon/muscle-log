import { useEffect, useState } from 'react'
import { cleanFinishedSessions } from './actions'
import { SaveFailure } from './components/SaveFailure'
import { ConfirmHost } from './components/Sheet'
import { DataProvider } from './data'
import { Analytics } from './pages/Analytics'
import { Calendar } from './pages/Calendar'
import { More } from './pages/More'
import { Record } from './pages/Record'

const TABS = [
  { id: 'record', label: '記録', icon: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10' },
  { id: 'calendar', label: 'カレンダー', icon: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4' },
  { id: 'analytics', label: '分析', icon: 'M4 19h16M5 15l5-5 4 3 6-7' },
  { id: 'more', label: 'その他', icon: 'M4 7h16M4 12h16M4 17h16' },
] as const
export type Tab = (typeof TABS)[number]['id']

export function App() {
  const [tab, setTab] = useState<Tab>('record')
  useEffect(() => {
    // iOSなどで保存データが自動削除されにくくなるよう要求する
    void navigator.storage?.persist?.()
    void cleanFinishedSessions()
  }, [])
  useEffect(() => {
    // 新しいブラウザの scrollTo は Promise を返すので、後片付け関数として渡さない
    void window.scrollTo(0, 0)
  }, [tab])
  return (
    <>
      <SaveFailure />
      <DataProvider>
        <main>
          {tab === 'record' && <Record openMore={() => setTab('more')} />}
          {tab === 'calendar' && <Calendar openRecord={() => setTab('record')} />}
          {tab === 'analytics' && <Analytics />}
          {tab === 'more' && <More />}
        </main>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
              {t.label}
            </button>
          ))}
        </nav>
        <ConfirmHost />
      </DataProvider>
    </>
  )
}

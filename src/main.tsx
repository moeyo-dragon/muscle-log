import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

/** 想定外のエラーでも真っ白にせず、再読み込みできるようにする */
class ErrorScreen extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <main>
        <header className="page"><h1>エラーが発生しました</h1></header>
        <p>保存済みの記録は残っています。再読み込みしてください。</p>
        <p className="muted">{this.state.error.message}</p>
        <button className="primary wide" onClick={() => location.reload()}>再読み込み</button>
      </main>
    )
  }
}

createRoot(document.getElementById('root')!).render(<ErrorScreen><App /></ErrorScreen>)

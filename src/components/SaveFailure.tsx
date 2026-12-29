import { useEffect, useState } from 'react'
import { saveFailure } from '../db'

/** 記録の保存に失敗したことを知らせる */
export function SaveFailure() {
  const [failed, setFailed] = useState(false)
  const [detail, setDetail] = useState('')
  useEffect(() => {
    saveFailure.listener = (error) => {
      setFailed(true)
      setDetail(error ? `${error.name}: ${error.message}`.slice(0, 120) : '')
    }
    return () => { saveFailure.listener = undefined }
  }, [])
  if (!failed) return null
  return (
    <div className="savefail" role="alert">
      <b>直前の操作を保存できませんでした。</b>iPhoneの空き容量を確認し、アプリを開き直して、記録が残っているか確かめてください。
      {detail && <div>{detail}</div>}
      <button onClick={() => setFailed(false)}>閉じる</button>
    </div>
  )
}

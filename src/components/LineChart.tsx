import { useLayoutEffect, useRef, useState } from 'react'
import { fmtDate, fmtShort, parseDate } from '../lib/date'
import { fmt1 } from '../lib/rm'
import type { DailyPoint } from '../lib/stats'

const H = 220
const M = { top: 22, right: 48, bottom: 26, left: 40 }

function ticks(min: number, max: number): number[] {
  const raw = (max - min) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!)
  const out: number[] = []
  for (let v = Math.floor(min / step) * step; v < max + step; v += step) out.push(v)
  return out
}

/** 通常は四角、自己ベストの更新はひし形 */
function Mark({ x, y, best, dense, active }: { x: number; y: number; best: boolean; dense: boolean; active: boolean }) {
  const r = active ? 5.5 : dense ? 2.25 : best ? 4.5 : 3.5
  return (
    <rect className={`${best ? 'best' : 'pt'} ${dense ? 'dense' : ''}`} x={x - r} y={y - r} width={r * 2} height={r * 2}
      transform={best ? `rotate(45 ${x} ${y})` : undefined} />
  )
}

export function LineChart({ points, unit, describe }: {
  points: DailyPoint[]; unit: string; describe: (p: DailyPoint) => string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [active, setActive] = useState<number | null>(null)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])

  const values = points.map((p) => p.value)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const pad = hi === lo ? Math.max(2, hi * 0.05) : (hi - lo) * 0.1
  const yt = ticks(Math.max(0, lo - pad), hi + pad)
  const y0 = yt[0]
  const y1 = yt.at(-1)!
  const t = points.map((p) => parseDate(p.date).getTime())
  const t0 = t[0]
  const span = t.at(-1)! - t0
  const right = width - M.right
  const x = (i: number) => (span ? M.left + ((t[i] - t0) / span) * (right - M.left) : (M.left + right) / 2)
  const y = (v: number) => H - M.bottom - ((v - y0) / (y1 - y0)) * (H - M.top - M.bottom)
  const last = points.length - 1
  // 点の間隔が狭いときは、印で折れ線が隠れないよう小さくする
  const dense = (right - M.left) / points.length < 8
  const shown = active !== null && active <= last ? active : null
  const detail = points[shown ?? last]

  const pick = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left
    setActive(points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0))
  }
  return (
    <div ref={box} className="chart">
      <p className="chartdetail" aria-live="polite">
        {fmtDate(detail.date)} <b>{fmt1(detail.value)}{unit}</b> <small>{describe(detail)}{detail.isBest && ' ★更新'}</small>
      </p>
      <svg width={width} height={H} role="img" tabIndex={0}
        aria-label={`推移グラフ。${fmtDate(points[0].date)}の${fmt1(points[0].value)}${unit}から${fmtDate(points[last].date)}の${fmt1(points[last].value)}${unit}まで`}
        onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setActive(Math.max(0, (shown ?? last) - 1))
          if (e.key === 'ArrowRight') setActive(Math.min(last, (shown ?? last) + 1))
        }}>
        {yt.map((v) => (
          <g key={v}>
            <line className="grid" x1={M.left} x2={right} y1={y(v)} y2={y(v)} />
            <text className="tick" x={M.left - 6} y={y(v) + 4} textAnchor="end">{fmt1(v)}</text>
          </g>
        ))}
        <text className="tick" x={M.left} y={12} textAnchor="end">{unit}</text>
        <text className="tick" x={x(0)} y={H - 8} textAnchor="middle">{fmtShort(points[0].date)}</text>
        {span > 0 && <text className="tick" x={x(last)} y={H - 8} textAnchor="middle">{fmtShort(points[last].date)}</text>}
        {shown !== null && <line className="cross" x1={x(shown)} x2={x(shown)} y1={M.top} y2={H - M.bottom} />}
        <polyline className="line" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
        {points.map((p, i) => (p.isBest || i === last || i === shown || points.length <= 12) && (
          <Mark key={p.date} x={x(i)} y={y(p.value)} best={p.isBest} dense={dense} active={i === shown} />
        ))}
        <text className="endlabel" x={x(last) + 9} y={y(points[last].value) + 4}>{fmt1(points[last].value)}</text>
      </svg>
    </div>
  )
}

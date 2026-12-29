// アイコンPNG（バーベル）を生成する。実行: node scripts/make-icons.mjs
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [13, 16, 19]
const WHITE = [245, 245, 245]
const GOLD = [217, 196, 154]
// バーベルの片側を横から見た図。[x, y, 幅, 高さ, 色]（0〜1の比率）。棒は右端で断ち切る
const SHAPES = [
  [0.14, 0.47, 0.86, 0.06, WHITE],
  [0.25, 0.36, 0.09, 0.28, GOLD],
  [0.385, 0.265, 0.11, 0.47, WHITE],
  [0.54, 0.17, 0.14, 0.66, WHITE],
]
const inside = (px, py, [x, y, w, h]) => px >= x && px < x + w && py >= y && py < y + h
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function png(size) {
  const AA = 4
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0]
      for (let i = 0; i < AA * AA; i++) {
        const px = (x + ((i % AA) + 0.5) / AA) / size
        const py = (y + (Math.floor(i / AA) + 0.5) / AA) / size
        const color = SHAPES.findLast((s) => inside(px, py, s))?.[4] ?? BG
        for (let c = 0; c < 3; c++) sum[c] += color[c]
      }
      for (let c = 0; c < 3; c++) raw[y * (size * 3 + 1) + 1 + x * 3 + c] = Math.round(sum[c] / (AA * AA))
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]])
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(size))

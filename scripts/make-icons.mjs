// アイコンPNG（ダンベル）を生成する。実行: node scripts/make-icons.mjs
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [42, 120, 214]
const FG = [255, 255, 255]
// [x, y, 幅, 高さ, 角丸]（0〜1の比率）
const SHAPES = [
  [0.3, 0.46, 0.4, 0.08, 0],
  [0.27, 0.3, 0.09, 0.4, 0.025],
  [0.64, 0.3, 0.09, 0.4, 0.025],
  [0.18, 0.37, 0.07, 0.26, 0.025],
  [0.75, 0.37, 0.07, 0.26, 0.025],
]
const inside = (px, py, [x, y, w, h, r]) => {
  const dx = Math.max(x + r - px, px - (x + w - r), 0)
  const dy = Math.max(y + r - py, py - (y + h - r), 0)
  return r ? dx * dx + dy * dy <= r * r : dx === 0 && dy === 0
}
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
      let hit = 0
      for (let i = 0; i < AA * AA; i++) {
        const px = (x + ((i % AA) + 0.5) / AA) / size
        const py = (y + (Math.floor(i / AA) + 0.5) / AA) / size
        if (SHAPES.some((s) => inside(px, py, s))) hit++
      }
      const a = hit / (AA * AA)
      for (let c = 0; c < 3; c++) raw[y * (size * 3 + 1) + 1 + x * 3 + c] = Math.round(BG[c] * (1 - a) + FG[c] * a)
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

/** 牌库数据体检：数量、ID、字段长度、重复文本、可疑表达 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'src', 'data')
const files = readdirSync(dir).filter(
  (f) => f.endsWith('.ts') && !f.startsWith('reversed') && !['deck.ts', 'spreads.ts', 'index.ts'].includes(f),
)

const all = []
let problems = 0
const fieldRange = {
  upright: [55, 130],
  reversed: [55, 130],
  love: [40, 110],
  path: [40, 110],
  self: [40, 110],
  prompt: [10, 45],
  advice: [15, 60],
}

const counts = {}
const seen = new Map()

for (const file of files) {
  const text = readFileSync(join(dir, file), 'utf8')
  const blocks = text.split(/\n  \{\n/).slice(1)
  counts[file] = blocks.length
  for (const block of blocks) {
    const obj = {}
    const re = /(\w+):\s*(?:'((?:[^'\\]|\\.)*)'|(\d+)|\[([^\]]*)\])/g
    let m
    while ((m = re.exec(block))) {
      const [, key, str, num, arr] = m
      if (str !== undefined) obj[key] = str
      else if (num !== undefined) obj[key] = Number(num)
      else if (arr !== undefined) obj[key] = arr.split(/,\s*/).map((s) => s.replace(/^'|'$/g, ''))
    }
    all.push({ file, ...obj })

    for (const [field, [min, max]] of Object.entries(fieldRange)) {
      const value = obj[field]
      if (typeof value !== 'string') {
        console.log(`✗ ${obj.id} 缺少字段 ${field}`)
        problems += 1
        continue
      }
      const len = (value.match(/[\u4e00-\u9fa5]/g) || []).length
      if (len < min || len > max) {
        console.log(`△ ${obj.id}.${field} 汉字数 ${len}（期望 ${min}-${max}）`)
        problems += 1
      }
      const key = `${field}:${value}`
      if (seen.has(key)) {
        console.log(`✗ 重复文本 ${obj.id} 与 ${seen.get(key)}：${field}`)
        problems += 1
      }
      seen.set(key, obj.id)
      if (/  +|,,|。。|、。|，。|的的|了了|在在|是是/.test(value)) {
        console.log(`△ ${obj.id}.${field} 可疑标点/重复：${value.slice(0, 40)}`)
        problems += 1
      }
      if (/注定|一定会|命中注定/.test(value)) {
        console.log(`✗ ${obj.id}.${field} 出现宿命论表达`)
        problems += 1
      }
    }
    if (!Array.isArray(obj.keywords) || obj.keywords.length < 2) {
      console.log(`△ ${obj.id} keywords 异常`)
      problems += 1
    }
  }
}

const ids = new Set(all.map((c) => c.id))
console.log(`\n文件：${files.map((f) => `${f}=${counts[f]}`).join(', ')}`)
console.log(`总牌数：${all.length}，唯一 ID：${ids.size}`)
const expect = [
  ...Array.from({ length: 22 }, (_, i) => `major-${String(i).padStart(2, '0')}`),
  ...['wands', 'cups', 'swords', 'pentacles'].flatMap((s) =>
    Array.from({ length: 14 }, (_, i) => `${s}-${String(i + 1).padStart(2, '0')}`),
  ),
]
const missing = expect.filter((id) => !ids.has(id))
console.log(`缺失：${missing.length ? missing.join(', ') : '无'}`)
console.log(`问题数：${problems}`)
process.exitCode = problems > 0 ? 1 : 0

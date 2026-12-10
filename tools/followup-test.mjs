/**
 * 72 小时跟进 + 可访问性冒烟测试
 * 运行前：npm start
 * 用法：node tools/followup-test.mjs
 */
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/'
const OUT = resolve('.shots')
mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-crash-reporter', '--disable-breakpad'],
  defaultViewport: { width: 1440, height: 1000, deviceScaleFactor: 1 },
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

async function clickText(text) {
  return page.evaluate((t) => {
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
    const el = [...document.querySelectorAll('button, a')].find((e) => norm(e.textContent).includes(t))
    if (!el) return false
    el.click()
    return true
  }, text)
}

try {
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await sleep(900)

  // 1. 焦点陷阱：打开设置后焦点应进入 dialog，Esc 关闭
  await page.click('button[aria-label="AI 设置"]')
  await sleep(400)
  const focusInDialog = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))
  console.log('焦点进入设置弹窗:', focusInDialog)
  await page.keyboard.press('Escape')
  await sleep(300)
  const dialogClosed = await page.evaluate(() => !document.querySelector('[role="dialog"]'))
  console.log('Esc 关闭设置弹窗:', dialogClosed)

  // 2. 重复 SVG id 检查
  const dupIds = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id).filter(Boolean)
    return ids.length - new Set(ids).size
  })
  console.log('重复 DOM id 数量:', dupIds)

  // 3. 完成一次抽牌
  await clickText('开始一次抽牌')
  await sleep(700)
  await page.type('#question', '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？')
  await clickText('下一步 · 选牌阵')
  await sleep(600)
  await clickText('洗牌 · 抽')
  await sleep(2500)
  for (const i of [3, 9, 15]) {
    await page.evaluate((idx) => {
      const btns = [...document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]')]
      btns[idx]?.click()
    }, i)
    await sleep(160)
  }
  await sleep(2000)
  await clickText('阅读这次解读')
  await sleep(1200)

  // 4. 保存 72 小时行动
  const action = '周二 20:00 前给他发一条明确的消息'
  const input = await page.$('input[aria-label="接下来 72 小时要做的事"]')
  if (!input) throw new Error('找不到 72 小时行动输入框')
  await input.type(action)
  await clickText('存下这件事')
  await sleep(800)
  const stored = await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('lumen.history.v1') || '[]')
    return list[0] ? { action: list[0].action, dueAt: list[0].actionDueAt } : null
  })
  console.log('已保存行动:', stored)
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('把出口收窄成一件小事'))
    el?.scrollIntoView({ block: 'center' })
  })
  await sleep(500)
  await page.screenshot({ path: resolve(OUT, 'followup-01-action.png') })

  // 5. 强制到期，回到首页应出现回访提醒
  await page.evaluate(() => {
    const key = 'lumen.history.v1'
    const list = JSON.parse(localStorage.getItem(key) || '[]')
    if (list[0]) list[0].actionDueAt = Date.now() - 1000
    localStorage.setItem(key, JSON.stringify(list))
  })
  await page.reload({ waitUntil: 'networkidle0' })
  await sleep(900)
  const banner = await page.evaluate(() => document.body.innerText.includes('72 小时到了'))
  console.log('首页出现 72 小时提醒:', banner)
  await page.screenshot({ path: resolve(OUT, 'followup-02-home-banner.png') })

  // 6. 回看并标记完成
  await clickText('回看一眼')
  await sleep(800)
  const archiveHasAction = await page.evaluate(() => document.body.innerText.includes('周二 20:00 前给他发一条明确的消息'))
  console.log('记录页显示行动:', archiveHasAction)
  await clickText('做到了')
  await sleep(600)
  const reviewed = await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('lumen.history.v1') || '[]')
    return list[0] ? { done: list[0].actionDone, reviewedAt: Boolean(list[0].actionReviewedAt) } : null
  })
  console.log('回看结果:', reviewed)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await page.screenshot({ path: resolve(OUT, 'followup-03-archive.png') })

  const ok =
    focusInDialog &&
    dialogClosed &&
    dupIds === 0 &&
    stored?.action === action &&
    banner &&
    archiveHasAction &&
    reviewed?.done === true &&
    reviewed?.reviewedAt === true
  console.log(ok ? '\n✓ 72 小时跟进与可访问性冒烟通过' : '\n✗ 存在未通过项')
  if (!ok) process.exitCode = 1
} catch (err) {
  console.error('测试失败:', err)
  process.exitCode = 1
} finally {
  console.log('控制台错误:', errors.length ? errors : '无')
  await browser.close()
}

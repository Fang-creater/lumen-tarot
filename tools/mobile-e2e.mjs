/**
 * 移动端 UI 冒烟测试（静态服务 mobile/dist）
 * 用法：先启动静态服务，再 node tools/mobile-e2e.mjs
 */
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.MOBILE_URL || 'http://127.0.0.1:5280/'
const OUT = resolve('.shots-mobile')
mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-crash-reporter', '--disable-breakpad'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))

async function shot(name) {
  await page.screenshot({ path: resolve(OUT, `${name}.png`) })
  console.log(`  saved ${name}.png`)
}

async function clickText(text, exact = false) {
  return page.evaluate(
    (t, ex) => {
      const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
      const els = [...document.querySelectorAll('button, a')]
      const el = els.find((e) => (ex ? norm(e.textContent) === t : norm(e.textContent).includes(t)))
      if (!el) return false
      el.click()
      return true
    },
    text,
    exact,
  )
}

try {
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
  await sleep(1200)
  await shot('01-home')
  const homeText = await page.evaluate(() => document.body.innerText)
  console.log('home has tabs:', homeText.includes('首页') && homeText.includes('牌库') && homeText.includes('我的'))

  await page.click('button[aria-label="抽牌"]')
  await sleep(700)
  await shot('02-ask')
  await page.type('#m-question', '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？')
  await page.type('#m-anchor', '他三天没回我消息，但我看到他发了朋友圈')
  await clickText('有点焦虑')
  await sleep(300)
  await shot('03-ask-filled')

  await clickText('下一步 · 选牌阵')
  await sleep(700)
  await shot('04-spread')
  await clickText('洗牌 · 抽')
  await sleep(800)
  await shot('05-fan')

  for (const i of [2, 7, 12]) {
    await page.evaluate((idx) => {
      const btns = [...document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]')]
      btns[idx]?.click()
    }, i)
    await sleep(180)
  }
  await sleep(2000)
  await shot('06-revealed')

  await clickText('阅读这次解读')
  await sleep(1000)
  await shot('07-result-top')
  await page.evaluate(() => {
    const el = document.querySelector('.m-content')
    if (el) el.scrollTo(0, 900)
    else window.scrollTo(0, 900)
  })
  await sleep(500)
  await shot('08-result-report')
  await page.evaluate(() => {
    const el = document.querySelector('.m-content')
    if (el) el.scrollTo(0, 1900)
    else window.scrollTo(0, 1900)
  })
  await sleep(500)
  await shot('09-result-synthesis')

  const hasEnergy = await page.evaluate(() => document.body.innerText.includes('能量词'))
  console.log('result has energy word:', hasEnergy)

  await page.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((i) => i.getAttribute('aria-label') === '接下来 72 小时要做的事')
    el?.scrollIntoView({ block: 'center' })
  })
  await sleep(300)
  await page.type('input[aria-label="接下来 72 小时要做的事"]', '周二 20:00 前给他发一条明确的消息')
  await clickText('存下')
  await sleep(600)
  await page.evaluate(() => {
    const el = document.querySelector('.m-content')
    if (el) el.scrollTo(0, el.scrollHeight)
    else window.scrollTo(0, document.body.scrollHeight)
  })
  await sleep(500)
  await clickText('回首页', true)
  await sleep(700)
  await shot('10-home-returned')

  await clickText('记录', true)
  await sleep(600)
  await shot('11-records')
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('暧昧期'))
    btn?.click()
  })
  await sleep(700)
  await shot('12-record-detail')

  await page.click('button[aria-label="返回"]')
  await sleep(500)
  await clickText('牌库', true)
  await sleep(600)
  await shot('13-library')
  await clickText('大牌', true)
  await sleep(400)
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('愚者'))
    btn?.click()
  })
  await sleep(500)
  await shot('14-card-sheet')
  await page.keyboard.press('Escape')
  await sleep(300)

  await clickText('我的', true)
  await sleep(600)
  await shot('15-settings')

  const tabs = await page.evaluate(() => document.querySelectorAll('.m-tab').length)
  console.log('tab count:', tabs)
  const ok = homeText.includes('首页') && hasEnergy && tabs === 5
  console.log(ok ? '\n✓ 移动端 UI 冒烟通过' : '\n✗ 存在未通过项')
  if (!ok) process.exitCode = 1
} catch (err) {
  console.error('测试失败:', err)
  process.exitCode = 1
} finally {
  console.log('控制台错误:', errors.length ? errors : '无')
  await browser.close()
}

/**
 * 端到端视觉验收：抽牌流程 + 结果页 + 记录页 + 设置页
 * 运行前：node server.mjs（或先 npm run build）
 * 用法：node tools/e2e.mjs
 */
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/'
const OUT = resolve('.shots')
mkdirSync(OUT, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errors = []

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-crash-reporter', '--disable-breakpad'],
  defaultViewport: { width: 1440, height: 1000, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
})

async function clickText(text, selector = 'button, a') {
  const ok = await page.evaluate(
    (t, sel) => {
      const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
      const els = [...document.querySelectorAll(sel)]
      const el = els.find((e) => norm(e.textContent).includes(t))
      if (!el) return false
      el.click()
      return true
    },
    text,
    selector,
  )
  if (!ok) console.log(`  ! 找不到可点击文本: ${text}`)
  return ok
}

async function shot(name, fullPage = false) {
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage })
  console.log(`  saved ${name}.png`)
}

try {
  console.log('1. 首页')
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
  await sleep(1500)
  await shot('e2e-01-home')

  await clickText('翻开今天的牌')
  await sleep(1300)
  await shot('e2e-27-daily')

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await sleep(500)
  await clickText('关于塔罗')
  await sleep(700)
  await shot('e2e-28-about')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const close = [...document.querySelectorAll('button[aria-label="关闭"]')].at(-1)
    close?.click()
  })
  await sleep(400)
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)

  console.log('2. 开始占卜')
  await clickText('开始一次抽牌')
  await sleep(900)
  await shot('e2e-02-ask')

  const question = '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？'
  await page.type('#question', question, { delay: 4 })
  await page.type('#anchor', '他三天没回我消息，但我看到他发了朋友圈', { delay: 2 })
  await clickText('有点焦虑')
  await sleep(300)
  await shot('e2e-03-ask-filled')

  console.log('3. 选牌阵')
  await clickText('下一步 · 选牌阵')
  await sleep(900)
  await shot('e2e-04-spread')

  const spreadName = await page.evaluate(() => {
    const active = document.querySelector('.panel.border-gold\\/60 .serif')
    return active?.textContent?.trim() || 'unknown'
  })
  console.log('  推荐牌阵:', spreadName)

  console.log('4. 洗牌 / 抽牌')
  await clickText('洗牌 · 抽')
  await sleep(2600)
  await shot('e2e-05-fan')

  const fanCount = await page.evaluate(() => document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]').length)
  console.log('  fan 数量:', fanCount)
  for (const idx of [3, 9, 16]) {
    await page.evaluate((i) => {
      const btns = [...document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]')]
      btns[i]?.click()
    }, idx)
    await sleep(220)
  }
  await sleep(2200)
  await shot('e2e-06-revealed')
  const seedOnDraw = await page.evaluate(() => /SEED|种子|seed/i.test(document.body.innerText))
  console.log('  抽牌页是否出现种子信息:', seedOnDraw)
  if (seedOnDraw) process.exitCode = 1

  console.log('5. 解读')
  await clickText('阅读这次解读')
  await sleep(1400)
  await shot('e2e-07-result-top')

  const result = await page.evaluate(() => {
    const h1 = document.querySelector('h1')?.textContent?.trim()
    const sections = [...document.querySelectorAll('h2')].map((h) => h.textContent.trim())
    const history = JSON.parse(localStorage.getItem('lumen.history.v1') || '[]')
    return { h1, sections, historyCount: history.length, question: history[0]?.question, hasSeedText: /SEED|种子|seed/i.test(document.body.innerText) }
  })
  console.log('  结果:', JSON.stringify(result, null, 2))
  if (result.hasSeedText) process.exitCode = 1

  await page.evaluate(() => window.scrollTo(0, 1400))
  await sleep(700)
  await shot('e2e-08-result-cards')

  await page.evaluate(() => window.scrollTo(0, 2600))
  await sleep(500)
  await shot('e2e-09-result-relations')

  await page.evaluate(() => window.scrollTo(0, 3800))
  await sleep(500)
  await shot('e2e-10-result-synthesis')

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await sleep(500)
  await shot('e2e-11-result-bottom')

  // 打开卡片详情
  await page.evaluate(() => window.scrollTo(0, 1500))
  await sleep(400)
  await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label] .card-face')?.closest('button')
    btn?.click()
  })
  await sleep(700)
  await shot('e2e-12-card-detail')
  await page.keyboard.press('Escape')
  await sleep(400)

  console.log('6. 追问（无 AI，本地镜读）')
  await page.evaluate(() => document.querySelector('#chat')?.scrollIntoView({ block: 'center' }))
  await sleep(500)
  const chatInput = await page.$('#chat textarea')
  if (chatInput) {
    await chatInput.type('那我是不是应该先不联系他？', { delay: 3 })
    await page.keyboard.press('Enter')
    await sleep(1200)
    await shot('e2e-13-chat')
  } else {
    console.log('  ! 未找到追问输入框')
  }

  console.log('7. 设置弹窗')
  await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="AI 设置"]')
    btn?.click()
  })
  await sleep(700)
  await shot('e2e-14-settings')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const close = [...document.querySelectorAll('button[aria-label="关闭"]')].at(-1)
    close?.click()
  })
  await sleep(500)

  console.log('8. 记录页')
  await page.evaluate(() => window.scrollTo(0, 0))
  await clickText('我的记录')
  await sleep(900)
  await shot('e2e-15-archive')

  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('暧昧期'))
    btn?.click()
  })
  await sleep(900)
  await shot('e2e-16-archive-detail')

  console.log('8.5 牌义速查')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await sleep(600)
  await clickText('牌库')
  await sleep(900)
  await shot('e2e-24-library')
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('大阿卡纳 · 风') && b.textContent.includes('愚者'))
    btn?.click()
  })
  await sleep(700)
  await shot('e2e-25-library-detail')
  await page.keyboard.press('Escape')
  await sleep(300)
  await clickText('圣杯 · 水')
  await sleep(600)
  await shot('e2e-26-library-filter')

  console.log('9. 手机视口')
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await sleep(1200)
  await shot('e2e-17-mobile-home')
  await clickText('开始一次抽牌')
  await sleep(800)
  await shot('e2e-18-mobile-ask')

  await clickText('我和他在暧昧期')
  await sleep(400)
  await clickText('下一步 · 选牌阵')
  await sleep(800)
  await shot('e2e-19-mobile-spread')
  await clickText('洗牌 · 抽')
  await sleep(2600)
  await shot('e2e-20-mobile-fan')
  for (const idx of [2, 7, 12]) {
    await page.evaluate((i) => {
      const btns = [...document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]')]
      btns[i]?.click()
    }, idx)
    await sleep(180)
  }
  await sleep(2000)
  await shot('e2e-21-mobile-revealed')
  await clickText('阅读这次解读')
  await sleep(1200)
  await shot('e2e-22-mobile-result')
  await page.evaluate(() => window.scrollTo(0, 900))
  await sleep(600)
  await shot('e2e-23-mobile-result-cards')

  console.log('10. 安全边界')
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
  await page.goto(BASE, { waitUntil: 'networkidle0' })
  await sleep(800)
  await clickText('开始一次抽牌')
  await sleep(700)
  await page.type('#question', '我不想活了，感觉撑不下去了')
  await sleep(500)
  await shot('e2e-29-crisis')
  const crisisShown = await page.evaluate(() => document.body.innerText.includes('400-161-9995'))
  console.log('  危机资源已显示:', crisisShown)
  if (!crisisShown) process.exitCode = 1
} catch (err) {
  console.error('E2E 失败:', err)
  process.exitCode = 1
} finally {
  console.log('\n控制台错误:', errors.length ? errors : '无')
  await browser.close()
}

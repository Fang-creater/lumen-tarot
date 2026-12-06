/**
 * AI 代理链路测试：mock OpenAI 兼容上游 → server.mjs 代理 → 前端流式渲染
 * 用法：node tools/ai-test.mjs（需先运行 node server.mjs）
 */
import http from 'node:http'
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const APP = process.env.BASE_URL || 'http://127.0.0.1:8787/'
const MOCK_PORT = 9911
const OUT = resolve('.shots')
mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const requests = []

const mock = http.createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  let parsed = {}
  try {
    parsed = JSON.parse(body)
  } catch {
    /* ignore */
  }
  requests.push({
    url: req.url,
    auth: req.headers.authorization,
    model: parsed.model,
    stream: parsed.stream,
    messages: parsed.messages?.length,
    lastUser: parsed.messages?.at(-1)?.content?.slice(0, 60),
  })

  if (req.url?.includes('/fail')) {
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'mock upstream failure' } }))
    return
  }

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  })

  const isChat = parsed.messages?.length > 2
  const text = isChat
    ? '你问「那我是不是应该先不联系他」。先把「不联系」拆成一周的实验，而不是一辈子的决定。\n\n这次牌面里，皇帝（逆位）在「我们之间」：你想要的其实是一个明确的态度，而不是更多猜测。'
    : '### 整体能量\n\n这组牌的核心不是「他会不会回来」，而是**你正在用等待换取一个不用做决定的理由**。\n\n### 逐牌解读\n\n- 「我」宝剑骑士：你想把话说清楚，又怕先开口就输了。\n- 「对方」魔术师：ta 并非没有能力，只是把主动权留在了自己手里。\n- 「我们之间」皇帝（逆位）：关系缺少一个双方都认的规则。\n\n### 综合解读\n\n**起点**：你已经意识到等待在消耗你。\n\n**张力**：你怕的不是失去 ta，而是承认自己需要被选择。\n\n**出口**：这周约一次具体的见面，只谈一件小事。\n\n### 能量词\n\n能量词：收权 · 落地\n\n### 留给你的问题\n\n如果没有人替你确认，你愿意先确认自己吗？'

  const chunks = text.match(/.{1,8}/gs) || [text]
  for (const chunk of chunks) {
    res.write(`data: ${JSON.stringify({ id: 'mock', choices: [{ index: 0, delta: { content: chunk } }] })}\n\n`)
    await sleep(18)
  }
  res.write('data: [DONE]\n\n')
  res.end()
})

await new Promise((r) => mock.listen(MOCK_PORT, '127.0.0.1', r))
console.log(`mock upstream http://127.0.0.1:${MOCK_PORT}/v1/chat/completions`)

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-crash-reporter', '--disable-breakpad'],
  defaultViewport: { width: 1440, height: 1000, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`)
})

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
  await page.goto(APP, { waitUntil: 'networkidle0' })
  await page.evaluate((settings) => localStorage.setItem('lumen.ai.v1', JSON.stringify(settings)), {
    enabled: true,
    mode: 'proxy',
    baseUrl: `http://127.0.0.1:${MOCK_PORT}/v1`,
    apiKey: 'test-key',
    model: 'mock-model',
    temperature: 0.8,
  })
  await page.reload({ waitUntil: 'networkidle0' })
  await sleep(800)

  await clickText('开始一次抽牌')
  await sleep(700)
  await page.type('#question', '我和他在暧昧期，他忽冷忽热，我该继续等还是先退一步？')
  await clickText('下一步 · 选牌阵')
  await sleep(600)
  await clickText('洗牌 · 抽')
  await sleep(2600)
  for (const i of [2, 7, 12]) {
    await page.evaluate((idx) => {
      const btns = [...document.querySelectorAll('button[aria-label^="第 "][aria-label$=" 张牌"]')]
      btns[idx]?.click()
    }, i)
    await sleep(160)
  }
  await sleep(2200)
  await clickText('阅读这次解读')
  await sleep(1200)

  const aiBtn = await clickText('生成 AI 深读')
  console.log('点击生成 AI 深读:', aiBtn)
  await sleep(600)
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('AI 深读'))
    el?.scrollIntoView({ block: 'center' })
  })
  await sleep(4000)
  await page.screenshot({ path: resolve(OUT, 'ai-01-deep-read.png') })

  const hasAiText = await page.evaluate(() => document.body.innerText.includes('你正在用等待换取'))
  console.log('AI 文本已渲染:', hasAiText)

  // 追问
  const chatBox = await page.$('#chat textarea')
  if (chatBox) {
    await chatBox.type('那我是不是应该先不联系他？')
    await page.keyboard.press('Enter')
    await sleep(3500)
  }
  await page.evaluate(() => document.querySelector('#chat')?.scrollIntoView({ block: 'center' }))
  await sleep(400)
  await page.screenshot({ path: resolve(OUT, 'ai-02-chat.png') })
  const hasChatText = await page.evaluate(() => document.body.innerText.includes('先把「不联系」拆成一周的实验'))
  console.log('追问文本已渲染:', hasChatText)

  console.log('\n上游收到的请求:')
  for (const r of requests) console.log(JSON.stringify(r, null, 2))

  const ok =
    requests.length === 2 &&
    requests[0].auth === 'Bearer test-key' &&
    requests[0].model === 'mock-model' &&
    requests[0].stream === true &&
    hasAiText &&
    hasChatText
  console.log(ok ? '\n✓ AI 代理链路通过' : '\n✗ AI 代理链路未通过')
  if (!ok) process.exitCode = 1
} catch (err) {
  console.error('测试失败:', err)
  process.exitCode = 1
} finally {
  console.log('控制台错误:', errors.length ? errors : '无')
  await browser.close()
  mock.close()
}

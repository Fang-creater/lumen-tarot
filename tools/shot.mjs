#!/usr/bin/env node
/**
 * 视觉验收工具：用本机 Edge 的 CDP 截图（不依赖 puppeteer）。
 *
 * node tools/shot.mjs --url http://127.0.0.1:8787 --out shots/home.png --width 1440 --height 900 --full
 * 可选: --wait 1200 --click "button" --eval "localStorage.setItem(...)" --mobile
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const args = process.argv.slice(2)
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`)
  if (i === -1) return fallback
  const v = args[i + 1]
  if (!v || v.startsWith('--')) return true
  return v
}

const url = arg('url', 'http://127.0.0.1:8787/')
const out = resolve(arg('out', 'shot.png'))
const width = Number(arg('width', 1440))
const height = Number(arg('height', 900))
const full = Boolean(arg('full', false))
const waitMs = Number(arg('wait', 1800))
const click = arg('click', null)
const evalJs = arg('eval', null)
const mobile = Boolean(arg('mobile', false))
const scrollY = Number(arg('scroll', 0))

const EDGE = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = Number(process.env.CDP_PORT || 9444)
const profile = resolve(tmpdir(), `lumen-shot-${Date.now()}`)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const proc = spawn(
  EDGE,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--disable-crash-reporter',
    '--disable-breakpad',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--mute-audio',
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${PORT}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
)

proc.on('exit', (code) => {
  if (code && code !== 0) console.error(`edge exited with ${code}`)
})

async function waitForCDP() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (res.ok) return await res.json()
    } catch {
      /* retry */
    }
    await sleep(150)
  }
  throw new Error('CDP 未就绪')
}

function connect(wsUrl) {
  return new Promise((resolvePromise, reject) => {
    const ws = new WebSocket(wsUrl)
    const pending = new Map()
    const events = new Map()
    let id = 0
    ws.onopen = () =>
      resolvePromise({
        ws,
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const msgId = ++id
            pending.set(msgId, { res, rej })
            ws.send(JSON.stringify({ id: msgId, method, params }))
          })
        },
        on(method, handler) {
          const arr = events.get(method) ?? []
          arr.push(handler)
          events.set(method, arr)
        },
        close() {
          ws.close()
        },
      })
    ws.onerror = (e) => reject(new Error(`WebSocket 错误: ${e.message || e.type}`))
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) rej(new Error(msg.error.message))
        else res(msg.result)
        return
      }
      if (msg.method && events.has(msg.method)) {
        for (const h of events.get(msg.method)) h(msg.params)
      }
    }
  })
}

async function main() {
  await waitForCDP()
  const targetRes = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })
  let target
  if (targetRes.ok) {
    target = await targetRes.json()
  } else {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
    target = list.find((t) => t.type === 'page')
  }
  if (!target?.webSocketDebuggerUrl) throw new Error('没有可用的页面 target')

  const client = await connect(target.webSocketDebuggerUrl)
  await client.send('Page.enable')
  await client.send('Runtime.enable')
  await client.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  })
  if (mobile) {
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  }

  const loaded = new Promise((r) => client.on('Page.loadEventFired', r))
  await client.send('Page.navigate', { url })
  await Promise.race([loaded, sleep(15000)])
  await sleep(waitMs)

  if (evalJs) {
    const result = await client.send('Runtime.evaluate', { expression: evalJs, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) console.error('eval 失败:', result.exceptionDetails.text)
    await sleep(600)
  }

  if (click) {
    const result = await client.send('Runtime.evaluate', {
      expression: `(() => { const el = document.querySelector(${JSON.stringify(click)}); if (!el) return 'not-found'; el.click(); return 'clicked'; })()`,
      returnByValue: true,
    })
    console.log('click:', result.result?.value)
    await sleep(1200)
  }

  if (scrollY) {
    await client.send('Runtime.evaluate', { expression: `window.scrollTo(0, ${scrollY})` })
    await sleep(500)
  }

  let clip
  if (full) {
    const metrics = await client.send('Page.getLayoutMetrics')
    const contentHeight = Math.ceil(metrics.cssContentSize?.height ?? metrics.contentSize.height)
    await client.send('Emulation.setDeviceMetricsOverride', {
      width,
      height: contentHeight,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    })
    await sleep(800)
  }

  const shot = await client.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    fromSurface: true,
  })
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(`saved ${out}`)
  await client.send('Browser.close').catch(() => {})
  client.close()
}

main()
  .catch((err) => {
    console.error('截图失败:', err.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await sleep(300)
    try {
      proc.kill()
    } catch {
      /* ignore */
    }
    await sleep(300)
    try {
      rmSync(profile, { recursive: true, force: true })
    } catch {
      /* ignore */
    }
  })

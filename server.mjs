#!/usr/bin/env node
/**
 * 微光塔罗 · 本地服务器
 * - 托管 dist 静态文件
 * - POST /api/chat 代理 OpenAI 兼容接口（解决浏览器跨域，并支持流式输出）
 *
 * 用法:
 *   npm run build
 *   node server.mjs
 *   # 打开 http://127.0.0.1:8787
 *
 * 可选环境变量:
 *   PORT=8787
 *   HOST=127.0.0.1
 *   LLM_BASE_URL=https://api.deepseek.com/v1
 *   LLM_API_KEY=sk-...
 *   LLM_MODEL=deepseek-flash
 *   LLM_ALLOWED_HOSTS=api.example.com      # 追加可信上游域名（逗号分隔）
 *   PROXY_TOKEN=...                        # 可选：要求请求头 x-proxy-token
 *   PROXY_RATE_LIMIT=30/60                 # 每 IP 30 次 / 60 秒
 *   PROXY_MAX_TOKENS=4000                  # 单次请求输出 token 上限
 *   ALLOW_ANY_UPSTREAM=1                   # 允许任意公网域名（谨慎）
 *   ALLOW_PRIVATE_UPSTREAM=1               # 允许内网地址（仅受信环境）
 */
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import {
  createRateLimiter,
  parseHostList,
  validateUpstream,
  UpstreamError,
} from './server-security.mjs'

const ROOT = resolve(fileURLToPath(new URL('./dist', import.meta.url)))
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'

const ENV_BASE = process.env.LLM_BASE_URL || ''
const ENV_KEY = process.env.LLM_API_KEY || ''
const ENV_MODEL = process.env.LLM_MODEL || ''
const PROXY_TOKEN = process.env.PROXY_TOKEN || ''
const ALLOW_ANY = process.env.ALLOW_ANY_UPSTREAM === '1'
const ALLOW_PRIVATE = process.env.ALLOW_PRIVATE_UPSTREAM === '1'
const MAX_TOKENS = Math.max(256, Math.min(Number(process.env.PROXY_MAX_TOKENS) || 4000, 32000))
const RATE = parseRateLimit(process.env.PROXY_RATE_LIMIT || '30/60')
const limiter = createRateLimiter(RATE)

let envHost = ''
try {
  if (ENV_BASE) envHost = new URL(ENV_BASE).hostname
} catch {
  /* 非法环境变量留给请求时校验 */
}
const ALLOWED_HOSTS = parseHostList([process.env.LLM_ALLOWED_HOSTS, envHost].filter(Boolean).join(','))

function parseRateLimit(value) {
  const [limitPart, windowPart] = String(value).split('/')
  const limit = Number(limitPart)
  const windowSec = Number(windowPart)
  return {
    limit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 30,
    windowMs: (Number.isFinite(windowSec) && windowSec > 0 ? windowSec : 60) * 1000,
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body) })
  res.end(body)
}

async function readBody(req, limit = 2 * 1024 * 1024) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('请求体过大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function handleChat(req, res) {
  if (PROXY_TOKEN && req.headers['x-proxy-token'] !== PROXY_TOKEN) {
    return sendJson(res, 401, { error: { message: '代理令牌缺失或错误：请在「AI 设置」中填写服务端 PROXY_TOKEN。' } })
  }

  const ip = req.socket.remoteAddress || 'unknown'
  const rate = limiter(ip)
  if (!rate.ok) {
    res.setHeader('retry-after', String(rate.retryAfter))
    return sendJson(res, 429, { error: { message: `请求太频繁，请 ${rate.retryAfter} 秒后再试。` } })
  }

  let payload
  try {
    const raw = await readBody(req)
    payload = JSON.parse(raw)
  } catch (err) {
    return sendJson(res, 400, { error: { message: `请求解析失败：${err.message}` } })
  }

  // 服务端固定了上游时，忽略客户端传入的地址，避免被重定向到任意目标。
  const base = ENV_BASE || req.headers['x-llm-base'] || ''
  const key = ENV_KEY || req.headers['x-llm-key'] || ''
  const model = ENV_MODEL || req.headers['x-llm-model'] || payload.model

  if (!key) {
    return sendJson(res, 400, {
      error: { message: '服务端没有可用的 API Key：请在网页的「AI 设置」里填写，或启动时设置 LLM_API_KEY 环境变量。' },
    })
  }
  if (!base) {
    return sendJson(res, 400, { error: { message: '缺少接口地址：请在「AI 设置」里填写 Base URL。' } })
  }

  let upstreamUrl
  try {
    const checked = await validateUpstream(base, ALLOWED_HOSTS, {
      allowAny: ALLOW_ANY,
      allowPrivate: ALLOW_PRIVATE,
    })
    upstreamUrl = checked.normalized
  } catch (err) {
    const message = err instanceof UpstreamError ? err.message : '上游地址校验失败'
    return sendJson(res, 400, { error: { message, code: err?.code || 'UPSTREAM_BLOCKED' } })
  }

  const upstreamBody = { ...payload, model: model || 'deepseek-flash' }
  delete upstreamBody.stream_options
  if (upstreamBody.max_tokens) {
    upstreamBody.max_tokens = Math.min(Number(upstreamBody.max_tokens) || MAX_TOKENS, MAX_TOKENS)
  }

  let upstream
  try {
    upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(upstreamBody),
    })
  } catch (err) {
    return sendJson(res, 502, { error: { message: `无法连接上游接口（${upstreamUrl}）：${err.message}` } })
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => '')
    let message = text.slice(0, 400)
    try {
      const json = JSON.parse(text)
      message = json.error?.message || json.message || message
    } catch {
      /* 保留原文 */
    }
    return sendJson(res, upstream.status || 502, { error: { message: message || `上游返回 HTTP ${upstream.status}` } })
  }

  res.writeHead(200, {
    'content-type': upstream.headers.get('content-type') || 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  })
  Readable.fromWeb(upstream.body).pipe(res)
  req.on('close', () => {
    upstream.body?.cancel?.().catch(() => {})
  })
}

function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: { message: 'Method Not Allowed' } })
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname)
  } catch {
    return sendJson(res, 400, { error: { message: '无效的路径' } })
  }
  if (pathname === '/') pathname = '/index.html'

  const filePath = normalize(join(ROOT, pathname))
  if (!filePath.startsWith(ROOT + sep) && filePath !== ROOT) {
    return sendJson(res, 403, { error: { message: 'Forbidden' } })
  }

  let target = filePath
  if (!existsSync(target) || statSync(target).isDirectory()) {
    // SPA 回退：只对无扩展名的路径返回 index.html
    if (extname(pathname)) return sendJson(res, 404, { error: { message: 'Not Found' } })
    target = join(ROOT, 'index.html')
  }
  if (!existsSync(target)) {
    return sendJson(res, 404, {
      error: { message: '还没有构建产物：请先运行 npm run build，再启动 node server.mjs。' },
    })
  }

  const stat = statSync(target)
  res.writeHead(200, {
    'content-type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
    'content-length': stat.size,
    'cache-control': target.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600',
  })
  if (req.method === 'HEAD') return res.end()
  createReadStream(target).pipe(res)
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      provider: Boolean(ENV_KEY),
      model: ENV_MODEL || null,
      dist: existsSync(join(ROOT, 'index.html')),
      security: {
        proxyTokenRequired: Boolean(PROXY_TOKEN),
        allowAnyUpstream: ALLOW_ANY,
        allowPrivateUpstream: ALLOW_PRIVATE,
        allowedHosts: ALLOWED_HOSTS.size,
        maxTokens: MAX_TOKENS,
        rateLimit: `${RATE.limit}/${Math.round(RATE.windowMs / 1000)}s`,
      },
    })
  }
  if (req.url?.startsWith('/api/chat')) {
    if (req.method !== 'POST') return sendJson(res, 405, { error: { message: '请使用 POST' } })
    return handleChat(req, res).catch((err) => {
      if (!res.headersSent) sendJson(res, 500, { error: { message: err.message } })
      else res.end()
    })
  }
  return serveStatic(req, res)
})

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}`
  console.log(`\n  微光塔罗 LUMEN 已启动\n  ${url}\n`)
  console.log(
    `  代理安全：${PROXY_TOKEN ? '需要 x-proxy-token' : '未设置代理令牌'} · 限流 ${RATE.limit}/${Math.round(
      RATE.windowMs / 1000,
    )}s · 最大输出 ${MAX_TOKENS} tokens`,
  )
  if (!existsSync(join(ROOT, 'index.html'))) {
    console.log('  提示：还没有 dist 构建产物，请先运行 npm run build\n')
  }
})

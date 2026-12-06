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
 */
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('./dist', import.meta.url)))
const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'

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

function normalizeBase(base) {
  const trimmed = String(base || '').trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed.endsWith('/chat/completions')) return trimmed
  if (/\/v\d+$/.test(trimmed)) return `${trimmed}/chat/completions`
  return `${trimmed}/v1/chat/completions`
}

async function handleChat(req, res) {
  let payload
  try {
    const raw = await readBody(req)
    payload = JSON.parse(raw)
  } catch (err) {
    return sendJson(res, 400, { error: { message: `请求解析失败：${err.message}` } })
  }

  const base = req.headers['x-llm-base'] || process.env.LLM_BASE_URL || ''
  const key = req.headers['x-llm-key'] || process.env.LLM_API_KEY || ''
  const model = req.headers['x-llm-model'] || process.env.LLM_MODEL || payload.model

  if (!key) {
    return sendJson(res, 400, {
      error: { message: '服务端没有可用的 API Key：请在网页的「AI 设置」里填写，或启动时设置 LLM_API_KEY 环境变量。' },
    })
  }
  if (!base) {
    return sendJson(res, 400, { error: { message: '缺少接口地址：请在「AI 设置」里填写 Base URL。' } })
  }

  const upstreamUrl = normalizeBase(base)
  const upstreamBody = { ...payload, model: model || 'deepseek-flash' }
  delete upstreamBody.stream_options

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
      provider: Boolean(process.env.LLM_API_KEY),
      model: process.env.LLM_MODEL || null,
      dist: existsSync(join(ROOT, 'index.html')),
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
  if (!existsSync(join(ROOT, 'index.html'))) {
    console.log('  提示：还没有 dist 构建产物，请先运行 npm run build\n')
  }
})

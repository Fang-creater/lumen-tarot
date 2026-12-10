import dns from 'node:dns/promises'

/**
 * 上游地址安全策略：
 * - 默认只允许已知的 OpenAI 兼容服务商与本机回环地址；
 * - 非回环地址必须是 https；
 * - 拒绝 URL 内嵌账号密码；
 * - 拒绝解析到内网/保留地址的主机（防止 SSRF）；
 * - 允许通过 LLM_ALLOWED_HOSTS 追加可信域名。
 */

export class UpstreamError extends Error {
  constructor(message, code = 'UPSTREAM_BLOCKED') {
    super(message)
    this.name = 'UpstreamError'
    this.code = code
  }
}

const DEFAULT_HOSTS = [
  'api.deepseek.com',
  'api.openai.com',
  'api.moonshot.cn',
  'openrouter.ai',
  'api.siliconflow.cn',
]

export function parseHostList(value) {
  const hosts = new Set(DEFAULT_HOSTS)
  if (typeof value === 'string') {
    for (const part of value.split(',')) {
      const host = part.trim().toLowerCase().replace(/^\[|\]$/g, '')
      if (host) hosts.add(host)
    }
  }
  return hosts
}

export function normalizeBase(base) {
  const trimmed = String(base || '').trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed.endsWith('/chat/completions')) return trimmed
  if (/\/v\d+$/.test(trimmed)) return `${trimmed}/chat/completions`
  return `${trimmed}/v1/chat/completions`
}

export function isLoopbackHost(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '0:0:0:0:0:0:0:1'
}

function ipv4Parts(ip) {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return parts
}

export function isPrivateIp(ip) {
  const address = String(ip || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!address) return true

  if (address.includes(':')) {
    if (address === '::1' || address === '0:0:0:0:0:0:0:1') return true
    if (address === '::' || address === '0:0:0:0:0:0:0:0') return true
    if (address.startsWith('fe8') || address.startsWith('fe9') || address.startsWith('fea') || address.startsWith('feb')) return true
    if (address.startsWith('fc') || address.startsWith('fd')) return true
    if (address.startsWith('ff')) return true
    const mapped = address.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)
    if (mapped) return isPrivateIp(mapped[1])
    return false
  }

  const parts = ipv4Parts(address)
  if (!parts) return true
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 192 && b === 0) return true
  if (a === 198 && (b === 18 || b === 19)) return true
  if (a >= 224) return true
  return false
}

/**
 * 校验并归一化上游地址。失败时抛出 UpstreamError。
 * @param {string} base
 * @param {Set<string>|string[]} allowedHosts
 * @param {{allowAny?: boolean, allowPrivate?: boolean, lookup?: Function}} [options]
 */
export async function validateUpstream(base, allowedHosts, options = {}) {
  const { allowAny = false, allowPrivate = false, lookup = dns.lookup } = options
  const normalized = normalizeBase(base)
  if (!normalized) throw new UpstreamError('缺少上游接口地址', 'MISSING_BASE')

  let url
  try {
    url = new URL(normalized)
  } catch {
    throw new UpstreamError('上游地址格式不正确', 'BAD_BASE')
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new UpstreamError('只允许 http/https 上游地址', 'BAD_PROTOCOL')
  }
  if (url.username || url.password) {
    throw new UpstreamError('上游地址不能包含账号或密码', 'URL_CREDENTIALS')
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  const loopback = isLoopbackHost(host)
  if (!loopback && url.protocol !== 'https:') {
    throw new UpstreamError('非本机上游必须使用 https', 'HTTPS_REQUIRED')
  }

  const allowSet = allowedHosts instanceof Set ? allowedHosts : new Set(allowedHosts || [])
  if (!loopback && !allowAny && !allowSet.has(host)) {
    throw new UpstreamError(
      `上游域名 ${host} 不在允许列表。请在服务端设置 LLM_ALLOWED_HOSTS=${host}，或改用 LLM_BASE_URL 固定上游。`,
      'HOST_NOT_ALLOWED',
    )
  }

  if (loopback) return { url, host, normalized }

  let addresses = []
  try {
    addresses = await lookup(host, { all: true, verbatim: true })
  } catch {
    // DNS 查询失败时交给后续 fetch 报连接错误；允许列表已通过，不在这里放大问题。
    return { url, host, normalized }
  }

  const resolved = Array.isArray(addresses) ? addresses : [addresses]
  for (const entry of resolved) {
    const address = typeof entry === 'string' ? entry : entry?.address
    if (!address) continue
    if (isPrivateIp(address) && !allowPrivate) {
      throw new UpstreamError(`上游域名解析到内网地址 ${address}，已拒绝`, 'PRIVATE_ADDRESS')
    }
  }

  return { url, host, normalized }
}

/**
 * 固定窗口限流。返回 { ok, retryAfter }。
 */
export function createRateLimiter({ limit = 30, windowMs = 60_000 } = {}) {
  const buckets = new Map()
  return function check(key, now = Date.now()) {
    const bucket = (buckets.get(key) || []).filter((t) => now - t < windowMs)
    if (bucket.length >= limit) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - bucket[0])) / 1000))
      buckets.set(key, bucket)
      return { ok: false, retryAfter }
    }
    bucket.push(now)
    buckets.set(key, bucket)
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) {
        if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k)
      }
    }
    return { ok: true, retryAfter: 0 }
  }
}

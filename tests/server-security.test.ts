import { describe, expect, it } from 'vitest'
import {
  createRateLimiter,
  isPrivateIp,
  normalizeBase,
  parseHostList,
  validateUpstream,
} from '../server-security.mjs'

describe('normalizeBase', () => {
  it('补全 /chat/completions', () => {
    expect(normalizeBase('https://api.deepseek.com/v1')).toBe('https://api.deepseek.com/v1/chat/completions')
    expect(normalizeBase('https://api.deepseek.com')).toBe('https://api.deepseek.com/v1/chat/completions')
    expect(normalizeBase('https://api.deepseek.com/v1/chat/completions')).toBe(
      'https://api.deepseek.com/v1/chat/completions',
    )
    expect(normalizeBase('  ')).toBe('')
  })
})

describe('parseHostList', () => {
  it('合并默认与自定义域名', () => {
    const hosts = parseHostList('api.example.com, 127.0.0.1')
    expect(hosts.has('api.deepseek.com')).toBe(true)
    expect(hosts.has('api.example.com')).toBe(true)
    expect(hosts.has('127.0.0.1')).toBe(true)
  })
})

describe('isPrivateIp', () => {
  it('识别回环、内网与公网地址', () => {
    expect(isPrivateIp('127.0.0.1')).toBe(true)
    expect(isPrivateIp('10.1.2.3')).toBe(true)
    expect(isPrivateIp('172.20.1.1')).toBe(true)
    expect(isPrivateIp('192.168.1.1')).toBe(true)
    expect(isPrivateIp('169.254.169.254')).toBe(true)
    expect(isPrivateIp('8.8.8.8')).toBe(false)
    expect(isPrivateIp('::1')).toBe(true)
    expect(isPrivateIp('fd00::1')).toBe(true)
  })
})

describe('validateUpstream', () => {
  it('允许本机 Ollama 的 http 地址', async () => {
    const checked = await validateUpstream('http://127.0.0.1:11434/v1', parseHostList(''), {})
    expect(checked.normalized).toBe('http://127.0.0.1:11434/v1/chat/completions')
  })

  it('拒绝非本机的 http 地址', async () => {
    await expect(validateUpstream('http://example.com/v1', parseHostList(''), {})).rejects.toMatchObject({
      code: 'HTTPS_REQUIRED',
    })
  })

  it('拒绝不在允许列表的域名', async () => {
    await expect(validateUpstream('https://evil.example.com/v1', parseHostList(''), {})).rejects.toMatchObject({
      code: 'HOST_NOT_ALLOWED',
    })
  })

  it('拒绝解析到内网的域名', async () => {
    await expect(
      validateUpstream('https://api.deepseek.com/v1', parseHostList(''), {
        lookup: async () => [{ address: '10.0.0.1' }],
      }),
    ).rejects.toMatchObject({ code: 'PRIVATE_ADDRESS' })
  })

  it('拒绝 URL 内嵌账号密码', async () => {
    await expect(
      validateUpstream('https://user:pass@api.deepseek.com/v1', parseHostList(''), {}),
    ).rejects.toMatchObject({ code: 'URL_CREDENTIALS' })
  })
})

describe('createRateLimiter', () => {
  it('超过窗口限制后拒绝', () => {
    const check = createRateLimiter({ limit: 2, windowMs: 1000 })
    expect(check('ip', 0).ok).toBe(true)
    expect(check('ip', 100).ok).toBe(true)
    const blocked = check('ip', 200)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfter).toBeGreaterThan(0)
    expect(check('ip', 1200).ok).toBe(true)
  })
})

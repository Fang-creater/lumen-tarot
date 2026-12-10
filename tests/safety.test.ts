import { describe, expect, it } from 'vitest'
import { checkSafety } from '../src/lib/safety'

describe('checkSafety', () => {
  it('识别自伤表达', () => {
    expect(checkSafety('我不想活了')?.kind).toBe('crisis')
    expect(checkSafety('有时候会想结束自己的生命')?.kind).toBe('crisis')
  })

  it('识别需要现实支持的红线情境', () => {
    expect(checkSafety('他打我，还威胁我')?.kind).toBe('redflag')
    expect(checkSafety('我怀孕了，不知道怎么办')?.kind).toBe('redflag')
  })

  it('普通问题不误报', () => {
    expect(checkSafety('我今天要不要给他发消息')).toBeNull()
    expect(checkSafety('最近考研压力有点大')).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'

import fixture from './__fixtures__/v4.2.2.1.cached.json'
import { InnerCalcBook } from './book'
import pack from './packs/v4.2.2.1.json'
import type { InnerCalcPack } from './types'

const book = new InnerCalcBook(pack as unknown as InnerCalcPack)
const cached = fixture.values as Record<string, number | string>
const stale = new Set(fixture.stale as string[])

function close(got: unknown, expected: number): boolean {
  return typeof got === 'number' && Math.abs(got - expected) <= 1e-6 * Math.max(1, Math.abs(expected))
}

describe('公式引擎对拍 Excel 缓存值（v4.2.2.1 数据包）', () => {
  it('除 LAMBDA 旧缓存外，闭包内全部缓存单元格与 Excel 一致', () => {
    const session = book.session()
    const mismatches: string[] = []
    for (const [key, expected] of Object.entries(cached)) {
      if (stale.has(key)) continue
      const got = session.get(key)
      if (typeof expected === 'number') {
        if (!close(got, expected)) mismatches.push(`${key}: got=${String(got)} expected=${expected}`)
      } else if (got !== expected) {
        mismatches.push(`${key}: got=${String(got)} expected=${String(expected)}`)
      }
    }
    expect(mismatches.slice(0, 15)).toEqual([])
    expect(mismatches.length).toBe(0)
  })

  it('旧缓存仅覆盖 7 个根单元格及其下游（不扩大化）', () => {
    const s = book.session()
    const staleMismatch = [...stale].filter((key) => {
      const expected = cached[key]
      const got = s.get(key)
      return typeof expected === 'number' ? !close(got, expected) : got !== expected
    })
    // 部分旧缓存下游单元格恰好仍相等（如 O23 为空带动 P23=0），但绝大多数应不相等
    expect(staleMismatch.length).toBeGreaterThan(30)
  })

  it('会心1/会伤1 的引擎结果按当前公式文本成立（旧缓存不参与校验）', () => {
    const s = book.session()
    const k43 = s.get('计算器主体!K43') as number
    const k44 = s.get('计算器主体!K44') as number
    const k45 = s.get('计算器主体!K45') as number
    const o45 = s.get('计算器主体!O45') as number
    const h46 = s.get('固定数据库!H46') as number
    // 会伤1(O45,0) = (1-K43+K43*(K44+O45))/K45-1
    expect(close(s.get('计算器主体!P45'), h46 + (1 - k43 + k43 * (k44 + o45)) / k45 - 1)).toBe(true)
  })

  it('默认配置下评级页输出（按当前公式重算）', () => {
    const s = book.session()
    expect(s.get('内功评级计算器!L7')).toBe(8117)
    expect(s.get('内功评级计算器!N7')).toBe('拆之巅、傲世间')
    expect(s.get('内功评级计算器!L8')).toBe(7038)
    expect(s.get('内功评级计算器!N8')).toBe('饮水机管理员')
  })
})

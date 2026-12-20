import { describe, expect, it } from 'vitest'

import chaoguangFixture from './__fixtures__/v4.2.2.2-chaoguang.cached.json'
import regularFixture from './__fixtures__/v4.2.2.2-regular.cached.json'
import { InnerCalcBook } from './book'
import chaoguangPack from './packs/v4.2.2.2-chaoguang.json'
import regularPack from './packs/v4.2.2.2-regular.json'
import type { InnerCalcPack } from './types'
import { ExcelError } from './values'

const PACKS = [
  { name: '常规版', pack: regularPack, fixture: regularFixture },
  { name: '潮光特供版', pack: chaoguangPack, fixture: chaoguangFixture },
] as const

function close(got: unknown, expected: number): boolean {
  return typeof got === 'number' && Math.abs(got - expected) <= 1e-6 * Math.max(1, Math.abs(expected))
}

function scalarOf(value: unknown): unknown {
  return value instanceof ExcelError ? value.code : value
}

describe.each(PACKS)('公式引擎对拍 Excel 缓存值（v4.2.2.2 $name）', ({ pack, fixture }) => {
  const book = new InnerCalcBook(pack as unknown as InnerCalcPack)
  const cached = fixture.values as Record<string, unknown>
  const stale = new Set(fixture.stale as string[])

  it('除标记旧缓存外，闭包内全部缓存单元格与 Excel 一致', () => {
    const session = book.session()
    const mismatches: string[] = []
    for (const [key, expected] of Object.entries(cached)) {
      if (stale.has(key)) continue
      const got = scalarOf(session.get(key))
      if (typeof expected === 'number') {
        if (!close(got, expected)) mismatches.push(`${key}: got=${String(got)} expected=${expected}`)
      } else if (got !== expected) {
        mismatches.push(`${key}: got=${String(got)} expected=${String(expected)}`)
      }
    }
    expect(mismatches.slice(0, 15)).toEqual([])
    expect(mismatches.length).toBe(0)
  })

  it('数据包里的工作表名与公式引用均已归一化', () => {
    const badKeys = Object.keys(book.pack.cells).filter((key) => key.includes('(') || key.includes('（'))
    expect(badKeys).toEqual([])
    const badFormulas = Object.entries(book.pack.cells).filter(
      ([, value]) =>
        typeof value === 'string' && value.startsWith('=') && (value.includes('(抗拆') || value.includes('（空拆')),
    )
    expect(badFormulas).toEqual([])
  })
})

describe('默认评级页输出（按当前公式重算）', () => {
  it('常规版：抗拆 / 空拆 × 两套', () => {
    const s = new InnerCalcBook(regularPack as unknown as InnerCalcPack).session()
    expect(s.get('内功评级计算器!L7')).toBe(6701)
    expect(s.get('内功评级计算器!N7')).toBe('盼之吧没开玩笑')
    expect(s.get('内功评级计算器!L8')).toBe(6811)
    expect(s.get('内功评级计算器!N8')).toBe('饮水机管理员')
    expect(s.get('内功评级计算器!L11')).toBe(5499)
    expect(s.get('内功评级计算器!L12')).toBe(6383)
  })

  it('潮光特供版：第一套仅抗拆、第二套仅空拆', () => {
    const s = new InnerCalcBook(chaoguangPack as unknown as InnerCalcPack).session()
    expect(s.get('内功评级计算器!L7')).toBe(7448)
    expect(s.get('内功评级计算器!N7')).toBe('合格塔兵')
    expect(s.get('内功评级计算器!L12')).toBe(6247)
    expect(s.get('内功评级计算器!N12')).toBe('盼之吧没开玩笑')
    expect(s.get('内功评级计算器!L8')).toBe('/')
    expect(s.get('内功评级计算器!L11')).toBe('/')
    expect(scalarOf(s.get('内功评级计算器!N8'))).toBe('#N/A')
    expect(scalarOf(s.get('内功评级计算器!N11'))).toBe('#N/A')
  })

  it('LAMBDA 名称结果按公式文本成立（会伤1 / 会伤2）', () => {
    const r = new InnerCalcBook(regularPack as unknown as InnerCalcPack).session()
    const k43 = r.get('计算器主体!K43') as number
    const k44 = r.get('计算器主体!K44') as number
    const k45 = r.get('计算器主体!K45') as number
    const o45 = r.get('计算器主体!O45') as number
    const h46 = r.get('固定数据库!H46') as number
    // 会伤1(O45,0) = (1-K43+K43*(K44+O45))/K45-1
    expect(close(r.get('计算器主体!P45'), h46 + (1 - k43 + k43 * (k44 + o45)) / k45 - 1)).toBe(true)

    // 潮光版副本表（空拆）使用会伤2：会伤2(O43,0) 引用副本表自身参数
    const c = new InnerCalcBook(chaoguangPack as unknown as InnerCalcPack).session()
    const ck43 = c.get('计算器副本!K43') as number
    const ck44 = c.get('计算器副本!K44') as number
    const ck45 = c.get('计算器副本!K45') as number
    const co43 = c.get('计算器副本!O43') as number
    const ci44 = c.get('固定数据库!I44') as number
    expect(close(c.get('计算器副本!P43'), ci44 + (1 - ck43 + ck43 * (ck44 + co43)) / ck45 - 1)).toBe(true)
  })
})

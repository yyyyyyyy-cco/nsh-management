import { describe, expect, it } from 'vitest'

import { InnerCalcBook } from './book'
import pack from './packs/v4.2.2.1.json'
import { calculateRating, createDefaultInputs, evaluateRating } from './index'
import type { InnerCalcPack } from './types'

const book = new InnerCalcBook(pack as unknown as InnerCalcPack)

describe('内功评级门面（默认配置）', () => {
  const inputs = createDefaultInputs(book)
  const result = evaluateRating(book, inputs)

  it('读取表内默认选择与词条', () => {
    expect(inputs.className).toBe('惊鸿')
    expect(inputs.duration).toBe(140)
    expect(inputs.morale).toBe(10)
    expect(inputs.sets[0].heaven).toEqual({ gold: '3金', wood: '无', fire: '1火', earth: '3土' })
    expect(inputs.sets[0].rare.map((s) => s.name)).toEqual(['绝电惊沙', '日月两仪', '承影锋烁'])
    expect(inputs.sets[0].normal.map((s) => s.name)).toEqual(['锻寒芒', '五蕴谣', '御千障', '', ''])
    expect(inputs.sets[1].heaven).toEqual({ gold: '1金', wood: '3木', fire: '3火', earth: '无' })
  })

  it('下拉列表与 Excel 数据验证来源一致', () => {
    expect(result.lists.classes).toContain('惊鸿')
    expect(result.lists.classes).toHaveLength(13)
    expect(result.lists.rare).toContain('绝电惊沙')
    expect(result.lists.normal).toContain('御千障')
  })

  it('两套评分与分项（按当前公式重算）', () => {
    const [set1, set2] = result.sets
    expect(set1.total).toBe(8117)
    expect(set1.grade).toBe('拆之巅、傲世间')
    expect(set1.innerScore).toBe(2663)
    expect(set1.heavenScore).toBe(1984)
    expect(set1.attackScore).toBe(2399)
    expect(set1.defenseScore).toBe(408)
    expect(set1.lingyunScore).toBe(663)
    expect(set1.emptyTotal).toBe(6851)
    expect(set2.total).toBe(7038)
    expect(set2.grade).toBe('饮水机管理员')
    // 总分 = 五项分项之和
    expect(set1.innerScore + set1.heavenScore + set1.attackScore + set1.defenseScore + set1.lingyunScore).toBe(
      set1.total,
    )
  })

  it('逐行词条收益之和等于词条分', () => {
    const [set1] = result.sets
    const attackSum = set1.attackGains.reduce((a, b) => a + b, 0)
    const defenseSum = set1.defenseGains.reduce((a, b) => a + b, 0)
    expect(Math.round(attackSum)).toBe(set1.attackScore)
    expect(Math.round(defenseSum)).toBe(set1.defenseScore)
  })

  it('参考表：内功收益 20 项、周天 12 项、满值词条 9×2、评级档位 7 档', () => {
    expect(result.sets[0].innerRef).toHaveLength(20)
    expect(result.sets[0].innerRef[0].group).toBe('稀有/特殊类')
    expect(result.sets[0].innerRef[19].group).toBe('土属性')
    expect(result.sets[1].innerRef).toHaveLength(20)
    expect(result.sets[1].innerRef[0].group).toBe('稀有/特殊类')
    expect(result.sets[1].innerRef[19].group).toBe('土属性')
    expect(result.sets[1].innerRef.every((row) => row.group !== '')).toBe(true)
    expect(result.sets[0].heavenRef).toHaveLength(12)
    expect(result.affixRef).toHaveLength(9)
    expect(result.defenseRef).toHaveLength(9)
    expect(result.grades.offense).toHaveLength(7)
    expect(result.grades.empty).toHaveLength(7)
  })
})

describe('内功评级门面（修改输入后重算）', () => {
  const base = createDefaultInputs(book)

  it('调整词条数值：评分随收益线性增加', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].attack[0] = 600
    const r = evaluateRating(book, inputs)
    expect(r.sets[0].attackScore).toBeGreaterThan(2399)
    expect(r.sets[0].total).toBeGreaterThan(8117)
    // 第二套不受第一套词条影响
    expect(r.sets[1].total).toBe(7038)
  })

  it('切换职业会影响基准模型', () => {
    const inputs = structuredClone(base)
    inputs.className = '龙吟'
    const r = evaluateRating(book, inputs)
    expect(r.sets[0].total).not.toBe(8117)
  })

  it('清空某个内功槽位后该槽评分为 0，总分下降', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].rare[0] = { name: '', type: '' }
    const r = evaluateRating(book, inputs)
    expect(r.sets[0].slotScores[0]).toEqual({ score: 0, lingyun: 0 })
    expect(r.sets[0].total).toBeLessThan(8117)
  })

  it('取消周天后对应周天分为 0', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].heaven.gold = '无'
    inputs.sets[0].heaven.fire = '无'
    const r = evaluateRating(book, inputs)
    expect(r.sets[0].heavenScores.gold).toBe(0)
    expect(r.sets[0].heavenScores.fire).toBe(0)
    expect(r.sets[0].total).toBeLessThan(8117)
  })

  it('按输入变化重算（不污染上一次结果）', () => {
    const inputs = structuredClone(base)
    const before = calculateRating(inputs, book).sets[0].total
    inputs.sets[0].attack[0] = 0
    const after = calculateRating(inputs, book).sets[0].total
    expect(before).toBe(8117)
    expect(after).toBeLessThan(before)
  })
})

describe('武蕴灵窍计算', () => {
  const base = createDefaultInputs(book)

  it('默认输入与灵窍评分（J7/J11 = 2777 / 2040）', () => {
    const r = evaluateRating(book, base)
    expect(base.wuyunToggles.C43).toBe('有')
    expect(base.wuyunToggles.C46).toBe('无')
    expect(base.wuyunNumbers.D43).toBe(0.121)
    expect(base.wuyunNumbers.C67).toBe(78)
    expect(r.wuyun.score).toBe(2777)
    expect(r.wuyun.emptyScore).toBe(2040)
    expect(r.sets[0].wuyunScore).toBe(2777)
    expect(r.sets[1].wuyunEmptyScore).toBe(2040)
    expect(r.wuyun.damage).toHaveLength(5)
    expect(r.wuyun.boost).toHaveLength(8)
    expect(r.wuyun.damage[0].title).toBe('怒浪惊涛（纯对单）')
    expect(r.wuyun.damage[0].rows.map((row) => row.score)).toEqual([2017, 1280, 504])
    expect(r.wuyun.damage[0].rows[0].emptyScore).toBe(1280)
  })

  it('勾选「有」增加灵窍评分，取消则不变（表内 SUMIF 只统计到第 63 行）', () => {
    const on = structuredClone(base)
    on.wuyunToggles.C57 = '有'
    expect(evaluateRating(book, on).wuyun.score).toBe(3959)
    expect(evaluateRating(book, on).wuyun.emptyScore).toBe(3222)

    const off = structuredClone(base)
    off.wuyunToggles.C64 = '无'
    expect(evaluateRating(book, off).wuyun.score).toBe(2777)
  })

  it('消耗武蕴点影响增伤类期望（稀释）与自身评分', () => {
    const inputs = structuredClone(base)
    inputs.wuyunNumbers.C67 = 100
    const r = evaluateRating(book, inputs)
    const points = r.wuyun.boost.find((item) => item.key === 'wuyun-points')
    const baizhanhun = r.wuyun.boost.find((item) => item.key === 'baizhanhun')
    const xunying = r.wuyun.boost.find((item) => item.key === 'xunying')
    expect(points?.rows[0].score).toBe(1000)
    // 百战魂按 1+G67+G68 稀释：78 点 → 842，100 点 → 835
    expect(baizhanhun?.rows[0].score).toBe(835)
    // 巡影无锋按固定 10% 除数，不受武蕴点影响
    expect(xunying?.rows[0].score).toBe(1182)
  })
})

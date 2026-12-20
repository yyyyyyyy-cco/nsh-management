import { describe, expect, it } from 'vitest'

import { InnerCalcBook } from './book'
import chaoguangPack from './packs/v4.2.2.2-chaoguang.json'
import regularPack from './packs/v4.2.2.2-regular.json'
import { calculateRating, createDefaultInputs, evaluateRating } from './index'
import type { InnerCalcPack } from './types'

const regular = new InnerCalcBook(regularPack as unknown as InnerCalcPack)
const chaoguang = new InnerCalcBook(chaoguangPack as unknown as InnerCalcPack)

describe('内功评级门面（常规版默认配置）', () => {
  const inputs = createDefaultInputs(regular)
  const result = evaluateRating(regular, inputs)

  it('读取表内默认选择与词条', () => {
    expect(result.variantLabel).toBe('常规版')
    expect(inputs.className).toBe('狂澜')
    expect(inputs.duration).toBe(100)
    expect(inputs.morale).toBe(8)
    expect(inputs.sets[0].heaven).toEqual({ gold: '无', wood: '3木', fire: '1火', earth: '3土' })
    expect(inputs.sets[0].rare.map((s) => s.name)).toEqual(['倾照银华', '日月两仪', '承影锋烁'])
    expect(inputs.sets[0].normal.map((s) => s.name)).toEqual(['撼月芒', '御千障', '五蕴谣', '', ''])
    expect(inputs.sets[1].heaven).toEqual({ gold: '3金', wood: '无', fire: '3火', earth: '无' })
    expect(inputs.sets[1].rare.map((s) => s.name)).toEqual(['日月两仪', '倾照银华', '承影锋烁'])
  })

  it('下拉列表与 Excel 数据来源一致', () => {
    expect(result.lists.classes).toContain('狂澜')
    expect(result.lists.classes).toContain('潮光')
    expect(result.lists.classes).toHaveLength(13)
    expect(result.lists.rare).toContain('绝电惊沙')
    expect(result.lists.rare).toHaveLength(5)
    expect(result.lists.normal).toContain('御千障')
    expect(result.lists.normal).toHaveLength(15)
  })

  it('两套评分与分项（按当前公式重算）', () => {
    const [set1, set2] = result.sets
    expect(set1.total).toBe(6701)
    expect(set1.grade).toBe('盼之吧没开玩笑')
    expect(set1.innerScore).toBe(2822)
    expect(set1.heavenScore).toBe(2164)
    expect(set1.attackScore).toBe(1371)
    expect(set1.defenseScore).toBe(544)
    expect(set1.lingyunScore).toBe(0)
    expect(set1.emptyTotal).toBe(5499)
    expect(set1.emptyBreakdown).toEqual({ inner: 2822, heaven: 1306, attack: 1371, defense: NaN, lingyun: 0 })
    expect(set2.total).toBe(6811)
    expect(set2.grade).toBe('饮水机管理员')
    expect(set2.emptyTotal).toBe(6383)
    // 抗拆总分 = 五项分项之和；第一套未勾怒浪时按表内公式扣 200（L7=SUM(P7:T7)-IF(C44="有",0,200)）
    const nuLangPenalty = inputs.wuyunToggles.C44 === '有' ? 0 : 200
    expect(
      set1.innerScore + set1.heavenScore + set1.attackScore + set1.defenseScore + set1.lingyunScore - nuLangPenalty,
    ).toBe(set1.total)
    expect(set2.innerScore + set2.heavenScore + set2.attackScore + set2.defenseScore + set2.lingyunScore).toBe(
      set2.total,
    )
  })

  it('逐行词条收益之和等于词条分', () => {
    for (const set of result.sets) {
      expect(Math.round(set.attackGains.reduce((a, b) => a + b, 0))).toBe(set.attackScore)
      expect(Math.round(set.defenseGains.reduce((a, b) => a + b, 0))).toBe(set.defenseScore)
    }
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

describe('内功评级门面（常规版修改输入后重算）', () => {
  const base = createDefaultInputs(regular)

  it('调整第一套攻击词条：第一套评分增加，第二套不受影响', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].attack[0] = 600
    const r = evaluateRating(regular, inputs)
    expect(r.sets[0].attackScore).toBeGreaterThan(1371)
    expect(r.sets[0].total).toBeGreaterThan(6701)
    expect(r.sets[1].total).toBe(6811)
  })

  it('切换职业会影响两套基准模型（两表 B3 均引用职业格 K4）', () => {
    const inputs = structuredClone(base)
    inputs.className = '龙吟'
    const r = evaluateRating(regular, inputs)
    expect(r.sets[0].total).not.toBe(6701)
    expect(r.sets[1].total).not.toBe(6811)
  })

  it('清空某个内功槽位后该槽评分为 0，总分下降', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].rare[0] = { name: '', type: '' }
    const r = evaluateRating(regular, inputs)
    expect(r.sets[0].slotScores[0]).toEqual({ score: 0, lingyun: 0 })
    expect(r.sets[0].total).toBeLessThan(6701)
  })

  it('取消周天后对应周天分为 0', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].heaven.fire = '无'
    const r = evaluateRating(regular, inputs)
    expect(r.sets[0].heavenScores.fire).toBe(0)
    expect(r.sets[0].total).toBeLessThan(6701)
  })

  it('按输入变化重算（不污染上一次结果）', () => {
    const inputs = structuredClone(base)
    inputs.sets[0].attack[0] = 300
    const before = calculateRating(inputs, regular).sets[0].total
    inputs.sets[0].attack[0] = 0
    const after = calculateRating(inputs, regular).sets[0].total
    expect(before).toBeGreaterThan(after)
    expect(after).toBe(6701)
  })
})

describe('内功评级门面（潮光特供版）', () => {
  const inputs = createDefaultInputs(chaoguang)
  const result = evaluateRating(chaoguang, inputs)

  it('默认职业为潮光，第一套仅抗拆、第二套仅空拆', () => {
    expect(result.variantLabel).toBe('潮光特供版')
    expect(inputs.className).toBe('潮光')
    expect(inputs.duration).toBe(100)
    expect(inputs.morale).toBe(8)
    expect(inputs.sets[0].heaven).toEqual({ gold: '3金', wood: '无', fire: '1火', earth: '3土' })
    expect(inputs.sets[0].rare).toEqual([
      { name: '灼星贯日', type: '灵韵' },
      { name: '倾照银华', type: '普通' },
      { name: '承影锋烁', type: '灵韵' },
    ])
    const [set1, set2] = result.sets
    expect(set1.total).toBe(7448)
    expect(set1.grade).toBe('合格塔兵')
    expect(set1.innerScore + set1.heavenScore + set1.attackScore + set1.defenseScore + set1.lingyunScore).toBe(7448)
    // 潮光版第二套不参与抗拆（L8='/'），看空拆视角
    expect(Number.isNaN(set2.total)).toBe(true)
    expect(set2.grade).toBe('')
    expect(set2.emptyTotal).toBe(6247)
    expect(set2.emptyGrade).toBe('盼之吧没开玩笑')
    expect(set2.emptyBreakdown).toEqual({ inner: 3245, heaven: 1703, attack: 1299, defense: NaN, lingyun: 0 })
    expect(result.sets[1].innerRef).toHaveLength(20)
    expect(result.sets[1].innerRef.every((row) => row.group !== '')).toBe(true)
    expect(result.sets[0].heavenRef).toHaveLength(12)
  })

  it('修改第一套输入后第一套评分变化，第二套空拆评分独立', () => {
    const changed = structuredClone(inputs)
    changed.sets[0].attack[0] = 600
    const r = evaluateRating(chaoguang, changed)
    expect(r.sets[0].total).toBeGreaterThan(7448)
    expect(r.sets[1].emptyTotal).toBe(6247)
  })
})

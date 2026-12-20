import { describe, expect, it } from 'vitest'

import { InnerCalcBook } from './book'
import chaoguangPack from './packs/v4.2.2.2-chaoguang.json'
import regularPack from './packs/v4.2.2.2-regular.json'
import { createDefaultInputs, evaluateRating } from './index'
import type { InnerCalcPack } from './types'

const regular = new InnerCalcBook(regularPack as unknown as InnerCalcPack)
const chaoguang = new InnerCalcBook(chaoguangPack as unknown as InnerCalcPack)

describe('武蕴灵窍计算（两套各自独立）', () => {
  it('常规版默认：第一套 0、第二套 686', () => {
    const inputs = createDefaultInputs(regular)
    const r = evaluateRating(regular, inputs)
    expect(inputs.wuyunToggles.C44).toBe('无')
    expect(inputs.wuyunToggles.C65).toBe('有')
    expect(inputs.wuyunNumbers.C68).toBe(86)
    expect(r.wuyun[0].score).toBe(0)
    expect(r.wuyun[1].score).toBe(686)
    expect(r.sets[0].wuyunScore).toBe(0)
    expect(r.sets[1].wuyunScore).toBe(686)
    expect(r.wuyun[0].damage).toHaveLength(5)
    expect(r.wuyun[0].boost).toHaveLength(8)
    expect(r.wuyun[0].damage[0].title).toBe('怒浪惊涛（纯对单）')
    expect(r.wuyun[0].damage[0].rows.map((row) => row.score)).toEqual([1583, 959, 396])
    expect(r.wuyun[0].damage[0].rows[0].label).toBe('1高1塔')
    // 数值备注（覆盖率）显示为百分比标签
    expect(r.wuyun[0].boost.find((item) => item.key === 'liuguangren')?.rows[0].label).toBe('覆盖率 90%')
    expect(r.wuyun[0].boost.find((item) => item.key === 'siwujue')?.rows.map((row) => row.label)).toEqual([
      '覆盖率 65%',
      '覆盖率 98%',
    ])
  })

  it('勾选第一套「有」只影响第一套灵窍评分（SUMIF 只统计到第 64 行）', () => {
    const on = structuredClone(createDefaultInputs(regular))
    on.wuyunToggles.C44 = '有'
    const r = evaluateRating(regular, on)
    expect(r.wuyun[0].score).toBe(1583)
    expect(r.wuyun[1].score).toBe(686)

    const off = structuredClone(on)
    off.wuyunToggles.C44 = '无'
    expect(evaluateRating(regular, off).wuyun[0].score).toBe(0)
  })

  it('潮光特供版默认：第一套灵窍评分 3000（怒浪 + 炎光），第二套 686', () => {
    const inputs = createDefaultInputs(chaoguang)
    const r = evaluateRating(chaoguang, inputs)
    expect(inputs.wuyunToggles.C44).toBe('有')
    expect(inputs.wuyunToggles.C49).toBe('有')
    expect(r.wuyun[0].score).toBe(3000)
    expect(r.wuyun[1].score).toBe(686)
    expect(r.wuyun[0].damage[0].rows[0].score).toBe(2000)
    expect(r.wuyun[0].damage[2].rows[0].score).toBe(1000)
  })

  it('消耗武蕴点影响该套增伤类期望（稀释）与自身评分，另一套不受影响', () => {
    const base = createDefaultInputs(regular)
    const baseResult = evaluateRating(regular, base)
    const baseBaizhan = baseResult.wuyun[0].boost.find((item) => item.key === 'baizhanhun')?.rows[0].score
    const baseSet2Siwu = baseResult.wuyun[1].boost.find((item) => item.key === 'siwujue')?.rows.map((r) => r.score)

    const inputs = structuredClone(base)
    inputs.wuyunNumbers.C68 = 100
    const r = evaluateRating(regular, inputs)
    const points = r.wuyun[0].boost.find((item) => item.key === 'wuyun-points')
    const baizhanhun = r.wuyun[0].boost.find((item) => item.key === 'baizhanhun')
    const siwujue = r.wuyun[0].boost.find((item) => item.key === 'siwujue')
    expect(points?.rows[0].score).toBe(1000)
    expect(baizhanhun?.rows[0].score).toBeLessThan(baseBaizhan ?? 0)
    expect(siwujue?.rows[0].score).toBeLessThan(
      baseResult.wuyun[0].boost.find((item) => item.key === 'siwujue')?.rows[0].score ?? 0,
    )
    // 第二套不受第一套武蕴点影响
    expect(r.wuyun[1].boost.find((item) => item.key === 'wuyun-points')?.rows[0].score).toBe(860)
    expect(r.wuyun[1].boost.find((item) => item.key === 'siwujue')?.rows.map((row) => row.score)).toEqual(baseSet2Siwu)
  })
})

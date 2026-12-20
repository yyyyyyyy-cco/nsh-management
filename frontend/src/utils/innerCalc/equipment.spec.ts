import { describe, expect, it } from 'vitest'

import { calculateRating, createDefaultInputs, innerCalcBooks } from './index'

const regular = innerCalcBooks.regular

describe('装备换装对比', () => {
  const inputs = createDefaultInputs(regular)
  const result = calculateRating(inputs, regular)

  it('装备库选项按部位分组', () => {
    expect(result.equipmentOptions.weapon).toEqual(['181cw', '181武器', '179武器', '181独珍', '179独珍'])
    expect(result.equipmentOptions.helmet).toEqual(['181pvp', '179pvp', '181pve', '179pve'])
    expect(result.equipmentOptions.ring1).toContain('pvp185cj')
    expect(result.equipmentOptions.ring1).toContain('181奕心')
    expect(result.equipmentOptions.necklace).toContain('181沈枯红')
    expect(result.equipmentOptions.accessory1).toContain('175公孙情')
  })

  it('默认选择与换装结果（第一套不推荐 / 第二套推荐）', () => {
    expect(inputs.equipment[0].ring2).toEqual({ old: 'pvp185cj', new: 'pvp183cj' })
    expect(inputs.equipment[1].necklace).toEqual({ old: '181pvp', new: '181沈枯红' })
    expect(result.equipment[0].recommended).toBe('不推荐')
    expect(result.equipment[0].combined).toBeLessThan(0)
    expect(result.equipment[0].outputRows).toHaveLength(8)
    expect(result.equipment[0].tankRows).toHaveLength(5)
    expect(result.equipment[1].recommended).toBe('推荐')
    expect(result.equipment[1].combined).toBeGreaterThan(0)
    expect(result.equipment[1].outputWeight).toBeCloseTo(0.65, 10)
    expect(result.equipment[1].tankWeight).toBeCloseTo(0.35, 10)
  })

  it('替换武器后结果实时变化；原套路与新套路相同则收益归零', () => {
    const changed = structuredClone(inputs)
    changed.equipment[0].weapon = { old: '181cw', new: '181独珍' }
    const r1 = calculateRating(changed, regular)
    expect(r1.equipment[0].combined).not.toBe(result.equipment[0].combined)
    expect(r1.equipment[0].recommended).toBe('不推荐')

    const same = structuredClone(inputs)
    same.equipment[0].ring2 = { old: 'pvp185cj', new: 'pvp185cj' }
    const r2 = calculateRating(same, regular)
    expect(r2.equipment[0].combined).toBe(0)
    expect(r2.equipment[0].recommended).toBe('不推荐')
    expect(r2.equipment[1].combined).toBe(result.equipment[1].combined)
  })
})

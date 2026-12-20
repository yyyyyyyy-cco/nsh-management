import { describe, expect, it } from 'vitest'

import { calculateRating, createDefaultInputs, innerCalcBooks } from './index'

const regular = innerCalcBooks.regular

describe('PVP 简略计算', () => {
  const inputs = createDefaultInputs(regular)
  const result = calculateRating(inputs, regular)

  it('默认输入与核心结果（受击方 / 攻击方 / 收益参考 / 对塔公式）', () => {
    expect(inputs.pvp).toMatchObject({
      hp: 120000,
      resist: 1750,
      defense: 7600,
      block: 809,
      critDamage: 1.5,
      duanHanMang: '有',
      qianKun: '无',
      bladeCoverage: 0.5,
      hpGain: 5500,
      resistGain: 358,
      defenseGain: 215,
      blockGain: 78,
      critDefGain: 0.12,
      blockPctGain: 0.01,
      defenseCoef: 2826,
      critCoef: 1132,
      mAtk: 5,
      mCrit: 2,
      mBreak: 4,
      aAtk: 9,
      aCrit: 4,
      aBreak: 4,
      aMastery: 4,
      aYear: 2,
    })
    expect(result.pvp.target.hp).toBeCloseTo(144146, 0)
    expect(result.pvp.target.resist).toBeCloseTo(2055, 2)
    expect(result.pvp.target.defense).toBeCloseTo(7832.75, 2)
    expect(result.pvp.attacker.attack).toBeCloseTo(6044.5417, 3)
    expect(result.pvp.attacker.crit).toBeCloseTo(4134, 0)
    expect(result.pvp.attacker.critDamage).toBeCloseTo(1.675, 6)
    expect(result.pvp.attacker.remainingAttack).toBeCloseTo(6234.5417, 3)
    expect(result.pvp.gains.map((g) => g.label)).toEqual(['气血', '会抗', '防御', '流派抵御', '会防', '%流派抵御'])
    expect(result.pvp.gains[0].gain).toBeCloseTo(0.03434, 4)
    expect(result.pvp.gains[5].gain).toBeCloseTo(0.0086505, 5)
    expect(result.pvp.formulas.map((f) => f.key)).toEqual([
      'critOnTower',
      'breakOnTower',
      'defense',
      'resist',
      'critDef',
    ])
    expect(result.pvp.formulas[0].value).toBeCloseTo(0.0058335, 5)
    expect(result.pvp.penetration.remainingDefense).toBeCloseTo(2623.75, 2)
    expect(result.pvp.penetration.critReduction).toBeCloseTo(0.0311594, 5)
  })

  it('关闭锻寒芒降低会心伤害与会抗减伤率', () => {
    const changed = structuredClone(inputs)
    changed.pvp.duanHanMang = '无'
    const r = calculateRating(changed, regular)
    expect(r.pvp.attacker.critDamage).toBeCloseTo(1.61, 6)
    expect(r.pvp.penetration.critReduction).toBeLessThan(result.pvp.penetration.critReduction)
  })

  it('修改收益参考数值会更新对应收益，不影响其他项', () => {
    const changed = structuredClone(inputs)
    changed.pvp.hpGain = 11000
    const r = calculateRating(changed, regular)
    expect(r.pvp.gains[0].gain).toBeGreaterThan(result.pvp.gains[0].gain)
    expect(r.pvp.gains[1].gain).toBeCloseTo(result.pvp.gains[1].gain, 10)
  })

  it('均值词条档位影响攻击方面板与结果', () => {
    const changed = structuredClone(inputs)
    changed.pvp.aAtk = 12
    const r = calculateRating(changed, regular)
    expect(r.pvp.attacker.attack).toBeGreaterThan(result.pvp.attacker.attack)
  })
})

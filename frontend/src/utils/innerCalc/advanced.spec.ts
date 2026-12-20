import { describe, expect, it } from 'vitest'

import { calculateRating, createDefaultInputs, innerCalcBooks } from './index'

const regular = innerCalcBooks.regular
const chaoguang = innerCalcBooks.chaoguang

describe('面板与个性化配置（高级设置）', () => {
  it('默认读取面板基准、目标哨塔与两套模型配置', () => {
    const inputs = createDefaultInputs(regular)
    expect(inputs.advanced.shared).toMatchObject({
      attack: 4100,
      mastery: 957,
      defenseBreak: 4650,
      crit: 3250,
      critDamage: 1.5,
      masteryPct: 0.022,
      tDefense: 7536,
      tDefCoef: 2830,
      tCritRes: 2637,
      tCritCoef: 1135,
      tBlock: 1540,
      woodEfficiency: 0.7,
      tankWeight: 0.35,
      refreshSkill: 0.45,
      armorReduce: 30,
      armorReduceCrit: 0.01,
      cw: '有',
      lanReduction: '有',
      towerPriest: '有',
    })
    expect(inputs.advanced.sets[0]).toMatchObject({
      shareChengYing: 0.06,
      shareChengYingEcho: 0.013,
      shareUltimate: 0.09,
      shareSkill: 0.6,
      coop: '云影濯香',
      ultimate: '清剑鸣篁',
      chenLang: '有',
      jingLuo: '灵韵',
      water: '3水',
      mate1: '龙吟',
      mate2: '沧澜',
      mate3: '潮光',
      hongyin: '鸿音',
      suwen: '素问',
      huaYing: '有',
      yuJi: '有',
      critDrug: 240,
      attackDrug: 120,
      strDrug: 24,
    })
    expect(inputs.advanced.sets[1]).toMatchObject({ coop: '云影濯香', critDrug: 120, attackDrug: 60, strDrug: 12 })
  })

  it('潮光特供版按该版表内默认（第一套伤害占比不同）', () => {
    const inputs = createDefaultInputs(chaoguang)
    expect(inputs.advanced.sets[0]).toMatchObject({
      shareChengYing: 0.08,
      shareChengYingEcho: 0.015,
      shareUltimate: 0.115,
      shareSkill: 0.32,
    })
    expect(inputs.advanced.sets[1].shareChengYing).toBe(0.06)
  })

  it('修改面板攻击会同时影响两套评分（第二套裸面板引用第一套）', () => {
    const inputs = createDefaultInputs(regular)
    const before = calculateRating(inputs, regular)
    inputs.advanced.shared.attack = 5000
    const after = calculateRating(inputs, regular)
    expect(after.sets[0].total).not.toBe(before.sets[0].total)
    expect(after.sets[1].total).not.toBe(before.sets[1].total)
  })

  it('修改伤害占比只影响对应套（第一套承影追击）', () => {
    const inputs = createDefaultInputs(regular)
    const before = calculateRating(inputs, regular)
    inputs.advanced.sets[0].shareChengYing = 0.2
    const after = calculateRating(inputs, regular)
    expect(after.sets[0].total).toBeGreaterThan(before.sets[0].total)
    expect(after.sets[1].total).toBe(before.sets[1].total)
  })

  it('关闭增益开关（花萦凌波）会降低第一套评分', () => {
    const inputs = createDefaultInputs(regular)
    const before = calculateRating(inputs, regular).sets[0].total
    inputs.advanced.sets[0].huaYing = '无'
    const after = calculateRating(inputs, regular).sets[0].total
    expect(after).toBeLessThan(before)
  })

  it('群侠 / 绝技选项来自固定数据库', () => {
    const r = calculateRating(createDefaultInputs(regular), regular)
    expect(r.lists.coop).toEqual(['云影濯香', '意贯天虹', '云阔天流', '凛夜飒雪'])
    expect(r.lists.ultimate).toEqual(['清剑鸣篁', '华灯夜游', '苍峦惊羽'])
  })
})

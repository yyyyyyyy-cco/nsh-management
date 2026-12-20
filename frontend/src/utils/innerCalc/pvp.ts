/** PVP 简略计算：面板输入、修正开关、收益参考参数与结果读取。 */
import type { InnerCalcSession } from './book'
import type { Scalar } from './values'

export const PVP_SHEET = 'pvp简略计算'

export type PvpKind = 'num' | 'pct' | 'bool'

export interface PvpFieldDef {
  key: string
  label: string
  cell: string
  kind: PvpKind
}

export type PvpInputs = Record<string, string | number>

export const PVP_TARGET_FIELDS: PvpFieldDef[] = [
  { key: 'hp', label: '最终气血', cell: 'C4', kind: 'num' },
  { key: 'resist', label: '最终会抗', cell: 'C5', kind: 'num' },
  { key: 'defense', label: '最终防御', cell: 'C7', kind: 'num' },
  { key: 'block', label: '流派抵御', cell: 'C8', kind: 'num' },
]

export const PVP_ATTACKER_FIELDS: PvpFieldDef[] = [
  { key: 'critDamage', label: '最终会心伤害', cell: 'F6', kind: 'pct' },
]

export const PVP_MODIFIER_FIELDS: PvpFieldDef[] = [
  { key: 'duanHanMang', label: '锻寒芒', cell: 'H13', kind: 'bool' },
  { key: 'qianKun', label: '乾坤一掷刃', cell: 'H16', kind: 'bool' },
  { key: 'bladeCoverage', label: '刃覆盖率', cell: 'H17', kind: 'pct' },
]

export const PVP_GAIN_FIELDS: PvpFieldDef[] = [
  { key: 'hpGain', label: '气血', cell: 'H4', kind: 'num' },
  { key: 'resistGain', label: '会抗', cell: 'H5', kind: 'num' },
  { key: 'defenseGain', label: '防御', cell: 'H6', kind: 'num' },
  { key: 'blockGain', label: '流派抵御', cell: 'H7', kind: 'num' },
  { key: 'critDefGain', label: '会防', cell: 'H8', kind: 'num' },
  { key: 'blockPctGain', label: '%流派抵御', cell: 'H9', kind: 'pct' },
  { key: 'defenseCoef', label: '防御系数', cell: 'K10', kind: 'num' },
  { key: 'critCoef', label: '会心系数', cell: 'L10', kind: 'num' },
]

export const PVP_MEAN_DEFENDER_FIELDS: PvpFieldDef[] = [
  ['mAtk', '攻击', 'B19'],
  ['mCrit', '会心', 'B20'],
  ['mBreak', '破防', 'B21'],
  ['mStr', '力量', 'B22'],
  ['mAgi', '身法', 'B23'],
  ['mMinMax', '大小攻', 'B24'],
  ['mMastery', '%流派克', 'B25'],
  ['mVit', '根骨/耐力', 'B26'],
  ['mYear', '赛年强化', 'B27'],
].map(([key, label, cell]) => ({ key, label, cell, kind: 'num' as const }))

export const PVP_MEAN_ATTACKER_FIELDS: PvpFieldDef[] = [
  ['aAtk', '攻击', 'E19'],
  ['aCrit', '会心', 'E20'],
  ['aBreak', '破防', 'E21'],
  ['aMastery', '%流派克', 'E25'],
  ['aYear', '赛年强化', 'E27'],
].map(([key, label, cell]) => ({ key, label, cell, kind: 'num' as const }))

const ALL_FIELDS: PvpFieldDef[] = [
  ...PVP_TARGET_FIELDS,
  ...PVP_ATTACKER_FIELDS,
  ...PVP_MODIFIER_FIELDS,
  ...PVP_GAIN_FIELDS,
  ...PVP_MEAN_DEFENDER_FIELDS,
  ...PVP_MEAN_ATTACKER_FIELDS,
]

const GAIN_LABELS = ['气血', '会抗', '防御', '流派抵御', '会防', '%流派抵御']

export interface PvpGainRow {
  label: string
  gain: number
}

export interface PvpResult {
  target: { hp: number; resist: number; defense: number; block: number }
  attacker: {
    attack: number
    crit: number
    critDamage: number
    defenseBreak: number
    mastery: number
    masteryPct: number
    remainingAttack: number
  }
  gains: PvpGainRow[]
  penetration: {
    remainingCrit: number
    remainingDefense: number
    oldCritRate: number
    newCritRate: number
    oldCritAmp: number
    newCritAmp: number
    critReduction: number
    oldDefReduce: number
    newDefReduce: number
    defensePierceGain: number
    oldDefPierce: number
    newDefPierce: number
  }
  formulas: Array<{ key: string; label: string; value: number }>
}

function num(v: Scalar): number {
  return typeof v === 'number' ? v : NaN
}

export function readPvpInputs(session: InnerCalcSession): PvpInputs {
  const inputs: PvpInputs = {}
  for (const field of ALL_FIELDS) {
    const value = session.get(`${PVP_SHEET}!${field.cell}`)
    if (field.kind === 'bool') {
      inputs[field.key] = typeof value === 'string' && value ? value : '无'
    } else {
      inputs[field.key] = typeof value === 'number' ? value : 0
    }
  }
  return inputs
}

export function pvpOverrides(inputs: PvpInputs): Record<string, Scalar> {
  const overrides: Record<string, Scalar> = {}
  for (const field of ALL_FIELDS) {
    const value = inputs[field.key]
    if (value !== undefined) overrides[`${PVP_SHEET}!${field.cell}`] = value
  }
  return overrides
}

export function readPvpResult(session: InnerCalcSession): PvpResult {
  const read = (a1: string): number => num(session.get(`${PVP_SHEET}!${a1}`))
  return {
    target: { hp: read('B4'), resist: read('B5'), defense: read('B7'), block: read('B8') },
    attacker: {
      attack: read('E4'),
      crit: read('E5'),
      critDamage: read('E6'),
      defenseBreak: read('E7'),
      mastery: read('E8'),
      masteryPct: read('E13'),
      remainingAttack: read('E16'),
    },
    gains: GAIN_LABELS.map((label, i) => ({ label, gain: read(`I${i + 4}`) })),
    penetration: {
      remainingCrit: read('N11'),
      remainingDefense: read('P11'),
      oldCritRate: read('N12'),
      newCritRate: read('N13'),
      oldCritAmp: read('N16'),
      newCritAmp: read('N17'),
      critReduction: read('N18'),
      oldDefReduce: read('P12'),
      newDefReduce: read('P13'),
      defensePierceGain: read('P18'),
      oldDefPierce: read('P16'),
      newDefPierce: read('P17'),
    },
    formulas: [
      { key: 'critOnTower', label: '会心（对塔）', value: read('L28') },
      { key: 'breakOnTower', label: '破防（对塔）', value: read('L30') },
      { key: 'defense', label: '防御公式', value: read('K32') },
      { key: 'resist', label: '会抗公式', value: read('K34') },
      { key: 'critDef', label: '会心防御公式', value: read('K36') },
    ],
  }
}

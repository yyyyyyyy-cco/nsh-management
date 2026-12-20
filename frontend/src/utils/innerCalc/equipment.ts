/** 装备换装对比（模型表 58-125 行）：装备库选项、默认选择、覆写与结果读取。 */
import type { InnerCalcSession } from './book'
import { SHEET_BODY, SHEET_COPY } from './layout'
import type { Scalar } from './values'

export interface EquipmentSlotDef {
  key: string
  label: string
  group: 'weapon' | 'armor' | 'jewelry'
  row: number
  libFrom: number
  libTo: number
}

export const EQUIPMENT_SLOTS: EquipmentSlotDef[] = [
  { key: 'weapon', label: '武器', group: 'weapon', row: 63, libFrom: 114, libTo: 119 },
  { key: 'helmet', label: '头盔', group: 'armor', row: 64, libFrom: 59, libTo: 64 },
  { key: 'bracer', label: '护腕', group: 'armor', row: 65, libFrom: 65, libTo: 70 },
  { key: 'glove', label: '手套', group: 'armor', row: 66, libFrom: 71, libTo: 76 },
  { key: 'cloth', label: '衣服', group: 'armor', row: 67, libFrom: 77, libTo: 82 },
  { key: 'belt', label: '腰带', group: 'armor', row: 68, libFrom: 83, libTo: 88 },
  { key: 'shoe', label: '鞋子', group: 'armor', row: 69, libFrom: 89, libTo: 94 },
  { key: 'accessory1', label: '饰品1', group: 'jewelry', row: 73, libFrom: 95, libTo: 100 },
  { key: 'accessory2', label: '饰品2', group: 'jewelry', row: 74, libFrom: 95, libTo: 100 },
  { key: 'ring1', label: '戒指1', group: 'jewelry', row: 75, libFrom: 101, libTo: 107 },
  { key: 'ring2', label: '戒指2', group: 'jewelry', row: 76, libFrom: 101, libTo: 107 },
  { key: 'necklace', label: '项链', group: 'jewelry', row: 77, libFrom: 108, libTo: 113 },
]

export interface EquipmentChoice {
  old: string
  new: string
}

export type EquipmentSetInputs = Record<string, EquipmentChoice>
export type EquipmentInputs = [EquipmentSetInputs, EquipmentSetInputs]

export interface EquipmentResult {
  recommended: string
  combined: number
  outputTotal: number
  tankTotal: number
  outputWeight: number
  tankWeight: number
  outputRows: Array<{ label: string; gain: number }>
  tankRows: Array<{ label: string; gain: number }>
}

const OUTPUT_LABELS = ['攻击', '会心', '破防', '流派克制', '%攻击', '装备增伤%', '额外增伤', '会伤']
const TANK_LABELS = ['防御', '会抗', '气血', '流派抵御', '额外减伤']
const OUTPUT_COLS = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']
const TANK_COLS = ['B', 'C', 'D', 'E', 'F']

function text(v: Scalar): string {
  return typeof v === 'string' ? v : ''
}

function num(v: Scalar): number {
  return typeof v === 'number' ? v : NaN
}

export function readEquipmentOptions(session: InnerCalcSession): Record<string, string[]> {
  const options: Record<string, string[]> = {}
  for (const slot of EQUIPMENT_SLOTS) {
    const list: string[] = []
    for (let row = slot.libFrom; row <= slot.libTo; row += 1) {
      const value = session.get(`${SHEET_BODY}!N${row}`)
      if (typeof value === 'string' && value.trim() && !list.includes(value)) list.push(value)
    }
    options[slot.key] = list
  }
  return options
}

export function readEquipmentInputs(session: InnerCalcSession): EquipmentInputs {
  return [0, 1].map((setIndex) => {
    const sheet = setIndex === 0 ? SHEET_BODY : SHEET_COPY
    const selections: EquipmentSetInputs = {}
    for (const slot of EQUIPMENT_SLOTS) {
      selections[slot.key] = {
        old: text(session.get(`${sheet}!B${slot.row}`)),
        new: text(session.get(`${sheet}!D${slot.row}`)),
      }
    }
    return selections
  }) as EquipmentInputs
}

export function equipmentOverrides(inputs: EquipmentInputs): Record<string, Scalar> {
  const overrides: Record<string, Scalar> = {}
  ;[0, 1].forEach((setIndex) => {
    const sheet = setIndex === 0 ? SHEET_BODY : SHEET_COPY
    const selections = inputs[setIndex]
    for (const slot of EQUIPMENT_SLOTS) {
      const choice = selections[slot.key]
      if (!choice) continue
      overrides[`${sheet}!B${slot.row}`] = choice.old
      overrides[`${sheet}!D${slot.row}`] = choice.new
    }
  })
  return overrides
}

export function readEquipmentResult(session: InnerCalcSession, setIndex: 0 | 1): EquipmentResult {
  const sheet = setIndex === 0 ? SHEET_BODY : SHEET_COPY
  const read = (a1: string): Scalar => session.get(`${sheet}!${a1}`)
  return {
    recommended: text(read('H90')),
    combined: num(read('H88')),
    outputTotal: num(read('B84')),
    tankTotal: num(read('B90')),
    outputWeight: num(read('G88')),
    tankWeight: num(read('G90')),
    outputRows: OUTPUT_LABELS.map((label, i) => ({ label, gain: num(read(`${OUTPUT_COLS[i]}83`)) })),
    tankRows: TANK_LABELS.map((label, i) => ({ label, gain: num(read(`${TANK_COLS[i]}89`)) })),
  }
}

/** 面板与个性化配置（高级设置）：读取表内默认、生成覆写映射。 */
import {
  SET_GROUPS,
  SHARED_GROUPS,
  type AdvancedInputs,
  type FieldValue,
  type ModelFieldDef,
} from './modelConfigLayout'
import type { InnerCalcSession } from './book'
import { SHEET_BODY, SHEET_COPY } from './layout'
import type { Scalar } from './values'

export { SET_GROUPS, SHARED_GROUPS }
export type { AdvancedInputs, FieldValue, ModelFieldDef, ModelGroupDef } from './modelConfigLayout'

const modelSheet = (setIndex: 0 | 1): string => (setIndex === 0 ? SHEET_BODY : SHEET_COPY)

function readField(session: InnerCalcSession, sheet: string, field: ModelFieldDef): FieldValue {
  const value = session.get(`${sheet}!${field.cells[0]}`)
  if (field.kind === 'bool') return typeof value === 'string' && value ? value : '无'
  if (field.kind === 'select') return typeof value === 'string' ? value : ''
  return typeof value === 'number' ? value : 0
}

export function readAdvancedInputs(session: InnerCalcSession): AdvancedInputs {
  const shared: Record<string, FieldValue> = {}
  for (const group of SHARED_GROUPS) {
    for (const field of group.fields) shared[field.key] = readField(session, SHEET_BODY, field)
  }
  const sets = ([0, 1] as const).map((setIndex) => {
    const values: Record<string, FieldValue> = {}
    for (const group of SET_GROUPS) {
      for (const field of group.fields) values[field.key] = readField(session, modelSheet(setIndex), field)
    }
    return values
  }) as [Record<string, FieldValue>, Record<string, FieldValue>]
  return { shared, sets }
}

export function advancedOverrides(inputs: AdvancedInputs): Record<string, Scalar> {
  const overrides: Record<string, Scalar> = {}
  for (const group of SHARED_GROUPS) {
    for (const field of group.fields) {
      const value = inputs.shared[field.key]
      overrides[`${SHEET_BODY}!${field.cells[0]}`] = value
      if (field.cells[1]) overrides[`${SHEET_COPY}!${field.cells[1]}`] = value
    }
  }
  inputs.sets.forEach((values, setIndex) => {
    const sheet = modelSheet(setIndex as 0 | 1)
    for (const group of SET_GROUPS) {
      for (const field of group.fields) {
        const value = values[field.key]
        if (value !== undefined) overrides[`${sheet}!${field.cells[setIndex]}`] = value
      }
    }
  })
  return overrides
}

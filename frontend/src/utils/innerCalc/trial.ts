/** 试用内功面板：按版本定位输入格并换算等价词条数值。 */
import type { InnerCalcSession } from './book'
import { AFFIX_LABELS, DEFENSE_LABELS, SHEET_RATING } from './layout'

export interface TrialInputs {
  hit: number
  attack: number
  defense: number
  resist: number
}

export type TrialFieldKey = keyof TrialInputs

export interface TrialFieldDef {
  key: TrialFieldKey
  label: string
}

export const TRIAL_FIELDS: TrialFieldDef[] = [
  { key: 'hit', label: '会心' },
  { key: 'attack', label: '大攻' },
  { key: 'defense', label: '破防' },
  { key: 'resist', label: '内外抗' },
]

export interface TrialEquivalent {
  label: string
  value: number
  target: 'attack' | 'defense'
  index: number
}

/** 常规版在评级表第 39-43 行，潮光特供版整体下移一行（第 40-44 行）；内外防单元格是「=大攻」跟随公式。 */
const TRIAL_CELLS: Record<string, Record<TrialFieldKey, string>> = {
  regular: { hit: 'W39', attack: 'W40', defense: 'W41', resist: 'W43' },
  chaoguang: { hit: 'W40', attack: 'W41', defense: 'W42', resist: 'W44' },
}

export function trialCells(variant?: string): Record<TrialFieldKey, string> {
  return TRIAL_CELLS[variant ?? 'regular'] ?? TRIAL_CELLS.regular
}

export function readTrialInputs(session: InnerCalcSession, variant?: string): TrialInputs {
  const cells = trialCells(variant)
  const read = (cell: string): number => {
    const value = session.get(`${SHEET_RATING}!${cell}`)
    return typeof value === 'number' ? value : 0
  }
  return {
    hit: read(cells.hit),
    attack: read(cells.attack),
    defense: read(cells.defense),
    resist: read(cells.resist),
  }
}

/** 等价词条：大攻/破防/会心 ×6、内外防（按大攻）/内外抗 ×12（与表内默认词条公式一致）。 */
export function trialEquivalents(inputs: TrialInputs): TrialEquivalent[] {
  return [
    { label: AFFIX_LABELS[2], value: inputs.attack * 6, target: 'attack', index: 2 },
    { label: AFFIX_LABELS[3], value: inputs.defense * 6, target: 'attack', index: 3 },
    { label: AFFIX_LABELS[5], value: inputs.hit * 6, target: 'attack', index: 5 },
    { label: DEFENSE_LABELS[2], value: inputs.attack * 12, target: 'defense', index: 2 },
    { label: DEFENSE_LABELS[7], value: inputs.resist * 12, target: 'defense', index: 7 },
  ]
}

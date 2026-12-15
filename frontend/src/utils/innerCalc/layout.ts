/** 内功评级计算器：Excel 单元格坐标映射（对应 4.2.2.1 表结构；表改版时同步调整）。 */

export const SHEET_RATING = '内功评级计算器'
export const SHEET_BODY = '计算器主体'
export const SHEET_COPY = '计算器副本'
export const SHEET_DB = '固定数据库'

export type HeavenKey = 'gold' | 'wood' | 'fire' | 'earth'

export interface SlotCells {
  name: string
  type: string
  score: string
  lingyun: string
}

export interface AffixRowCells {
  label: string
  value: string
  score: string
}

export interface SetCells {
  heaven: Record<HeavenKey, { select: string; score: string }>
  rare: SlotCells[]
  normal: SlotCells[]
  attack: AffixRowCells[]
  defense: AffixRowCells[]
  totals: Record<'inner' | 'heaven' | 'attack' | 'defense' | 'lingyun' | 'total' | 'grade', string>
  empty: Record<'inner' | 'heaven' | 'attack' | 'lingyun' | 'total' | 'grade', string>
  innerTotal: string
  lingyunTotal: string
  effect: string
  damageBoost: string
  attackTotal: string
  defenseTotal: string
  attackAvg: string
  defenseAvg: string
  wuyunScore: string
  wuyunEmptyScore: string
}

export const HEAVEN_DEFS: Array<{ key: HeavenKey; label: string; options: string[] }> = [
  { key: 'gold', label: '金周天', options: ['无', '1金', '2金', '3金'] },
  { key: 'wood', label: '木周天', options: ['无', '1木', '2木', '3木'] },
  { key: 'fire', label: '火周天', options: ['无', '1火', '2火', '3火'] },
  { key: 'earth', label: '土周天', options: ['无', '1土', '2土', '3土'] },
]

export const AFFIX_LABELS = [
  '攻击',
  '力量/气海',
  '最大+最小攻',
  '破防',
  '流派克制%',
  '会心',
  '身法',
  '根骨+耐力',
  '赛年强化',
]
export const DEFENSE_LABELS = [
  '根骨',
  '耐力',
  '内+外功防御',
  '防御',
  '流派抵御%',
  '抗会心',
  '身法',
  '抗内+外功会心',
  '气血',
]

function slots(rows: number[]): SlotCells[] {
  return rows.map((r) => ({ name: `E${r}`, type: `F${r}`, score: `G${r}`, lingyun: `H${r}` }))
}

function affixRows(rows: number[], col: 'O' | 'S', labels: string[], scoreCol: 'Q' | 'U'): AffixRowCells[] {
  return rows.map((r, i) => ({ label: labels[i], value: `${col}${r}`, score: `${scoreCol}${r}` }))
}

export const SET_CELLS: [SetCells, SetCells] = [
  {
    heaven: {
      gold: { select: 'C16', score: 'D16' },
      wood: { select: 'C17', score: 'D17' },
      fire: { select: 'C18', score: 'D18' },
      earth: { select: 'C19', score: 'D19' },
    },
    rare: slots([17, 18, 19]),
    normal: slots([21, 22, 23, 24, 25]),
    attack: affixRows([17, 18, 19, 20, 21, 22, 23, 24, 25], 'O', AFFIX_LABELS, 'Q'),
    defense: affixRows([17, 18, 19, 20, 21, 22, 23, 24, 25], 'S', DEFENSE_LABELS, 'U'),
    totals: { inner: 'P7', heaven: 'Q7', attack: 'R7', defense: 'S7', lingyun: 'T7', total: 'L7', grade: 'N7' },
    empty: { inner: 'P11', heaven: 'Q11', attack: 'R11', lingyun: 'T11', total: 'L11', grade: 'N11' },
    innerTotal: 'G26',
    lingyunTotal: 'H26',
    effect: 'J26',
    damageBoost: 'L26',
    attackTotal: 'Q26',
    defenseTotal: 'U26',
    attackAvg: 'P27',
    defenseAvg: 'T27',
    wuyunScore: 'J7',
    wuyunEmptyScore: 'J11',
  },
  {
    heaven: {
      gold: { select: 'C29', score: 'D29' },
      wood: { select: 'C30', score: 'D30' },
      fire: { select: 'C31', score: 'D31' },
      earth: { select: 'C32', score: 'D32' },
    },
    rare: slots([30, 31, 32]),
    normal: slots([34, 35, 36, 37, 38]),
    attack: affixRows([31, 32, 33, 34, 35, 36, 37, 38, 39], 'O', AFFIX_LABELS, 'Q'),
    defense: affixRows([31, 32, 33, 34, 35, 36, 37, 38, 39], 'S', DEFENSE_LABELS, 'U'),
    totals: { inner: 'P8', heaven: 'Q8', attack: 'R8', defense: 'S8', lingyun: 'T8', total: 'L8', grade: 'N8' },
    empty: { inner: 'P12', heaven: 'Q12', attack: 'R12', lingyun: 'T12', total: 'L12', grade: 'N12' },
    innerTotal: 'G39',
    lingyunTotal: 'H39',
    effect: 'J39',
    damageBoost: 'L39',
    attackTotal: 'Q40',
    defenseTotal: 'U40',
    attackAvg: 'P41',
    defenseAvg: 'T41',
    wuyunScore: 'J8',
    wuyunEmptyScore: 'J12',
  },
]

export const GRADE_ROWS = [4, 5, 6, 7, 8, 9, 10]
export const GRADE_CELLS = {
  offense: { threshold: 'U', name: 'BD', note: 'V', desc: 'Y' },
  empty: { threshold: 'W', name: 'BH', note: 'X', desc: 'Y' },
} as const

export const AFFIX_REF_ROWS = Array.from({ length: 9 }, (_, i) => ({
  name: `B${i + 4}`,
  full: `C${i + 4}`,
  gain: `D${i + 4}`,
}))
export const DEFENSE_REF_ROWS = Array.from({ length: 9 }, (_, i) => ({
  name: `F${i + 4}`,
  full: `G${i + 4}`,
  gain: `H${i + 4}`,
}))
export const AVG_GAIN_CELL = 'E7'
export const AVG_DEFENSE_GAIN_CELL = 'I7'

/** 内功收益查询（主体/副本同布局）：分类合并区段 + 行号范围。 */
export const INNER_REF_GROUPS = [
  { labelCell: 'G21', rows: [21, 22, 23, 24, 25, 26] },
  { labelCell: 'G27', rows: [27, 28, 29, 30] },
  { labelCell: 'G31', rows: [31, 32, 33] },
  { labelCell: 'G34', rows: [34, 35, 36, 37] },
  { labelCell: 'G38', rows: [38, 39, 40] },
]
export const INNER_REF_COLS = { name: 'H', share: 'I', gain: 'J', lingyun: 'K' } as const
export const HEAVEN_REF_ROWS = Array.from({ length: 12 }, (_, i) => 43 + i)
export const HEAVEN_REF_COLS = { label: 'N', value: 'O', gain: 'P' } as const

export const INPUT_CELLS = { className: '计算器主体!B3', duration: '内功评级计算器!R3', morale: '内功评级计算器!R4' }
export const LIST_CELLS = {
  classes: { sheet: SHEET_DB, col: 'A', from: 2, to: 19 },
  rare: { sheet: SHEET_DB, col: 'G', from: 2, to: 6 },
  normal: { sheet: SHEET_BODY, col: 'H', from: 26, to: 40 },
} as const

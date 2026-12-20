/** 武蕴灵窍计算参考：页面展示用结果结构与读取逻辑（两套各自一块，第 44-69 行）。 */
import type { Scalar } from './values'
import { WUYUN_SCORE_RANGE, wuyunItems, type WuyunRowDef, type WuyunItemDef } from './wuyunLayout'

export interface WuyunRowResult {
  label: string
  expected: number
  score: number
}

export interface WuyunInputResult {
  cell: string
  label: string
  kind: 'pct' | 'num'
  value: number
}

export interface WuyunItemResult {
  key: string
  title: string
  toggle: { cell: string; value: string } | null
  inputs: WuyunInputResult[]
  rows: WuyunRowResult[]
}

export interface WuyunResult {
  score: number
  damage: WuyunItemResult[]
  boost: WuyunItemResult[]
}

export type RatingCellReader = (sheet: string, a1: string) => Scalar

function num(v: Scalar): number {
  return typeof v === 'number' ? v : NaN
}

function text(v: Scalar): string {
  return typeof v === 'string' ? v : ''
}

function rowLabel(def: WuyunRowDef, read: (a1: string) => Scalar): string {
  if (def.label) return def.label
  if (!def.note) return ''
  const note = read(def.note)
  if (typeof note === 'string') return note
  // 数值备注（流光刃 / 思无绝的覆盖率）显示为「覆盖率 65%」
  return typeof note === 'number' ? `覆盖率 ${Math.round(note * 100)}%` : ''
}

function buildItem(read: (a1: string) => Scalar, def: WuyunItemDef): WuyunItemResult {
  return {
    key: def.key,
    title: text(read(def.titleCell)).replace(/\s+/g, ''),
    toggle: def.toggleCell ? { cell: def.toggleCell, value: text(read(def.toggleCell)) } : null,
    inputs: def.inputs.map((inp) => ({
      cell: inp.cell,
      label: inp.label,
      kind: inp.kind,
      value: num(read(inp.cell)),
    })),
    rows: def.rows.map((row) => ({
      label: rowLabel(row, read),
      expected: num(read(row.expected)),
      score: num(read(row.score)),
    })),
  }
}

export function readWuyun(read: RatingCellReader, ratingSheet: string, setIndex: 0 | 1): WuyunResult {
  const cell = (a1: string): Scalar => read(ratingSheet, a1)
  const { from, to, toggleCols, scoreCols } = WUYUN_SCORE_RANGE
  let score = 0
  for (let row = from; row <= to; row += 1) {
    if (text(cell(`${toggleCols[setIndex]}${row}`)) === '有') {
      const value = cell(`${scoreCols[setIndex]}${row}`)
      if (typeof value === 'number') score += value
    }
  }
  const defs = wuyunItems(setIndex)
  return {
    score,
    damage: defs.damage.map((def) => buildItem(cell, def)),
    boost: defs.boost.map((def) => buildItem(cell, def)),
  }
}

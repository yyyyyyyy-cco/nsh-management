/** 武蕴灵窍计算参考：页面展示用结果结构与读取逻辑。 */
import type { Scalar } from './values'
import { WUYUN_BOOST_ITEMS, WUYUN_DAMAGE_ITEMS, type WuyunItemDef } from './wuyunLayout'

export interface WuyunRowResult {
  label: string
  expected: number
  score: number
  emptyScore: number | null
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
  emptyScore: number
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

function buildItems(read: RatingCellReader, ratingSheet: string, defs: WuyunItemDef[]): WuyunItemResult[] {
  const cell = (ref: string): Scalar => read(ratingSheet, ref)
  return defs.map((def) => ({
    key: def.key,
    title: text(cell(def.nameCell)).replace(/\s+/g, ''),
    toggle: def.toggleCell ? { cell: def.toggleCell, value: text(cell(def.toggleCell)) } : null,
    inputs: def.inputs.map((inp) => ({
      cell: inp.cell,
      label: inp.label,
      kind: inp.kind,
      value: num(cell(inp.cell)),
    })),
    rows: def.rows.map((row) => ({
      label: row.label ?? (row.note ? text(cell(row.note)) : ''),
      expected: num(cell(row.expected)),
      score: num(cell(row.score)),
      emptyScore: row.emptyScore ? num(cell(row.emptyScore)) : null,
    })),
  }))
}

export function readWuyun(
  read: RatingCellReader,
  ratingSheet: string,
  scoreCell: string,
  emptyScoreCell: string,
): WuyunResult {
  return {
    score: num(read(ratingSheet, scoreCell)),
    emptyScore: num(read(ratingSheet, emptyScoreCell)),
    damage: buildItems(read, ratingSheet, WUYUN_DAMAGE_ITEMS),
    boost: buildItems(read, ratingSheet, WUYUN_BOOST_ITEMS),
  }
}

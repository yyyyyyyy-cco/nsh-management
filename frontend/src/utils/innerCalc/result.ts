/** 内功评级计算器：按输入重算公式图并整理页面展示用的结果结构。 */
import type { InnerCalcBook } from './book'
import {
  AFFIX_REF_ROWS,
  AVG_DEFENSE_GAIN_CELL,
  AVG_GAIN_CELL,
  DEFENSE_REF_ROWS,
  GRADE_CELLS,
  GRADE_ROWS,
  HEAVEN_DEFS,
  HEAVEN_REF_COLS,
  HEAVEN_REF_ROWS,
  SET_CELLS,
  SHEET_BODY,
  SHEET_COPY,
  SHEET_RATING,
  type HeavenKey,
} from './layout'
import { readEquipmentOptions, readEquipmentResult, type EquipmentResult } from './equipment'
import { readInnerRef, type InnerSkillRow } from './innerRef'
import { readPvpResult, type PvpResult } from './pvp'
import { buildOverrides, readLists, type RatingInputs, type RatingLists } from './rating'
import type { Scalar } from './values'
import { readWuyun, type WuyunResult } from './wuyun'

export type { InnerSkillRow } from './innerRef'

export interface HeavenRow {
  label: string
  value: number
  gain: number
}

export interface GradeBandRow {
  threshold: number
  name: string
  note: string
  desc: string
}

export interface AffixRefRow {
  name: string
  full: number
  gain: number
}

export interface EmptyBreakdown {
  inner: number
  heaven: number
  attack: number
  defense: number
  lingyun: number
}

export interface SetResult {
  total: number
  grade: string
  innerScore: number
  heavenScore: number
  attackScore: number
  defenseScore: number
  lingyunScore: number
  emptyTotal: number
  emptyGrade: string
  emptyBreakdown: EmptyBreakdown
  innerTotal: number
  lingyunTotal: number
  attackTotal: number
  defenseTotal: number
  attackAvg: number
  defenseAvg: number
  effect: number
  damageBoost: number
  slotScores: Array<{ score: number; lingyun: number }>
  heavenScores: Record<HeavenKey, number>
  attackGains: number[]
  defenseGains: number[]
  wuyunScore: number
  innerRef: InnerSkillRow[]
  heavenRef: HeavenRow[]
}

export interface RatingResult {
  sets: [SetResult, SetResult]
  affixRef: AffixRefRow[]
  defenseRef: AffixRefRow[]
  avgGain: number
  avgDefenseGain: number
  grades: { offense: GradeBandRow[]; empty: GradeBandRow[] }
  lists: RatingLists
  wuyun: [WuyunResult, WuyunResult]
  equipment: [EquipmentResult, EquipmentResult]
  equipmentOptions: Record<string, string[]>
  pvp: PvpResult
  version: string
  updatedAt: string
  variantLabel: string
}

type CellReader = (sheet: string, a1: string) => Scalar

function num(v: Scalar): number {
  return typeof v === 'number' ? v : NaN
}

function text(v: Scalar): string {
  return typeof v === 'string' ? v : ''
}

function readSet(read: CellReader, index: number, wuyunScore: number): SetResult {
  const cells = SET_CELLS[index]
  const model = index === 0 ? SHEET_BODY : SHEET_COPY
  const rating = (a1: string): Scalar => read(SHEET_RATING, a1)
  // 防御词条逐行收益为原始坦度分，合计按输出/坦度权重（W13/V13）折算后再计分
  const defenseFactor = num(rating('W13')) / num(rating('V13'))
  const heavenScores = {} as Record<HeavenKey, number>
  for (const def of HEAVEN_DEFS) heavenScores[def.key] = num(rating(cells.heaven[def.key].score))
  const { empty } = cells
  return {
    total: num(rating(cells.totals.total)),
    grade: text(rating(cells.totals.grade)),
    innerScore: num(rating(cells.totals.inner)),
    heavenScore: num(rating(cells.totals.heaven)),
    attackScore: num(rating(cells.totals.attack)),
    defenseScore: num(rating(cells.totals.defense)),
    lingyunScore: num(rating(cells.totals.lingyun)),
    emptyTotal: num(rating(empty.total)),
    emptyGrade: text(rating(empty.grade)),
    emptyBreakdown: {
      inner: num(rating(empty.inner)),
      heaven: num(rating(empty.heaven)),
      attack: num(rating(empty.attack)),
      defense: num(rating(empty.defense)),
      lingyun: num(rating(empty.lingyun)),
    },
    innerTotal: num(rating(cells.innerTotal)),
    lingyunTotal: num(rating(cells.lingyunTotal)),
    attackTotal: num(rating(cells.attackTotal)),
    defenseTotal: num(rating(cells.defenseTotal)),
    attackAvg: num(rating(cells.attackAvg)),
    defenseAvg: num(rating(cells.defenseAvg)),
    effect: num(rating(cells.effect)),
    damageBoost: num(rating(cells.damageBoost)),
    slotScores: [...cells.rare, ...cells.normal].map((slot) => ({
      score: num(rating(slot.score)),
      lingyun: num(rating(slot.lingyun)),
    })),
    heavenScores,
    attackGains: cells.attack.map((row) => num(rating(row.score))),
    defenseGains: cells.defense.map((row) => num(rating(row.score)) * defenseFactor),
    wuyunScore,
    innerRef: readInnerRef(read, model),
    heavenRef: HEAVEN_REF_ROWS.map((row) => ({
      label: text(read(model, `${HEAVEN_REF_COLS.label}${row}`)),
      value: num(read(model, `${HEAVEN_REF_COLS.value}${row}`)),
      gain: num(read(model, `${HEAVEN_REF_COLS.gain}${row}`)),
    })),
  }
}

export function evaluateRating(book: InnerCalcBook, inputs: RatingInputs): RatingResult {
  const session = book.session(buildOverrides(inputs))
  const read: CellReader = (sheet, a1) => session.get(`${sheet}!${a1}`)
  const rating = (a1: string): Scalar => read(SHEET_RATING, a1)
  const buildBands = (cfg: { threshold: string; name: string; note: string; desc: string }): GradeBandRow[] =>
    GRADE_ROWS.map((row, idx) => ({
      threshold: num(rating(`${cfg.threshold}${row}`)),
      name: text(rating(`${cfg.name}${row}`)),
      note: idx === 0 ? '' : text(rating(`${cfg.note}${row}`)),
      desc: text(rating(`${cfg.desc}${row}`)),
    }))
  const wuyun: [WuyunResult, WuyunResult] = [readWuyun(read, SHEET_RATING, 0), readWuyun(read, SHEET_RATING, 1)]
  return {
    sets: [readSet(read, 0, wuyun[0].score), readSet(read, 1, wuyun[1].score)],
    affixRef: AFFIX_REF_ROWS.map((row) => ({
      name: text(rating(row.name)),
      full: num(rating(row.full)),
      gain: num(rating(row.gain)),
    })),
    defenseRef: DEFENSE_REF_ROWS.map((row) => ({
      name: text(rating(row.name)),
      full: num(rating(row.full)),
      gain: num(rating(row.gain)),
    })),
    avgGain: num(rating(AVG_GAIN_CELL)),
    avgDefenseGain: num(rating(AVG_DEFENSE_GAIN_CELL)),
    grades: { offense: buildBands(GRADE_CELLS.offense), empty: buildBands(GRADE_CELLS.empty) },
    lists: readLists(session),
    wuyun,
    equipment: [readEquipmentResult(session, 0), readEquipmentResult(session, 1)],
    equipmentOptions: readEquipmentOptions(session),
    pvp: readPvpResult(session),
    version: book.pack.meta.version,
    updatedAt: book.pack.meta.updatedAt,
    variantLabel: book.pack.meta.variantLabel ?? '',
  }
}

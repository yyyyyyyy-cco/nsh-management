/** 内功评级计算器：输入状态、Excel 单元格覆写映射、默认值与下拉列表读取。 */
import type { InnerCalcSession } from './book'
import { HEAVEN_DEFS, INPUT_CELLS, LIST_CELLS, SET_CELLS, SHEET_RATING, type HeavenKey } from './layout'
import type { Scalar } from './values'
import { WUYUN_INPUT_CELLS, WUYUN_TOGGLE_CELLS } from './wuyunLayout'

export interface SlotInput {
  name: string
  type: string
}

export interface SetInputs {
  heaven: Record<HeavenKey, string>
  rare: SlotInput[]
  normal: SlotInput[]
  attack: number[]
  defense: number[]
}

export interface RatingInputs {
  className: string
  duration: number
  morale: number
  sets: [SetInputs, SetInputs]
  /** 武蕴灵窍开关（键为单元格地址如 C44 / K44，值 有/无） */
  wuyunToggles: Record<string, string>
  /** 武蕴灵窍数值（键为单元格地址如 D44 / C68） */
  wuyunNumbers: Record<string, number>
}

const ratingKey = (a1: string): string => `${SHEET_RATING}!${a1}`

function asText(v: Scalar): string {
  return typeof v === 'string' ? v : ''
}

function asNum(v: Scalar): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

/** 从 Excel 当前状态读取初始输入（表里已填好的周天/内功/词条数值）。 */
export function readDefaultInputs(session: InnerCalcSession): RatingInputs {
  const sets = SET_CELLS.map((cells) => {
    const heaven = {} as Record<HeavenKey, string>
    for (const def of HEAVEN_DEFS) heaven[def.key] = asText(session.get(ratingKey(cells.heaven[def.key].select)))
    const readSlots = (slotCells: typeof cells.rare): SlotInput[] =>
      slotCells.map((slot) => ({
        name: asText(session.get(ratingKey(slot.name))),
        type: asText(session.get(ratingKey(slot.type))),
      }))
    return {
      heaven,
      rare: readSlots(cells.rare),
      normal: readSlots(cells.normal),
      attack: cells.attack.map((row) => asNum(session.get(ratingKey(row.value)))),
      defense: cells.defense.map((row) => asNum(session.get(ratingKey(row.value)))),
    }
  }) as [SetInputs, SetInputs]
  const wuyunToggles: Record<string, string> = {}
  for (const cell of WUYUN_TOGGLE_CELLS) wuyunToggles[cell] = asText(session.get(ratingKey(cell)))
  const wuyunNumbers: Record<string, number> = {}
  for (const inp of WUYUN_INPUT_CELLS) wuyunNumbers[inp.cell] = asNum(session.get(ratingKey(inp.cell)))
  return {
    className: asText(session.get(INPUT_CELLS.className)),
    duration: asNum(session.get(INPUT_CELLS.duration)),
    morale: asNum(session.get(INPUT_CELLS.morale)),
    sets,
    wuyunToggles,
    wuyunNumbers,
  }
}

/** 输入状态 → 单元格覆写表（引擎按覆写值重算整张公式图）。 */
export function buildOverrides(inputs: RatingInputs): Record<string, Scalar> {
  const overrides: Record<string, Scalar> = {
    [INPUT_CELLS.className]: inputs.className,
    [INPUT_CELLS.duration]: inputs.duration,
    [INPUT_CELLS.morale]: inputs.morale,
  }
  inputs.sets.forEach((set, i) => {
    const cells = SET_CELLS[i]
    for (const def of HEAVEN_DEFS) overrides[ratingKey(cells.heaven[def.key].select)] = set.heaven[def.key]
    const writeSlots = (slotCells: typeof cells.rare, values: SlotInput[]) => {
      slotCells.forEach((slot, idx) => {
        const v = values[idx] ?? { name: '', type: '' }
        overrides[ratingKey(slot.name)] = v.name
        overrides[ratingKey(slot.type)] = v.type
      })
    }
    writeSlots(cells.rare, set.rare)
    writeSlots(cells.normal, set.normal)
    cells.attack.forEach((row, idx) => {
      overrides[ratingKey(row.value)] = set.attack[idx] ?? 0
    })
    cells.defense.forEach((row, idx) => {
      overrides[ratingKey(row.value)] = set.defense[idx] ?? 0
    })
  })
  for (const [cell, value] of Object.entries(inputs.wuyunToggles)) overrides[ratingKey(cell)] = value
  for (const [cell, value] of Object.entries(inputs.wuyunNumbers)) overrides[ratingKey(cell)] = value
  return overrides
}

/** 读取下拉列表（职业 / 稀有内功 / 普通内功），过滤空单元格。 */
export function readLists(session: InnerCalcSession): { classes: string[]; rare: string[]; normal: string[] } {
  const read = (cfg: { sheet: string; col: string; from: number; to: number }): string[] => {
    const out: string[] = []
    for (let row = cfg.from; row <= cfg.to; row += 1) {
      const v = session.get(`${cfg.sheet}!${cfg.col}${row}`)
      if (typeof v === 'string' && v.trim() !== '') out.push(v)
    }
    return out
  }
  return { classes: read(LIST_CELLS.classes), rare: read(LIST_CELLS.rare), normal: read(LIST_CELLS.normal) }
}

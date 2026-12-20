/** 武蕴灵窍计算参考（4.2.2.2）：两套各一块，第一套 B-H 列、第二套 J-P 列（整体右移 8 列）。 */
import { colToIndex, indexToCol } from './refs'

export interface WuyunInputDef {
  cell: string
  label: string
  /** 'pct' 按百分数展示与填写（底层存小数）；'num' 原样数值 */
  kind: 'pct' | 'num'
}

export interface WuyunRowDef {
  /** 静态档位名（对应行没有可用的文字备注单元格时使用） */
  label?: string
  /** 备注/档位列（F 列，第二套为 N 列）；文字则作档位名，数值则显示为覆盖率 */
  note?: string
  expected: string
  score: string
}

export interface WuyunItemDef {
  key: string
  titleCell: string
  toggleCell?: string
  inputs: WuyunInputDef[]
  rows: WuyunRowDef[]
}

interface InputSpec {
  col: string
  label: string
  kind: 'pct' | 'num'
  /** 缺省与条目名称同一行（如增伤数值都在名称行） */
  row?: number
}

interface RowSpec {
  row: number
  label?: string
  note?: boolean
}

interface ItemSpec {
  key: string
  row: number
  toggle?: boolean
  inputs: InputSpec[]
  rows: RowSpec[]
}

const WUYUN_COL_SHIFT = 8

function at(col: string, row: number, setIndex: number): string {
  return `${indexToCol(colToIndex(col) + setIndex * WUYUN_COL_SHIFT)}${row}`
}

const pct = (col: string, label: string, row?: number): InputSpec => ({ col, label, kind: 'pct', row })
const num = (col: string, label: string): InputSpec => ({ col, label, kind: 'num' })

/** 行号范围 → 逐行备注档位（读 F/N 列文字） */
function rows(from: number, to = from): RowSpec[] {
  const out: RowSpec[] = []
  for (let r = from; r <= to; r += 1) out.push({ row: r, note: true })
  return out
}

const DAMAGE_SPECS: ItemSpec[] = [
  { key: 'nulang', row: 44, toggle: true, inputs: [pct('D', '木桩占比')], rows: rows(44, 46) },
  { key: 'shijian', row: 47, toggle: true, inputs: [pct('D', '木桩占比')], rows: rows(47, 48) },
  { key: 'yanguang', row: 49, toggle: true, inputs: [pct('D', '木桩占比')], rows: rows(49, 50) },
  { key: 'zhenlongyuan', row: 51, toggle: true, inputs: [pct('D', '木桩占比')], rows: rows(51, 52) },
  { key: 'yanjia', row: 53, toggle: true, inputs: [pct('D', '木桩占比')], rows: rows(53, 54) },
]

const BOOST_SPECS: ItemSpec[] = [
  { key: 'xunying', row: 58, toggle: true, inputs: [pct('D', '增伤数值')], rows: rows(58, 60) },
  { key: 'suxue', row: 61, toggle: true, inputs: [pct('D', '增伤数值1'), pct('E', '增伤数值2')], rows: rows(61, 62) },
  { key: 'baizhanhun', row: 63, toggle: true, inputs: [pct('D', '增伤数值1'), pct('E', '增伤数值2')], rows: rows(63) },
  { key: 'liuguangren', row: 64, toggle: true, inputs: [pct('D', '增伤数值'), pct('F', '覆盖率')], rows: rows(64) },
  {
    key: 'siwujue',
    row: 65,
    toggle: true,
    inputs: [pct('D', '增伤数值1'), pct('E', '增伤数值2'), pct('F', '覆盖率1', 65), pct('F', '覆盖率2', 66)],
    rows: rows(65, 66),
  },
  { key: 'jizong', row: 67, toggle: true, inputs: [pct('D', '增伤数值1'), pct('E', '增伤数值2')], rows: rows(67) },
  { key: 'wuyun-points', row: 68, inputs: [num('C', '武蕴点')], rows: [{ row: 68, label: '每点 +0.1%' }] },
  { key: 'wuyao', row: 69, inputs: [num('C', '节点数')], rows: rows(69) },
]

function buildItem(spec: ItemSpec, setIndex: number): WuyunItemDef {
  const cell = (col: string, row: number): string => at(col, row, setIndex)
  return {
    key: spec.key,
    titleCell: cell('B', spec.row),
    toggleCell: spec.toggle ? cell('C', spec.row) : undefined,
    inputs: spec.inputs.map((inp) => ({ cell: cell(inp.col, inp.row ?? spec.row), label: inp.label, kind: inp.kind })),
    rows: spec.rows.map((row) => ({
      label: row.label,
      note: row.note ? cell('F', row.row) : undefined,
      expected: cell('G', row.row),
      score: cell('H', row.row),
    })),
  }
}

export function wuyunItems(setIndex: number): { damage: WuyunItemDef[]; boost: WuyunItemDef[] } {
  return {
    damage: DAMAGE_SPECS.map((spec) => buildItem(spec, setIndex)),
    boost: BOOST_SPECS.map((spec) => buildItem(spec, setIndex)),
  }
}

/** 灵窍评分合计范围（同表内 J7 公式 SUMIF(C44:C64,"有",H44:H64) 与第二套对应列）。 */
export const WUYUN_SCORE_RANGE = { from: 44, to: 64, toggleCols: ['C', 'K'], scoreCols: ['H', 'P'] } as const

export const WUYUN_TOGGLE_OPTIONS = ['有', '无']

const ALL_ITEMS: WuyunItemDef[] = [0, 1].flatMap((setIndex) => {
  const { damage, boost } = wuyunItems(setIndex)
  return [...damage, ...boost]
})

export const WUYUN_TOGGLE_CELLS = ALL_ITEMS.flatMap((def) => (def.toggleCell ? [def.toggleCell] : []))
export const WUYUN_INPUT_CELLS = ALL_ITEMS.flatMap((def) => def.inputs)

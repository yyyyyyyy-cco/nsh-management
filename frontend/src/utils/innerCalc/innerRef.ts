/** 内功收益查询表读取（主体/副本布局一致；分类标签在合并区的锚点位置因表而异）。 */
import { INNER_REF_COLS, INNER_REF_GROUPS } from './layout'
import type { Scalar } from './values'

export interface InnerSkillRow {
  group: string
  name: string
  share: number | string
  gain: number
  lingyun: number
}

type CellReader = (sheet: string, a1: string) => Scalar

function num(v: Scalar): number {
  return typeof v === 'number' ? v : NaN
}

function text(v: Scalar): string {
  return typeof v === 'string' ? v : ''
}

export function readInnerRef(read: CellReader, model: string): InnerSkillRow[] {
  const rows: InnerSkillRow[] = []
  for (const group of INNER_REF_GROUPS) {
    // 分类标签锚点两表可能不同（副本表土属性在 G39），取分组内首个非空标签
    let groupName = ''
    for (const row of group.rows) {
      const label = text(read(model, `${INNER_REF_COLS.group}${row}`)).replace(/\s+/g, '')
      if (label) {
        groupName = label
        break
      }
    }
    for (const row of group.rows) {
      const share = read(model, `${INNER_REF_COLS.share}${row}`)
      rows.push({
        group: groupName,
        name: text(read(model, `${INNER_REF_COLS.name}${row}`)),
        share: typeof share === 'number' ? share : text(share),
        gain: num(read(model, `${INNER_REF_COLS.gain}${row}`)),
        lingyun: num(read(model, `${INNER_REF_COLS.lingyun}${row}`)),
      })
    }
  }
  return rows
}

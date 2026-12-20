/** 内功评级计算器：公式图数据包与 AST 类型定义。 */

export interface CellPos {
  /** 行号（1 起始） */
  row: number
  /** 列号（0 起始，A=0） */
  col: number
}

export type Node =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'err'; v: string }
  | { t: 'missing' }
  | { t: 'ref'; sheet?: string; start: CellPos; end?: CellPos }
  | { t: 'name'; name: string }
  | { t: 'call'; name: string; args: Node[] }
  | { t: 'unary'; op: '+' | '-' | '%'; arg: Node }
  | { t: 'binary'; op: string; left: Node; right: Node }

export interface InnerCalcPackMeta {
  version: string
  updatedAt: string
  title: string
  sourceFile: string
  /** 版本分支键（regular / chaoguang）与展示名（常规版 / 潮光特供版） */
  variant?: string
  variantLabel?: string
}

export interface InnerCalcPack {
  meta: InnerCalcPackMeta
  /** 名称管理器中的 LAMBDA 定义（公式原文，无前导 =） */
  names: Record<string, string>
  /** 单元格图表：键为 "工作表!A1"，公式以 "=" 开头，其余为常量 */
  cells: Record<string, string | number | boolean>
}

export interface NamedLambda {
  params: string[]
  body: Node
}

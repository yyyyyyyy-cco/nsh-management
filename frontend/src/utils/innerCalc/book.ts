/** 公式图工作簿：按单元格键惰性求值（带缓存与覆盖值），支持按输入项覆写后重算。 */
import { evaluateNode, type EvalContext } from './evaluator'
import { parseFormula } from './parser'
import { formatA1, splitKey } from './refs'
import type { InnerCalcPack, NamedLambda, Node } from './types'
import { ERR, ExcelError, scalarize, type Scalar } from './values'

const astCache = new Map<string, Node>()

function cachedAst(formula: string): Node {
  let ast = astCache.get(formula)
  if (!ast) {
    ast = parseFormula(formula)
    astCache.set(formula, ast)
  }
  return ast
}

export class InnerCalcBook {
  private lambdas = new Map<string, NamedLambda | null>()

  constructor(readonly pack: InnerCalcPack) {}

  getLambda(name: string): NamedLambda | null {
    if (this.lambdas.has(name)) return this.lambdas.get(name) ?? null
    const raw = this.pack.names[name]
    let lambda: NamedLambda | null = null
    if (raw) {
      const ast = cachedAst('=' + raw.replace(/^=+/, ''))
      if (ast.t === 'call' && ast.name.toUpperCase() === 'LAMBDA' && ast.args.length > 0) {
        const params = ast.args.slice(0, -1).map((arg) => (arg.t === 'name' ? arg.name : ''))
        lambda = { params, body: ast.args[ast.args.length - 1] }
      }
    }
    this.lambdas.set(name, lambda)
    return lambda
  }

  session(overrides: Record<string, Scalar> = {}): InnerCalcSession {
    return new InnerCalcSession(this, overrides)
  }
}

export class InnerCalcSession {
  private memo = new Map<string, Scalar>()
  private visiting = new Set<string>()

  constructor(
    private readonly book: InnerCalcBook,
    private readonly overrides: Record<string, Scalar>,
  ) {}

  get(key: string): Scalar {
    const pos = splitKey(key)
    return this.cell(pos.sheet, pos.row, pos.col)
  }

  cell(sheet: string, row: number, col: number): Scalar {
    const key = `${sheet}!${formatA1(row, col)}`
    if (Object.prototype.hasOwnProperty.call(this.overrides, key)) return this.overrides[key] ?? null
    const cached = this.memo.get(key)
    if (cached !== undefined) return cached
    if (this.visiting.has(key)) return ERR.ref()
    this.visiting.add(key)
    let value: Scalar = null
    try {
      const raw = this.book.pack.cells[key]
      if (raw === undefined) {
        // Excel 语义：公式直接引用空单元格得 0
        value = 0
      } else if (typeof raw === 'string' && raw.startsWith('=')) {
        const ctx: EvalContext = {
          sheet,
          getCell: (s, r, c) => this.cell(s, r, c),
          getLambda: (n) => this.book.getLambda(n),
        }
        value = scalarize(evaluateNode(cachedAst(raw), ctx))
      } else {
        value = raw
      }
    } catch (error) {
      value = new ExcelError(error instanceof Error ? `#ERR:${error.message}` : '#ERR')
    }
    this.visiting.delete(key)
    this.memo.set(key, value)
    return value
  }
}

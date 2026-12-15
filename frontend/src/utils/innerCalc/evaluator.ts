/** AST 求值器：标量/矩阵运算、惰性 IF/IFERROR/IFS、LAMBDA 名称调用。 */
import { BUILTINS } from './builtins'
import type { NamedLambda, Node } from './types'
import {
  ERR,
  ExcelError,
  isError,
  isMatrix,
  scalarCompare,
  scalarEquals,
  scalarize,
  toNumber,
  type Matrix,
  type Scalar,
  type Value,
} from './values'

export interface EvalContext {
  sheet: string
  getCell: (sheet: string, row: number, col: number) => Scalar
  getLambda: (name: string) => NamedLambda | null
  params?: Map<string, Scalar>
}

type CallNode = Extract<Node, { t: 'call' }>

function truthy(v: Value): boolean | ExcelError {
  if (isMatrix(v)) return truthy(v[0]?.[0] ?? null)
  if (isError(v)) return v
  if (v === null) return false
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v !== 0
  return ERR.value()
}

function arith(op: string, a: Scalar, b: Scalar): Scalar {
  if (isError(a)) return a
  if (isError(b)) return b
  const x = toNumber(a)
  if (isError(x)) return x
  const y = toNumber(b)
  if (isError(y)) return y
  if (op === '+') return x + y
  if (op === '-') return x - y
  if (op === '*') return x * y
  if (op === '/') return y === 0 ? ERR.div0() : x / y
  return ERR.value()
}

function binaryScalar(op: string, a: Scalar, b: Scalar): Scalar {
  if (op === '=' || op === '<>') {
    if (isError(a)) return a
    if (isError(b)) return b
    const eq = scalarEquals(a, b)
    return op === '=' ? eq : !eq
  }
  if (op === '+' || op === '-' || op === '*' || op === '/') return arith(op, a, b)
  return scalarCompare(a, b, op as '<' | '>' | '<=' | '>=')
}

function elementwise(a: Value, b: Value, fn: (x: Scalar, y: Scalar) => Scalar): Value {
  if (!isMatrix(a) && !isMatrix(b)) return fn(a, b)
  const am = isMatrix(a) ? a : null
  const bm = isMatrix(b) ? b : null
  const rows = am ? am.length : (bm as Matrix).length
  const cols = am ? (am[0]?.length ?? 0) : ((bm as Matrix)[0]?.length ?? 0)
  const out: Matrix = []
  for (let r = 0; r < rows; r += 1) {
    const row: Scalar[] = []
    for (let c = 0; c < cols; c += 1) {
      const x = am ? (am[r]?.[c] ?? null) : (a as Scalar)
      const y = bm ? (bm[r]?.[c] ?? null) : (b as Scalar)
      row.push(fn(x, y))
    }
    out.push(row)
  }
  return out
}

function unary(op: '+' | '-' | '%', v: Value): Value {
  const apply = (x: Scalar): Scalar => {
    if (isError(x)) return x
    const n = toNumber(x)
    if (isError(n)) return n
    return op === '-' ? -n : op === '%' ? n / 100 : n
  }
  return isMatrix(v) ? v.map((row) => row.map(apply)) : apply(v)
}

export function evaluateNode(node: Node, ctx: EvalContext): Value {
  switch (node.t) {
    case 'num':
      return node.v
    case 'str':
      return node.v
    case 'bool':
      return node.v
    case 'err':
      return new ExcelError(node.v)
    case 'missing':
      return null
    case 'name':
      if (ctx.params && ctx.params.has(node.name)) return ctx.params.get(node.name) ?? null
      return ERR.name()
    case 'ref': {
      const sheet = node.sheet ?? ctx.sheet
      if (!node.end) return ctx.getCell(sheet, node.start.row, node.start.col)
      const r1 = Math.min(node.start.row, node.end.row)
      const r2 = Math.max(node.start.row, node.end.row)
      const c1 = Math.min(node.start.col, node.end.col)
      const c2 = Math.max(node.start.col, node.end.col)
      const rows: Matrix = []
      for (let r = r1; r <= r2; r += 1) {
        const row: Scalar[] = []
        for (let c = c1; c <= c2; c += 1) row.push(ctx.getCell(sheet, r, c))
        rows.push(row)
      }
      return rows
    }
    case 'unary':
      return unary(node.op, evaluateNode(node.arg, ctx))
    case 'binary': {
      const left = evaluateNode(node.left, ctx)
      const right = evaluateNode(node.right, ctx)
      return elementwise(left, right, (a, b) => binaryScalar(node.op, a, b))
    }
    case 'call':
      return evaluateCall(node, ctx)
  }
}

function evaluateCall(node: CallNode, ctx: EvalContext): Value {
  const name = node.name.toUpperCase()
  if (name === 'IF') return callIf(node.args, ctx)
  if (name === 'IFERROR') return callIfError(node.args, ctx)
  if (name === 'IFS') return callIfs(node.args, ctx)
  if (name === 'LAMBDA') return ERR.value()
  const builtin = BUILTINS[name]
  if (builtin) {
    const args: Value[] = node.args.map((arg) => (arg.t === 'missing' ? null : evaluateNode(arg, ctx)))
    return builtin(args)
  }
  const lambda = ctx.getLambda(node.name) ?? ctx.getLambda(node.name.toUpperCase())
  if (lambda) {
    const params = new Map<string, Scalar>()
    lambda.params.forEach((p, i) => {
      const argNode = node.args[i]
      const v = argNode && argNode.t !== 'missing' ? evaluateNode(argNode, ctx) : null
      params.set(p, scalarize(v))
    })
    return evaluateNode(lambda.body, { sheet: ctx.sheet, getCell: ctx.getCell, getLambda: ctx.getLambda, params })
  }
  return ERR.name()
}

function callIf(args: Node[], ctx: EvalContext): Value {
  const cond = truthy(evaluateNode(args[0] ?? { t: 'missing' }, ctx))
  if (isError(cond)) return cond
  if (cond) return args[1] && args[1].t !== 'missing' ? evaluateNode(args[1], ctx) : null
  return args[2] && args[2].t !== 'missing' ? evaluateNode(args[2], ctx) : false
}

function callIfError(args: Node[], ctx: EvalContext): Value {
  const v = args[0] && args[0].t !== 'missing' ? evaluateNode(args[0], ctx) : null
  if (isError(v)) return args[1] && args[1].t !== 'missing' ? evaluateNode(args[1], ctx) : null
  return v
}

function callIfs(args: Node[], ctx: EvalContext): Value {
  for (let i = 0; i + 1 < args.length; i += 2) {
    const cond = truthy(evaluateNode(args[i], ctx))
    if (isError(cond)) return cond
    if (cond) {
      const valNode = args[i + 1]
      return valNode.t === 'missing' ? 0 : evaluateNode(valNode, ctx)
    }
  }
  return ERR.na()
}

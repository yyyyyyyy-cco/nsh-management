/** Excel 值模型：标量 / 错误值 / 区域矩阵，以及数值与比较辅助函数。 */

export class ExcelError {
  constructor(readonly code: string) {}
  toString(): string {
    return this.code
  }
}

export type Scalar = number | string | boolean | null | ExcelError
export type Matrix = Scalar[][]
export type Value = Scalar | Matrix

export const ERR = {
  div0: () => new ExcelError('#DIV/0!'),
  na: () => new ExcelError('#N/A'),
  value: () => new ExcelError('#VALUE!'),
  ref: () => new ExcelError('#REF!'),
  num: () => new ExcelError('#NUM!'),
  name: () => new ExcelError('#NAME?'),
}

export function isError(v: unknown): v is ExcelError {
  return v instanceof ExcelError
}

export function isMatrix(v: Value): v is Matrix {
  return Array.isArray(v)
}

export function scalarize(v: Value): Scalar {
  if (!isMatrix(v)) return v
  if (v.length === 1 && (v[0]?.length ?? 0) === 1) return v[0][0] ?? null
  return ERR.value()
}

export function toNumber(v: Scalar): number | ExcelError {
  if (isError(v)) return v
  if (v === null) return 0
  if (typeof v === 'number') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  const s = v.trim()
  if (s === '') return ERR.value()
  const n = Number(s)
  return Number.isNaN(n) ? ERR.value() : n
}

/** Excel '=' 比较：字符串不区分大小写；空单元格视作 0 / ""。 */
export function scalarEquals(a: Scalar, b: Scalar): boolean {
  if (isError(a) || isError(b)) return false
  let x: Scalar = a
  let y: Scalar = b
  if (x === null) x = typeof y === 'string' ? '' : 0
  if (y === null) y = typeof x === 'string' ? '' : 0
  if (typeof x === 'string' && typeof y === 'string') return x.toLowerCase() === y.toLowerCase()
  if (typeof x === 'number' && typeof y === 'number') return x === y
  if (typeof x === 'boolean' && typeof y === 'boolean') return x === y
  return false
}

export function scalarCompare(a: Scalar, b: Scalar, op: '<' | '>' | '<=' | '>='): boolean | ExcelError {
  if (isError(a)) return a
  if (isError(b)) return b
  if (typeof a === 'string' && typeof b === 'string') {
    const x = a.toLowerCase()
    const y = b.toLowerCase()
    return op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y
  }
  const x = toNumber(a)
  if (isError(x)) return x
  const y = toNumber(b)
  if (isError(y)) return y
  return op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y
}

/** Excel ROUND：按十进制四舍五入（远离零），规避二进制浮点尾差（如 2.675 → 2.68）。 */
export function excelRound(value: number, digits: number): number {
  if (!Number.isFinite(value)) return value
  const d = Math.trunc(digits)
  const abs = Math.abs(value)
  const text = String(abs)
  const shifted = /[eE]/.test(text) ? abs * 10 ** d : Number(`${text}e${d}`)
  const result = Math.round(shifted) / 10 ** d
  return value < 0 ? -result : result
}

/** 内置函数：仅实现数据包公式实际用到的 SUM/AVERAGE/MAX/ROUND/EXP/LN/VLOOKUP/XLOOKUP/COUNTIF。 */
import {
  ERR,
  excelRound,
  isError,
  isMatrix,
  scalarEquals,
  scalarize,
  toNumber,
  type ExcelError,
  type Matrix,
  type Scalar,
  type Value,
} from './values'

export type Builtin = (args: Value[]) => Scalar

function flatten(args: Value[]): Scalar[] {
  const out: Scalar[] = []
  for (const arg of args) {
    if (isMatrix(arg)) {
      for (const row of arg) for (const cell of row) out.push(cell)
    } else {
      out.push(arg)
    }
  }
  return out
}

function numbersOnly(args: Value[]): number[] | ExcelError {
  const nums: number[] = []
  for (const v of flatten(args)) {
    if (isError(v)) return v
    if (typeof v === 'number') nums.push(v)
  }
  return nums
}

function toRows(value: Value): Matrix {
  return isMatrix(value) ? value : [[value]]
}

function argScalar(args: Value[], index: number): Scalar {
  const v = args[index]
  if (v === undefined) return null
  return isMatrix(v) ? scalarize(v) : v
}

const SUM: Builtin = (args) => {
  const nums = numbersOnly(args)
  if (isError(nums)) return nums
  return nums.reduce((a, b) => a + b, 0)
}

const AVERAGE: Builtin = (args) => {
  const nums = numbersOnly(args)
  if (isError(nums)) return nums
  if (nums.length === 0) return ERR.div0()
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

const MAX: Builtin = (args) => {
  const nums = numbersOnly(args)
  if (isError(nums)) return nums
  return nums.length ? nums.reduce((a, b) => (b > a ? b : a)) : 0
}

const ROUND: Builtin = (args) => {
  const x = toNumber(argScalar(args, 0))
  if (isError(x)) return x
  const d = toNumber(argScalar(args, 1))
  if (isError(d)) return d
  return excelRound(x, d)
}

const EXP: Builtin = (args) => {
  const x = toNumber(argScalar(args, 0))
  return isError(x) ? x : Math.exp(x)
}

const LN: Builtin = (args) => {
  const x = toNumber(argScalar(args, 0))
  if (isError(x)) return x
  return x > 0 ? Math.log(x) : ERR.num()
}

const VLOOKUP: Builtin = (args) => {
  const lookup = argScalar(args, 0)
  if (isError(lookup)) return lookup
  const rows = toRows(args[1] ?? null)
  const idx = toNumber(argScalar(args, 2))
  if (isError(idx)) return idx
  let approx = true
  const approxArg = args[3]
  if (approxArg !== undefined && approxArg !== null) {
    const flag = toNumber(argScalar(args, 3))
    if (isError(flag)) return flag
    approx = flag !== 0
  }
  const width = rows.reduce((w, row) => Math.max(w, row.length), 0)
  if (idx < 1 || idx > width) return ERR.ref()
  let found = -1
  if (!approx) {
    for (let i = 0; i < rows.length; i += 1) {
      if (scalarEquals(rows[i]?.[0] ?? null, lookup)) {
        found = i
        break
      }
    }
  } else {
    const key = toNumber(lookup)
    // Excel 近似匹配遇到文本键（如 "/"）在数值列中查无结果得 #N/A
    if (isError(key)) return ERR.na()
    for (let i = 0; i < rows.length; i += 1) {
      const cell = rows[i]?.[0] ?? null
      if (typeof cell === 'number' && cell <= key) found = i
    }
  }
  if (found < 0) return ERR.na()
  return rows[found]?.[idx - 1] ?? null
}

const XLOOKUP: Builtin = (args) => {
  const lookup = argScalar(args, 0)
  if (isError(lookup)) return lookup
  const lookupCells = flatten([args[1] ?? null])
  const returnCells = flatten([args[2] ?? null])
  const idx = lookupCells.findIndex((v) => scalarEquals(v, lookup))
  if (idx < 0) return args.length >= 4 ? (args[3] as Scalar) : ERR.na()
  return returnCells[idx] ?? null
}

const COUNTIF: Builtin = (args) => {
  const criteria = argScalar(args, 1)
  if (isError(criteria)) return criteria
  let count = 0
  for (const v of flatten([args[0] ?? null])) {
    if (isError(v)) continue
    if (scalarEquals(v, criteria)) count += 1
  }
  return count
}

const SUMIF: Builtin = (args) => {
  const criteria = argScalar(args, 1)
  if (isError(criteria)) return criteria
  const range = flatten([args[0] ?? null])
  const sumRange = args.length >= 3 ? flatten([args[2] ?? null]) : range
  let total = 0
  for (let i = 0; i < range.length; i += 1) {
    const cell = range[i] ?? null
    if (isError(cell)) continue
    if (!scalarEquals(cell, criteria)) continue
    const value = sumRange[i] ?? null
    if (isError(value)) return value
    if (typeof value === 'number') total += value
  }
  return total
}

export const BUILTINS: Record<string, Builtin> = {
  SUM,
  AVERAGE,
  MAX,
  ROUND,
  EXP,
  LN,
  VLOOKUP,
  XLOOKUP,
  COUNTIF,
  SUMIF,
}

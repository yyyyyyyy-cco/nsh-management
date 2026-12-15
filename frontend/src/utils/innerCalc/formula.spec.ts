import { describe, expect, it } from 'vitest'

import { evaluateNode, type EvalContext } from './evaluator'
import { parseFormula } from './parser'
import { excelRound, isError, scalarize, type Scalar } from './values'

const table: Record<string, Scalar> = { A1: 'a', B1: 1, A2: 'b', B2: 2, C1: 10, C2: 20, C3: 30 }

const ctx: EvalContext = {
  sheet: 'S',
  getCell: (_sheet, row, col) => table[`${'ABCDEF'[col]}${row}`] ?? null,
  getLambda: () => null,
}

function ev(src: string): Scalar {
  return scalarize(evaluateNode(parseFormula(src), ctx))
}

describe('Excel 公式迷你求值器', () => {
  it('四则运算、优先级、百分比与一元负号', () => {
    expect(ev('=1+2*3')).toBe(7)
    expect(ev('=(1+2)*3')).toBe(9)
    expect(ev('=-2+10')).toBe(8)
    expect(ev('=50%*8')).toBe(4)
    expect(ev('=10/4')).toBe(2.5)
    expect(isError(ev('=1/0'))).toBe(true)
  })

  it('ROUND 按十进制四舍五入（远离零）', () => {
    expect(excelRound(2.675, 2)).toBe(2.68)
    expect(excelRound(1.005, 2)).toBe(1.01)
    expect(excelRound(-2.5, 0)).toBe(-3)
    expect(excelRound(7362.4, 0)).toBe(7362)
    expect(ev('=ROUND(2.675,2)')).toBe(2.68)
  })

  it('IF / IFERROR / IFS（含空参数位返回 0）', () => {
    expect(ev('=IF(2>1,"y","n")')).toBe('y')
    expect(ev('=IFERROR(1/0,5)')).toBe(5)
    expect(ev('=IFERROR(2,5)')).toBe(2)
    expect(ev('=IFS(1=2,"a",2=2,)')).toBe(0)
    expect(ev('=IFS(1=3,"a")')).toMatchObject({ code: '#N/A' })
    expect(ev('="普通"="普通"')).toBe(true)
  })

  it('SUM / AVERAGE / MAX / EXP / LN', () => {
    expect(ev('=SUM(1,2,3)')).toBe(6)
    expect(ev('=SUM(B1:B2)')).toBe(3)
    expect(ev('=AVERAGE(2,4,6)')).toBe(4)
    expect(ev('=MAX(-1,5,2)')).toBe(5)
    expect(ev('=EXP(0)')).toBe(1)
    expect(ev('=LN(1)')).toBe(0)
    expect(isError(ev('=LN(0)'))).toBe(true)
  })

  it('VLOOKUP 精确/近似与未命中', () => {
    expect(ev('=VLOOKUP("b",A1:B2,2,0)')).toBe(2)
    expect(ev('=VLOOKUP("c",A1:B2,2,0)')).toMatchObject({ code: '#N/A' })
    expect(ev('=VLOOKUP(25,C1:C3,1,TRUE)')).toBe(20)
    expect(ev('=VLOOKUP(30,C1:C3,1,TRUE)')).toBe(30)
    expect(ev('=VLOOKUP(5,C1:C3,1,TRUE)')).toMatchObject({ code: '#N/A' })
  })

  it('XLOOKUP / COUNTIF', () => {
    expect(ev('=XLOOKUP("b",A1:A2,B1:B2,0)')).toBe(2)
    expect(ev('=XLOOKUP("z",A1:A2,B1:B2,0)')).toBe(0)
    expect(ev('=XLOOKUP("z",A1:A2,B1:B2,99)')).toBe(99)
    expect(ev('=COUNTIF(A1:A2,"a")')).toBe(1)
  })
})

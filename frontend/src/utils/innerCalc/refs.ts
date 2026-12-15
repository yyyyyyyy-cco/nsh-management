/** A1 单元格坐标与 "工作表!A1" 键的解析/格式化。 */
import type { CellPos } from './types'

export function colToIndex(letters: string): number {
  let n = 0
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

export function indexToCol(index: number): string {
  let n = index + 1
  let out = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

export function parseA1(ref: string): CellPos {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(ref.trim())
  if (!m) throw new Error(`无效单元格引用: ${ref}`)
  return { col: colToIndex(m[1]), row: Number(m[2]) }
}

export function formatA1(row: number, col: number): string {
  return `${indexToCol(col)}${row}`
}

export function splitKey(key: string): { sheet: string; row: number; col: number } {
  const i = key.lastIndexOf('!')
  if (i < 0) throw new Error(`无效单元格键: ${key}`)
  const pos = parseA1(key.slice(i + 1))
  return { sheet: key.slice(0, i), ...pos }
}

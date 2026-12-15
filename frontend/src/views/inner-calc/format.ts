/** 内功评级页数字格式化（NaN 表示公式错误或未计算，统一显示 —）。 */

export function fmtScore(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function fmtPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function fmtShare(value: number | string): string {
  return typeof value === 'number' ? fmtPercent(value) : value || '—'
}

export function fmtNum(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(4)))
}

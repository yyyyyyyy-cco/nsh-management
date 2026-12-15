/** Excel 公式词法分析（仅覆盖数据包实际使用的语法子集：数字/字符串/引用/标识符/运算符）。 */

export type Token =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'ref'; sheet?: string; a: string; b?: string }
  | { k: 'ident'; v: string }
  | { k: 'op'; v: string }
  | { k: 'err'; v: string }
  | { k: '(' }
  | { k: ')' }
  | { k: ',' }

const SHEET_REF = /^([\u4e00-\u9fffA-Za-z_][\u4e00-\u9fff\w]*)!(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?/
const CELL_REF = /^(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?/
const IDENT = /^[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_.\u4e00-\u9fff]*/
const NUM = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/
const ERR_LITERAL = /^#[A-Z0-9/?!]+/

export function tokenize(src: string): Token[] {
  const s = src.replace(/^=+/, '')
  const out: Token[] = []
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '"') {
      let j = i + 1
      let buf = ''
      while (j < s.length) {
        if (s[j] === '"') {
          if (s[j + 1] === '"') {
            buf += '"'
            j += 2
            continue
          }
          break
        }
        buf += s[j]
        j += 1
      }
      out.push({ k: 'str', v: buf })
      i = j + 1
      continue
    }
    if (ch === '#') {
      const m = ERR_LITERAL.exec(s.slice(i))
      if (!m) throw new Error(`无法解析错误字面量: ${s.slice(i, i + 12)}`)
      out.push({ k: 'err', v: m[0] })
      i += m[0].length
      continue
    }
    if (ch === '$' || /[A-Za-z_\u4e00-\u9fff]/.test(ch)) {
      const rest = s.slice(i)
      const sm = SHEET_REF.exec(rest)
      if (sm) {
        out.push({ k: 'ref', sheet: sm[1], a: sm[2], b: sm[3] })
        i += sm[0].length
        continue
      }
      const cm = CELL_REF.exec(rest)
      if (cm && !/[A-Za-z0-9_.]/.test(rest[cm[0].length] ?? '')) {
        out.push({ k: 'ref', a: cm[1], b: cm[2] })
        i += cm[0].length
        continue
      }
      const im = IDENT.exec(rest)
      if (!im) throw new Error(`无法解析公式片段: ${rest.slice(0, 16)}`)
      out.push({ k: 'ident', v: im[0] })
      i += im[0].length
      continue
    }
    if (/[0-9.]/.test(ch)) {
      const m = NUM.exec(s.slice(i))
      if (!m) throw new Error(`无法解析数字: ${s.slice(i, i + 12)}`)
      out.push({ k: 'num', v: Number(m[0]) })
      i += m[0].length
      continue
    }
    const two = s.slice(i, i + 2)
    if (two === '<=' || two === '>=' || two === '<>') {
      out.push({ k: 'op', v: two })
      i += 2
      continue
    }
    if ('+-*/^&=<>%'.includes(ch)) {
      out.push({ k: 'op', v: ch })
      i += 1
      continue
    }
    if (ch === '(' || ch === ')' || ch === ',') {
      out.push({ k: ch })
      i += 1
      continue
    }
    throw new Error(`无法识别的字符: ${ch}`)
  }
  return out
}

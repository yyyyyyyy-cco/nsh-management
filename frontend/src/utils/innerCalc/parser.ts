/** 递归下降解析 Excel 公式为 AST（支持空参数位，如 IFS(..., "无",)）。 */
import { tokenize, type Token } from './lexer'
import { parseA1 } from './refs'
import type { Node } from './types'

const CMP_OPS = new Set(['=', '<>', '<', '>', '<=', '>='])

export function parseFormula(src: string): Node {
  const tokens = tokenize(src)
  let pos = 0

  const peek = (): Token | undefined => tokens[pos]
  const next = (): Token | undefined => tokens[pos++]

  function parseExpr(): Node {
    return parseCompare()
  }

  function parseCompare(): Node {
    let left = parseAdd()
    for (;;) {
      const tok = peek()
      if (!tok || tok.k !== 'op' || !CMP_OPS.has(tok.v)) return left
      next()
      left = { t: 'binary', op: tok.v, left, right: parseAdd() }
    }
  }

  function parseAdd(): Node {
    let left = parseMul()
    for (;;) {
      const tok = peek()
      if (!tok || tok.k !== 'op' || (tok.v !== '+' && tok.v !== '-')) return left
      next()
      left = { t: 'binary', op: tok.v, left, right: parseMul() }
    }
  }

  function parseMul(): Node {
    let left = parseUnary()
    for (;;) {
      const tok = peek()
      if (!tok || tok.k !== 'op' || (tok.v !== '*' && tok.v !== '/')) return left
      next()
      left = { t: 'binary', op: tok.v, left, right: parseUnary() }
    }
  }

  function parseUnary(): Node {
    const tok = peek()
    if (tok && tok.k === 'op' && (tok.v === '+' || tok.v === '-')) {
      next()
      return { t: 'unary', op: tok.v, arg: parseUnary() }
    }
    return parsePostfix()
  }

  function parsePostfix(): Node {
    let node = parsePrimary()
    for (;;) {
      const tok = peek()
      if (!tok || tok.k !== 'op' || tok.v !== '%') return node
      next()
      node = { t: 'unary', op: '%', arg: node }
    }
  }

  function parseCallArgs(): Node[] {
    const args: Node[] = []
    if (peek()?.k === ')') {
      next()
      return args
    }
    for (;;) {
      if (peek()?.k === ',') {
        args.push({ t: 'missing' })
        next()
        continue
      }
      if (peek()?.k === ')') {
        args.push({ t: 'missing' })
        next()
        return args
      }
      args.push(parseExpr())
      const sep = next()
      if (!sep) throw new Error('函数调用缺少右括号')
      if (sep.k === ')') return args
      if (sep.k !== ',') throw new Error(`函数参数分隔符异常: ${JSON.stringify(sep)}`)
    }
  }

  function parsePrimary(): Node {
    const tok = next()
    if (!tok) throw new Error('公式意外结束')
    switch (tok.k) {
      case 'num':
        return { t: 'num', v: tok.v }
      case 'str':
        return { t: 'str', v: tok.v }
      case 'err':
        return { t: 'err', v: tok.v }
      case 'ref': {
        const start = parseA1(tok.a)
        const end = tok.b ? parseA1(tok.b) : undefined
        return { t: 'ref', sheet: tok.sheet, start, end }
      }
      case 'ident': {
        const upper = tok.v.toUpperCase()
        if (upper === 'TRUE') return { t: 'bool', v: true }
        if (upper === 'FALSE') return { t: 'bool', v: false }
        if (peek()?.k === '(') {
          next()
          return { t: 'call', name: tok.v.replace(/^_xlfn\./i, ''), args: parseCallArgs() }
        }
        return { t: 'name', name: tok.v }
      }
      case '(': {
        const expr = parseExpr()
        const close = next()
        if (!close || close.k !== ')') throw new Error('括号不匹配')
        return expr
      }
      default:
        throw new Error(`无法解析的标记: ${JSON.stringify(tok)}`)
    }
  }

  const ast = parseExpr()
  if (pos !== tokens.length) throw new Error(`公式存在多余内容: ${JSON.stringify(tokens[pos])}`)
  return ast
}

/** 内功评级计算器对外入口：两版数据包（常规版 / 潮光特供版）+ 公式引擎 + 评级门面。 */
import { InnerCalcBook } from './book'
import chaoguangPack from './packs/v4.2.2.2-chaoguang.json'
import regularPack from './packs/v4.2.2.2-regular.json'
import { readDefaultInputs, type RatingInputs } from './rating'
import { evaluateRating, type RatingResult } from './result'
import type { InnerCalcPack } from './types'

export type InnerCalcVariant = 'regular' | 'chaoguang'

export const innerCalcBooks: Record<InnerCalcVariant, InnerCalcBook> = {
  regular: new InnerCalcBook(regularPack as unknown as InnerCalcPack),
  chaoguang: new InnerCalcBook(chaoguangPack as unknown as InnerCalcPack),
}

export const INNER_CALC_VARIANTS: Array<{ key: InnerCalcVariant; label: string }> = (
  ['regular', 'chaoguang'] as const
).map((key) => ({ key, label: innerCalcBooks[key].pack.meta.variantLabel ?? key }))

/** 默认数据包（常规版）；需要按版本切换时用 innerCalcBooks[variant]。 */
export const innerCalcBook = innerCalcBooks.regular

export function createDefaultInputs(book: InnerCalcBook = innerCalcBook): RatingInputs {
  return readDefaultInputs(book.session())
}

export function calculateRating(inputs: RatingInputs, book: InnerCalcBook = innerCalcBook): RatingResult {
  return evaluateRating(book, inputs)
}

export { InnerCalcBook, evaluateRating }
export type { InnerCalcPack, InnerCalcPackMeta } from './types'
export type { RatingInputs, SetInputs, SlotInput } from './rating'
export type {
  RatingResult,
  SetResult,
  EmptyBreakdown,
  InnerSkillRow,
  HeavenRow,
  GradeBandRow,
  AffixRefRow,
} from './result'
export { HEAVEN_DEFS, AFFIX_LABELS, DEFENSE_LABELS, SET_CELLS, type HeavenKey } from './layout'
export { WUYUN_TOGGLE_OPTIONS } from './wuyunLayout'
export type { WuyunResult, WuyunItemResult, WuyunRowResult, WuyunInputResult } from './wuyun'

/** 内功评级计算器对外入口：数据包 + 公式引擎 + 评级门面。 */
import { InnerCalcBook } from './book'
import pack from './packs/v4.2.2.1.json'
import { readDefaultInputs, type RatingInputs } from './rating'
import { evaluateRating, type RatingResult } from './result'
import type { InnerCalcPack } from './types'

export const innerCalcBook = new InnerCalcBook(pack as unknown as InnerCalcPack)

export function createDefaultInputs(book: InnerCalcBook = innerCalcBook): RatingInputs {
  return readDefaultInputs(book.session())
}

export function calculateRating(inputs: RatingInputs, book: InnerCalcBook = innerCalcBook): RatingResult {
  return evaluateRating(book, inputs)
}

export { InnerCalcBook, evaluateRating }
export type { InnerCalcPack } from './types'
export type { RatingInputs, SetInputs, SlotInput } from './rating'
export type { RatingResult, SetResult, InnerSkillRow, HeavenRow, GradeBandRow, AffixRefRow } from './result'
export { HEAVEN_DEFS, AFFIX_LABELS, DEFENSE_LABELS, SET_CELLS, type HeavenKey } from './layout'
export { WUYUN_TOGGLE_OPTIONS } from './wuyunLayout'
export type { WuyunResult, WuyunItemResult, WuyunRowResult, WuyunInputResult } from './wuyun'

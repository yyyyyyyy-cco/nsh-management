/** 内功评级页状态：版本切换 + 默认输入 + 响应式重算（公式引擎为纯函数，改任一输入即重算）。 */
import { computed, reactive, ref, watch, type ComputedRef, type Ref } from 'vue'

import {
  calculateRating,
  createDefaultInputs,
  INNER_CALC_VARIANTS,
  innerCalcBooks,
  type InnerCalcPackMeta,
  type InnerCalcVariant,
  type RatingInputs,
  type RatingResult,
} from '@/utils/innerCalc'

export interface InnerCalcState {
  variants: Array<{ key: InnerCalcVariant; label: string }>
  variant: Ref<InnerCalcVariant>
  meta: ComputedRef<InnerCalcPackMeta>
  inputs: RatingInputs
  result: ComputedRef<RatingResult>
  reset: () => void
}

export function useInnerCalc(): InnerCalcState {
  const variant = ref<InnerCalcVariant>('regular')
  const book = computed(() => innerCalcBooks[variant.value])
  const inputs = reactive<RatingInputs>(createDefaultInputs(book.value))
  watch(
    variant,
    () => {
      Object.assign(inputs, createDefaultInputs(book.value))
    },
    { flush: 'sync' },
  )
  const meta = computed(() => book.value.pack.meta)
  const result = computed<RatingResult>(() => calculateRating(inputs, book.value))
  const reset = () => {
    Object.assign(inputs, createDefaultInputs(book.value))
  }
  return { variants: INNER_CALC_VARIANTS, variant, meta, inputs, result, reset }
}

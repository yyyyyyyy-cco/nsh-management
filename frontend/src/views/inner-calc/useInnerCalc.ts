/** 内功评级页状态：默认输入 + 响应式重算（公式引擎为纯函数，改任一输入即重算）。 */
import { computed, reactive, type Ref } from 'vue'

import {
  calculateRating,
  createDefaultInputs,
  innerCalcBook,
  type RatingInputs,
  type RatingResult,
} from '@/utils/innerCalc'

export interface InnerCalcState {
  meta: { version: string; updatedAt: string; title: string; sourceFile: string }
  inputs: RatingInputs
  result: Ref<RatingResult>
  reset: () => void
}

export function useInnerCalc(): InnerCalcState {
  const meta = innerCalcBook.pack.meta
  const inputs = reactive<RatingInputs>(createDefaultInputs())
  const result = computed<RatingResult>(() => calculateRating(inputs))
  const reset = () => {
    Object.assign(inputs, createDefaultInputs())
  }
  return { meta, inputs, result, reset }
}

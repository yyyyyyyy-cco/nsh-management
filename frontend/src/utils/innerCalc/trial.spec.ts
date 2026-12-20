import { describe, expect, it } from 'vitest'

import { createDefaultInputs, innerCalcBooks, trialCells, trialEquivalents } from './index'

describe('试用内功面板', () => {
  it('两版默认面板数值与单元格映射', () => {
    const regular = createDefaultInputs(innerCalcBooks.regular)
    expect(regular.trial).toEqual({ hit: 89, attack: 48, defense: 44, resist: 97 })
    expect(trialCells('regular')).toEqual({ hit: 'W39', attack: 'W40', defense: 'W41', resist: 'W43' })
    expect(trialCells('chaoguang')).toEqual({ hit: 'W40', attack: 'W41', defense: 'W42', resist: 'W44' })
    const chaoguang = createDefaultInputs(innerCalcBooks.chaoguang)
    expect(chaoguang.trial).toEqual(regular.trial)
  })

  it('等价词条换算（×6 / ×12，内外防按大攻计）', () => {
    expect(trialEquivalents({ hit: 89, attack: 48, defense: 44, resist: 97 })).toEqual([
      { label: '最大+最小攻', value: 288, target: 'attack', index: 2 },
      { label: '破防', value: 264, target: 'attack', index: 3 },
      { label: '会心', value: 534, target: 'attack', index: 5 },
      { label: '内+外功防御', value: 576, target: 'defense', index: 2 },
      { label: '抗内+外功会心', value: 1164, target: 'defense', index: 7 },
    ])
  })
})

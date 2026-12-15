/** 武蕴灵窍计算参考：单元格布局（内功评级计算器 第 41-68 行 + 灵窍评分 J7/J8/J11/J12）。 */

export interface WuyunInputDef {
  cell: string
  label: string
  /** 'pct' 按百分数展示与填写（底层存小数）；'num' 原样数值 */
  kind: 'pct' | 'num'
}

export interface WuyunRowDef {
  /** 备注/档位列（F 列）；与 label 二选一 */
  note?: string
  /** 静态档位名（对应行没有可用的文字备注单元格时使用） */
  label?: string
  expected: string
  score: string
  /** 空拆评分 / 特殊评分（I 列，可选） */
  emptyScore?: string
}

export interface WuyunItemDef {
  key: string
  nameCell: string
  toggleCell?: string
  inputs: WuyunInputDef[]
  rows: WuyunRowDef[]
}

export const WUYUN_DAMAGE_ITEMS: WuyunItemDef[] = [
  {
    key: 'nulang',
    nameCell: 'B43',
    toggleCell: 'C43',
    inputs: [{ cell: 'D43', label: '木桩占比', kind: 'pct' }],
    rows: [
      { note: 'F43', expected: 'G43', score: 'H43', emptyScore: 'I43' },
      { note: 'F44', expected: 'G44', score: 'H44' },
      { note: 'F45', expected: 'G45', score: 'H45' },
    ],
  },
  {
    key: 'shijian',
    nameCell: 'B46',
    toggleCell: 'C46',
    inputs: [{ cell: 'D46', label: '木桩占比', kind: 'pct' }],
    rows: [
      { note: 'F46', expected: 'G46', score: 'H46', emptyScore: 'I46' },
      { note: 'F47', expected: 'G47', score: 'H47' },
    ],
  },
  {
    key: 'yanguang',
    nameCell: 'B48',
    toggleCell: 'C48',
    inputs: [{ cell: 'D48', label: '木桩占比', kind: 'pct' }],
    rows: [
      { note: 'F48', expected: 'G48', score: 'H48', emptyScore: 'I48' },
      { note: 'F49', expected: 'G49', score: 'H49' },
    ],
  },
  {
    key: 'zhenlongyuan',
    nameCell: 'B50',
    toggleCell: 'C50',
    inputs: [{ cell: 'D50', label: '木桩占比', kind: 'pct' }],
    rows: [
      { note: 'F50', expected: 'G50', score: 'H50', emptyScore: 'I50' },
      { note: 'F51', expected: 'G51', score: 'H51' },
    ],
  },
  {
    key: 'yanjia',
    nameCell: 'B52',
    toggleCell: 'C52',
    inputs: [{ cell: 'D52', label: '木桩占比', kind: 'pct' }],
    rows: [
      { note: 'F52', expected: 'G52', score: 'H52', emptyScore: 'I52' },
      { note: 'F53', expected: 'G53', score: 'H53' },
    ],
  },
]

export const WUYUN_BOOST_ITEMS: WuyunItemDef[] = [
  {
    key: 'xunying',
    nameCell: 'B57',
    toggleCell: 'C57',
    inputs: [{ cell: 'D57', label: '增伤数值', kind: 'pct' }],
    rows: [
      { note: 'F57', expected: 'G57', score: 'H57', emptyScore: 'I57' },
      { note: 'F58', expected: 'G58', score: 'H58' },
      { note: 'F59', expected: 'G59', score: 'H59', emptyScore: 'I59' },
    ],
  },
  {
    key: 'suxue',
    nameCell: 'B60',
    inputs: [
      { cell: 'D60', label: '增伤数值1', kind: 'pct' },
      { cell: 'E60', label: '增伤数值2', kind: 'pct' },
    ],
    rows: [
      { note: 'F60', expected: 'G60', score: 'H60' },
      { note: 'F61', expected: 'G61', score: 'H61', emptyScore: 'I61' },
    ],
  },
  {
    key: 'baizhanhun',
    nameCell: 'B62',
    toggleCell: 'C62',
    inputs: [
      { cell: 'D62', label: '增伤数值1', kind: 'pct' },
      { cell: 'E62', label: '增伤数值2', kind: 'pct' },
    ],
    rows: [{ note: 'F62', expected: 'G62', score: 'H62', emptyScore: 'I62' }],
  },
  {
    key: 'liuguangren',
    nameCell: 'B63',
    toggleCell: 'C63',
    inputs: [
      { cell: 'D63', label: '增伤数值', kind: 'pct' },
      { cell: 'E63', label: '覆盖率', kind: 'pct' },
    ],
    rows: [{ expected: 'G63', score: 'H63' }],
  },
  {
    key: 'siwujue',
    nameCell: 'B64',
    toggleCell: 'C64',
    inputs: [
      { cell: 'D64', label: '增伤数值1', kind: 'pct' },
      { cell: 'E64', label: '增伤数值2', kind: 'pct' },
      { cell: 'F64', label: '覆盖率', kind: 'pct' },
    ],
    rows: [
      { label: '有灵窍', expected: 'G64', score: 'H64' },
      { note: 'F65', expected: 'G65', score: 'H65' },
    ],
  },
  {
    key: 'jizong',
    nameCell: 'B66',
    toggleCell: 'C66',
    inputs: [
      { cell: 'D66', label: '增伤数值1', kind: 'pct' },
      { cell: 'E66', label: '增伤数值2', kind: 'pct' },
    ],
    rows: [{ note: 'F66', expected: 'G66', score: 'H66' }],
  },
  {
    key: 'wuyun-points',
    nameCell: 'B67',
    inputs: [{ cell: 'C67', label: '武蕴点', kind: 'num' }],
    rows: [{ label: '每点 +0.1%', expected: 'G67', score: 'H67' }],
  },
  {
    key: 'wuyao',
    nameCell: 'B68',
    inputs: [{ cell: 'C68', label: '节点数', kind: 'num' }],
    rows: [{ note: 'F68', expected: 'G68', score: 'H68' }],
  },
]

export const WUYUN_TOGGLE_OPTIONS = ['有', '无']
export const WUYUN_SCORE_CELLS = { score: 'J7', emptyScore: 'J11' } as const

export const ALL_WUYUN_ITEMS = [...WUYUN_DAMAGE_ITEMS, ...WUYUN_BOOST_ITEMS]
export const WUYUN_TOGGLE_CELLS = ALL_WUYUN_ITEMS.flatMap((item) => (item.toggleCell ? [item.toggleCell] : []))
export const WUYUN_INPUT_CELLS = ALL_WUYUN_ITEMS.flatMap((item) => item.inputs)

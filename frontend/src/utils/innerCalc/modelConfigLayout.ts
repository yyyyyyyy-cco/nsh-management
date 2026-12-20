/** 面板与个性化配置（高级设置）：模型表可编辑输入格布局（4.2.2.2 两版共用地址）。 */

export type FieldKind = 'num' | 'pct' | 'select' | 'bool'
export type FieldValue = string | number

export interface ModelFieldDef {
  key: string
  label: string
  kind: FieldKind
  /** [第一套(计算器主体), 第二套(计算器副本)]；共用字段两套同写 */
  cells: [string, string]
  options?: string[]
  optionsKey?: 'coop' | 'ultimate'
}

export interface ModelGroupDef {
  key: string
  title: string
  hint?: string
  fields: ModelFieldDef[]
}

export interface AdvancedInputs {
  shared: Record<string, FieldValue>
  sets: [Record<string, FieldValue>, Record<string, FieldValue>]
}

export const TEAM_OPTIONS = ['沧澜', '潮光', '龙吟', '玄机', '碎梦', '九灵', '血河', '铁衣', '神相']
export const SUPPORT_OPTIONS = ['沧澜', '潮光', '龙吟', '玄机', '鸿音', '素问', '碎梦', '九灵']

export const SHARED_GROUPS: ModelGroupDef[] = [
  {
    key: 'panel',
    title: '面板基准',
    hint: '裸面板数值，两套模型共用',
    fields: [
      { key: 'attack', label: '攻击', kind: 'num', cells: ['C4', 'C4'] },
      { key: 'mastery', label: '流派克制', kind: 'num', cells: ['C5', 'C5'] },
      { key: 'defenseBreak', label: '破防', kind: 'num', cells: ['C6', 'C6'] },
      { key: 'crit', label: '会心', kind: 'num', cells: ['C7', 'C7'] },
      { key: 'critDamage', label: '会伤', kind: 'num', cells: ['C8', 'C8'] },
      { key: 'masteryPct', label: '流派克制%', kind: 'pct', cells: ['C13', 'C13'] },
    ],
  },
  {
    key: 'target',
    title: '目标哨塔',
    hint: '默认 4.2.2 哨塔参数',
    fields: [
      { key: 'tDefense', label: '防御', kind: 'num', cells: ['B17', 'B17'] },
      { key: 'tDefCoef', label: '防御系数', kind: 'num', cells: ['C17', 'C17'] },
      { key: 'tCritRes', label: '会抗', kind: 'num', cells: ['D17', 'D17'] },
      { key: 'tCritCoef', label: '会心系数', kind: 'num', cells: ['E17', 'E17'] },
      { key: 'tBlock', label: '抵御', kind: 'num', cells: ['F17', 'F17'] },
    ],
  },
  {
    key: 'coef',
    title: '模型系数',
    hint: '一般保持默认即可',
    fields: [
      { key: 'woodEfficiency', label: '木周天效率', kind: 'pct', cells: ['I17', 'I17'] },
      { key: 'tankWeight', label: '坦度权重', kind: 'pct', cells: ['G90', 'G90'] },
      { key: 'refreshSkill', label: '可刷新流派技能', kind: 'pct', cells: ['I12', 'I12'] },
      { key: 'armorReduce', label: 't职减防', kind: 'num', cells: ['AH46', 'AH46'] },
      { key: 'armorReduceCrit', label: 't职冷血', kind: 'pct', cells: ['AH47', 'AH47'] },
    ],
  },
  {
    key: 'sharedToggles',
    title: '共用开关',
    fields: [
      { key: 'cw', label: 'cw（黄黄的）', kind: 'bool', cells: ['B15', 'B15'] },
      { key: 'lanReduction', label: '沧澜减防', kind: 'bool', cells: ['AF44', 'AF44'] },
      { key: 'towerPriest', label: '塔下祝由', kind: 'bool', cells: ['AH51', 'AH51'] },
    ],
  },
]

const toggle = (key: string, label: string, cell: string): ModelFieldDef => ({
  key,
  label,
  kind: 'bool',
  cells: [cell, cell],
})

export const SET_GROUPS: ModelGroupDef[] = [
  {
    key: 'shares',
    title: '伤害占比',
    hint: '初始占比；内功周天特效与灵窍由搭配和武蕴自动计算',
    fields: [
      { key: 'shareChengYing', label: '承影追击', kind: 'pct', cells: ['J5', 'J5'] },
      { key: 'shareChengYingEcho', label: '承影共鸣', kind: 'pct', cells: ['J6', 'J6'] },
      { key: 'shareUltimate', label: '绝技', kind: 'pct', cells: ['J7', 'J7'] },
      { key: 'shareSkill', label: '流派技能', kind: 'pct', cells: ['J9', 'J9'] },
    ],
  },
  {
    key: 'skills',
    title: '技能配置',
    fields: [
      { key: 'coop', label: '群侠', kind: 'select', cells: ['G11', 'G11'], optionsKey: 'coop' },
      { key: 'ultimate', label: '绝技', kind: 'select', cells: ['G12', 'G12'], optionsKey: 'ultimate' },
    ],
  },
  {
    key: 'team',
    title: '队友与辅助',
    fields: [
      { key: 'chenLang', label: '沉浪', kind: 'select', cells: ['AD44', 'AD44'], options: ['有', '灵韵', '无'] },
      { key: 'jingLuo', label: '鲸落', kind: 'select', cells: ['AD45', 'AD45'], options: ['有', '灵韵', '无'] },
      { key: 'water', label: '水周天', kind: 'select', cells: ['AD46', 'AD46'], options: ['1水', '2水', '3水', '无'] },
      { key: 'mate1', label: '队友1', kind: 'select', cells: ['AD47', 'AD47'], options: TEAM_OPTIONS },
      { key: 'mate2', label: '队友2', kind: 'select', cells: ['AD48', 'AD48'], options: TEAM_OPTIONS },
      { key: 'mate3', label: '队友3', kind: 'select', cells: ['AD49', 'AD49'], options: TEAM_OPTIONS },
      { key: 'hongyin', label: '鸿音', kind: 'select', cells: ['AD50', 'AD50'], options: SUPPORT_OPTIONS },
      { key: 'suwen', label: '素问', kind: 'select', cells: ['AD51', 'AD51'], options: SUPPORT_OPTIONS },
    ],
  },
  {
    key: 'buffs',
    title: '增益开关',
    fields: [
      toggle('huaYing', '花萦凌波', 'AF46'),
      toggle('yunKuo', '云阔天流', 'AF47'),
      toggle('qingFeng', '清风华莚', 'AF48'),
      toggle('shuiYue', '水月吟', 'AF49'),
      toggle('naiMa', '奶妈承影', 'AF50'),
      toggle('xinYan', '心眼无量', 'AF51'),
      toggle('yuJi', '虞姬·美人花', 'AH49'),
    ],
  },
  {
    key: 'drugs',
    title: '药品数值',
    fields: [
      { key: 'critDrug', label: '会心药', kind: 'num', cells: ['AD53', 'AD53'] },
      { key: 'attackDrug', label: '攻击药', kind: 'num', cells: ['AD54', 'AD54'] },
      { key: 'strDrug', label: '力量耐力药', kind: 'num', cells: ['AF54', 'AF54'] },
    ],
  },
]

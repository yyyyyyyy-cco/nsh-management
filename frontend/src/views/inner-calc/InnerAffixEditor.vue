<!-- 单套搭配的词条编辑区：输出词条 + 防御词条（数值 → 收益分） -->
<template>
  <div class="affix-grid">
    <div v-for="col in affixCols" :key="col.kind" class="affix-col">
      <div class="affix-row affix-row--head">
        <span>{{ col.title }}</span>
        <span>数值</span>
        <span>收益分</span>
      </div>
      <div v-for="(label, idx) in col.labels" :key="label" class="affix-row">
        <span class="affix-row__label">{{ label }}</span>
        <el-input-number
          :model-value="inputValue(col.kind, idx)"
          :controls="false"
          :min="0"
          size="small"
          class="affix-row__input"
          @update:model-value="(v: number | undefined | null) => setAffix(col.kind, idx, v)"
        />
        <span class="affix-row__gain">{{ fmtScore(col.gains[idx]) }}</span>
      </div>
      <div class="affix-row affix-row--total">
        <span>合计</span>
        <span />
        <b>{{ fmtScore(col.total) }}</b>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AFFIX_LABELS, DEFENSE_LABELS, type SetResult } from '@/utils/innerCalc'
import { fmtScore } from './format'

type AffixKind = 'attack' | 'defense'

const attack = defineModel<number[]>('attack', { required: true })
const defense = defineModel<number[]>('defense', { required: true })
const props = defineProps<{ setResult: SetResult }>()

const PCT_LABELS = new Set(['流派克制%', '流派抵御%'])

function labelOf(kind: AffixKind, idx: number): string {
  return (kind === 'attack' ? AFFIX_LABELS : DEFENSE_LABELS)[idx]
}

function listOf(kind: AffixKind): number[] {
  return kind === 'attack' ? attack.value : defense.value
}

function inputValue(kind: AffixKind, idx: number): number {
  const raw = listOf(kind)[idx] ?? 0
  return PCT_LABELS.has(labelOf(kind, idx)) ? Math.round(raw * 100 * 1e6) / 1e6 : raw
}

function setAffix(kind: AffixKind, idx: number, value?: number | null) {
  const v = value ?? 0
  listOf(kind)[idx] = PCT_LABELS.has(labelOf(kind, idx)) ? Number((v / 100).toPrecision(12)) : v
}

const affixCols = computed(() => [
  {
    kind: 'attack' as AffixKind,
    title: '输出词条',
    labels: AFFIX_LABELS,
    gains: props.setResult.attackGains,
    total: props.setResult.attackScore,
  },
  {
    kind: 'defense' as AffixKind,
    title: '防御词条',
    labels: DEFENSE_LABELS,
    gains: props.setResult.defenseGains,
    total: props.setResult.defenseScore,
  },
])
</script>

<style scoped>
.affix-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.affix-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 88px 56px;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
  font-size: 12.5px;
  color: var(--ink-700);
}

.affix-row--head {
  padding-bottom: 4px;
  font-size: 11.5px;
  color: var(--ink-400);
  border-bottom: 1px solid var(--edge-soft);
}

.affix-row--head span:nth-child(2),
.affix-row--head span:nth-child(3) {
  text-align: center;
}

.affix-row__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.affix-row__input {
  width: 88px;
}

.affix-row__input :deep(.el-input__inner) {
  text-align: right;
}

.affix-row__gain {
  text-align: right;
  font-family: var(--font-num);
  color: var(--gold-700);
}

.affix-row--total {
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px dashed var(--edge-soft);
  font-weight: 600;
}

.affix-row--total b {
  text-align: right;
  font-family: var(--font-num);
  color: var(--gold-700);
}

@media (max-width: 720px) {
  .affix-grid {
    grid-template-columns: 1fr;
  }
}
</style>

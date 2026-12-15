<!-- 单套搭配输入卡：周天 / 稀有与普通内功（含灵韵）/ 词条数值 -->
<template>
  <el-card shadow="never" class="build-card">
    <template #header>
      <span class="build-title">{{ title }}</span>
    </template>

    <div class="section">
      <p class="section__label">周天</p>
      <div class="heaven-row">
        <div v-for="def in HEAVEN_DEFS" :key="def.key" class="heaven-item">
          <span class="heaven-item__name">{{ def.label }}</span>
          <el-select v-model="model.heaven[def.key]" size="small" class="heaven-item__select">
            <el-option v-for="opt in def.options" :key="opt" :label="opt" :value="opt" />
          </el-select>
          <span class="heaven-item__score">{{ fmtScore(setResult.heavenScores[def.key]) }}</span>
        </div>
      </div>
    </div>

    <div class="section">
      <p class="section__label">内功 <span class="section__hint">（评分，灵韵另计）</span></p>
      <div
        v-for="(row, i) in slotRows"
        :key="`${row.kind}-${row.idx}`"
        class="slot-row"
        :class="{ 'slot-row--divider': i === 3 }"
      >
        <el-select
          :model-value="row.name || ''"
          clearable
          filterable
          placeholder="未装备"
          size="small"
          class="slot-row__name"
          @update:model-value="(v: unknown) => setSlotName(row, typeof v === 'string' ? v : '')"
        >
          <el-option v-for="name in options[row.kind]" :key="name" :label="name" :value="name" />
        </el-select>
        <el-select
          :model-value="row.type || ''"
          :disabled="!row.name"
          size="small"
          class="slot-row__type"
          @update:model-value="(v: unknown) => setSlotType(row, typeof v === 'string' ? v : '')"
        >
          <el-option label="普通" value="普通" />
          <el-option label="灵韵" value="灵韵" />
        </el-select>
        <span class="slot-row__score">
          {{ fmtScore(row.score) }}<em v-if="row.lingyun">+{{ fmtScore(row.lingyun) }}</em>
        </span>
      </div>
    </div>

    <div class="section">
      <p class="section__label">词条 <span class="section__hint">（数值 → 收益分；带 % 的填百分数）</span></p>
      <InnerAffixEditor v-model:attack="model.attack" v-model:defense="model.defense" :set-result="setResult" />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { HEAVEN_DEFS, type SetInputs, type SetResult } from '@/utils/innerCalc'
import { fmtScore } from './format'
import InnerAffixEditor from './InnerAffixEditor.vue'

const model = defineModel<SetInputs>({ required: true })
const props = defineProps<{
  title: string
  options: { rare: string[]; normal: string[] }
  setResult: SetResult
}>()

type SlotKind = 'rare' | 'normal'

interface SlotRow {
  kind: SlotKind
  idx: number
  name: string
  type: string
  score: number
  lingyun: number
}

const slotRows = computed<SlotRow[]>(() => {
  const rows: SlotRow[] = []
  const add = (kind: SlotKind) => {
    model.value[kind].forEach((slot, idx) => {
      const scoreIdx = kind === 'rare' ? idx : model.value.rare.length + idx
      const scored = props.setResult.slotScores[scoreIdx] ?? { score: NaN, lingyun: NaN }
      rows.push({ kind, idx, name: slot.name, type: slot.type, score: scored.score, lingyun: scored.lingyun })
    })
  }
  add('rare')
  add('normal')
  return rows
})

function setSlotName(row: SlotRow, value: string) {
  const slot = model.value[row.kind][row.idx]
  slot.name = value
  if (value && !slot.type) slot.type = '普通'
}

function setSlotType(row: SlotRow, value: string) {
  model.value[row.kind][row.idx].type = value
}
</script>

<style scoped>
.build-card {
  margin-bottom: 14px;
  border: 1px solid var(--edge-soft);
}

.build-card :deep(.el-card__header) {
  padding: 10px 16px;
  border-bottom: 1px solid var(--edge-soft);
  background: var(--ink-bg-cream);
}

.build-card :deep(.el-card__body) {
  padding: 12px 16px 14px;
}

.build-title {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--gold-700);
}

.section + .section {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--edge-soft);
}

.section__label {
  margin: 0 0 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-700);
}

.section__hint {
  font-weight: 400;
  color: var(--ink-400);
}

.heaven-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 14px;
}

.heaven-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.heaven-item__name {
  flex-shrink: 0;
  width: 40px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.heaven-item__select {
  flex: 1;
}

.heaven-item__score {
  width: 40px;
  text-align: right;
  font-family: var(--font-num);
  font-size: 12.5px;
  color: var(--gold-700);
}

.slot-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 0;
}

.slot-row--divider {
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px dashed var(--edge-soft);
}

.slot-row__name {
  flex: 1;
  min-width: 0;
}

.slot-row__type {
  width: 78px;
  flex-shrink: 0;
}

.slot-row__score {
  width: 80px;
  flex-shrink: 0;
  text-align: right;
  font-family: var(--font-num);
  font-size: 12.5px;
  color: var(--ink-700);
}

.slot-row__score em {
  margin-left: 3px;
  font-style: normal;
  font-size: 11px;
  color: var(--gold-600);
}
</style>

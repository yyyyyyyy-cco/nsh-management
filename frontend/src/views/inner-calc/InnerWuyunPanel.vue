<!-- 武蕴灵窍计算参考：伤害占比类 / 增伤类的开关与数值输入，汇总灵窍评分 -->
<template>
  <el-card shadow="never" class="wuyun-card">
    <template #header>
      <div class="wuyun-head">
        <span class="wuyun-title">武蕴灵窍计算</span>
        <span class="wuyun-hint">两套搭配共用；钩选「有」的项按评分合计为灵窍评分（与评级总分分开显示）</span>
        <span class="wuyun-sum">
          灵窍评分 <b>{{ fmtScore(wuyun.score) }}</b>
          <em>空拆 {{ fmtScore(wuyun.emptyScore) }}</em>
        </span>
      </div>
    </template>

    <template v-for="group in groups" :key="group.title">
      <h3 class="wy-group-title">{{ group.title }}</h3>
      <div class="wy-grid">
        <div v-for="item in group.items" :key="item.key" class="wy-item">
          <div class="wy-item__head">
            <span class="wy-item__name">{{ item.title }}</span>
            <el-select
              v-if="item.toggle"
              :model-value="item.toggle.value || '无'"
              size="small"
              class="wy-item__toggle"
              @update:model-value="(v: unknown) => onToggle(item, v)"
            >
              <el-option v-for="opt in WUYUN_TOGGLE_OPTIONS" :key="opt" :label="opt" :value="opt" />
            </el-select>
          </div>

          <div v-if="item.inputs.length" class="wy-item__inputs">
            <label v-for="inp in item.inputs" :key="inp.cell" class="wy-input">
              <span class="wy-input__label">{{ inp.label }}</span>
              <el-input-number
                :model-value="inputValue(inp)"
                :controls="false"
                :min="0"
                size="small"
                class="wy-input__num"
                @update:model-value="(v: number | undefined | null) => onNumber(inp, v)"
              />
              <span v-if="inp.kind === 'pct'" class="wy-input__unit">%</span>
            </label>
          </div>

          <div class="wy-rows">
            <div v-for="(row, i) in item.rows" :key="i" class="wy-row">
              <span class="wy-row__label">{{ row.label || '—' }}</span>
              <span class="wy-row__exp">{{ fmtPercent(row.expected) }}</span>
              <span class="wy-row__score">{{ fmtScore(row.score) }}</span>
              <span class="wy-row__empty">{{ row.emptyScore != null ? `空拆 ${fmtScore(row.emptyScore)}` : '' }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { WUYUN_TOGGLE_OPTIONS, type WuyunInputResult, type WuyunItemResult, type WuyunResult } from '@/utils/innerCalc'
import { fmtPercent, fmtScore } from './format'

const toggles = defineModel<Record<string, string>>('toggles', { required: true })
const numbers = defineModel<Record<string, number>>('numbers', { required: true })
const props = defineProps<{ wuyun: WuyunResult }>()

const groups = computed(() => [
  { title: '伤害占比类', items: props.wuyun.damage },
  { title: '增伤类', items: props.wuyun.boost },
])

function onToggle(item: WuyunItemResult, value: unknown) {
  if (!item.toggle) return
  toggles.value[item.toggle.cell] = typeof value === 'string' && value ? value : '无'
}

function inputValue(inp: WuyunInputResult): number {
  return inp.kind === 'pct' ? Math.round(inp.value * 100 * 1e6) / 1e6 : inp.value
}

function onNumber(inp: WuyunInputResult, value?: number | null) {
  const v = value ?? 0
  numbers.value[inp.cell] = inp.kind === 'pct' ? Number((v / 100).toPrecision(12)) : v
}
</script>

<style scoped>
.wuyun-card {
  margin-bottom: 16px;
  border: 1px solid var(--edge-soft);
}

.wuyun-card :deep(.el-card__header) {
  padding: 10px 18px;
  border-bottom: 1px solid var(--edge-soft);
  background: var(--ink-bg-cream);
}

.wuyun-card :deep(.el-card__body) {
  padding: 12px 18px 16px;
}

.wuyun-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 14px;
}

.wuyun-title {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--gold-700);
}

.wuyun-hint {
  flex: 1 1 260px;
  font-size: 11.5px;
  color: var(--ink-400);
}

.wuyun-sum {
  font-size: 12.5px;
  color: var(--ink-600);
}

.wuyun-sum b {
  font-family: var(--font-num);
  font-size: 16px;
  color: var(--gold-700);
}

.wuyun-sum em {
  margin-left: 8px;
  font-style: normal;
  color: var(--ink-500);
}

.wy-group-title {
  margin: 6px 0 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-700);
}

.wy-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
  margin-bottom: 10px;
}

.wy-item {
  padding: 8px 10px 6px;
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-md);
  background: var(--ink-bg-paper);
}

.wy-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wy-item__name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-900);
}

.wy-item__toggle {
  width: 62px;
  flex-shrink: 0;
}

.wy-item__inputs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-top: 6px;
}

.wy-input {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: var(--ink-500);
}

.wy-input__num {
  width: 66px;
}

.wy-input__num :deep(.el-input__inner) {
  text-align: right;
}

.wy-input__unit {
  color: var(--ink-400);
}

.wy-rows {
  margin-top: 6px;
  padding-top: 5px;
  border-top: 1px dashed var(--edge-soft);
}

.wy-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 62px 48px 84px;
  align-items: center;
  gap: 6px;
  padding: 1px 0;
  font-size: 12px;
}

.wy-row__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-600);
}

.wy-row__exp {
  text-align: right;
  font-family: var(--font-num);
  color: var(--ink-600);
}

.wy-row__score {
  text-align: right;
  font-family: var(--font-num);
  font-weight: 600;
  color: var(--gold-700);
}

.wy-row__empty {
  text-align: right;
  font-family: var(--font-num);
  font-size: 11px;
  color: var(--ink-400);
  white-space: nowrap;
}

@media (max-width: 900px) {
  .wy-grid {
    grid-template-columns: 1fr;
  }
}
</style>

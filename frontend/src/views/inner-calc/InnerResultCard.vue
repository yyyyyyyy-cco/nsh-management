<!-- 内功评级结果卡：主评分（抗拆/空拆）+ 分项 + 另一视角评分（常规版）+ 灵窍评分 -->
<template>
  <el-card shadow="never" class="result-card">
    <div class="result-top">
      <div>
        <p class="result-title">{{ title }} · {{ primary === 'anti' ? '抗拆' : '空拆' }}评分</p>
        <p class="result-total">{{ fmtScore(primaryView.total) }}<span class="result-unit">分</span></p>
      </div>
      <el-tag
        class="grade-tag"
        size="large"
        effect="dark"
        style="--el-tag-bg-color: var(--gold-600); --el-tag-border-color: var(--gold-600); --el-tag-text-color: #fffdf8"
        >{{ primaryView.grade || '—' }}</el-tag
      >
    </div>

    <div class="result-breakdown">
      <div v-for="item in breakdown" :key="item.label" class="bd">
        <span class="bd__label">{{ item.label }}</span>
        <span class="bd__value">{{ fmtScore(item.value) }}</span>
      </div>
    </div>

    <div v-if="showEmpty" class="result-empty">
      <span class="result-empty__label">空拆评分</span>
      <b class="result-empty__score">{{ fmtScore(result.emptyTotal) }}</b>
      <el-tag size="small" type="info" effect="plain">{{ result.emptyGrade }}</el-tag>
    </div>
    <div class="result-empty result-wuyun">
      <span class="result-empty__label">灵窍评分（武蕴）</span>
      <b class="result-empty__score">{{ fmtScore(result.wuyunScore) }}</b>
    </div>
    <p class="result-meta">
      内功总特效 {{ fmtPercent(result.effect) }} · 总增伤 ×{{ result.damageBoost.toFixed(3) }} · 100 分 ≈ 1% 输出收益
    </p>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { EmptyBreakdown, SetResult } from '@/utils/innerCalc'
import { fmtPercent, fmtScore } from './format'

const props = defineProps<{
  title: string
  result: SetResult
  primary: 'anti' | 'empty'
  showEmpty: boolean
}>()

const primaryView = computed(() => {
  if (props.primary === 'empty') {
    return { total: props.result.emptyTotal, grade: props.result.emptyGrade, parts: props.result.emptyBreakdown }
  }
  const parts: EmptyBreakdown = {
    inner: props.result.innerScore,
    heaven: props.result.heavenScore,
    attack: props.result.attackScore,
    defense: props.result.defenseScore,
    lingyun: props.result.lingyunScore,
  }
  return { total: props.result.total, grade: props.result.grade, parts }
})

const breakdown = computed(() => [
  { label: '内功', value: primaryView.value.parts.inner },
  { label: '周天', value: primaryView.value.parts.heaven },
  { label: '输出词条', value: primaryView.value.parts.attack },
  { label: '坦度词条', value: primaryView.value.parts.defense },
  { label: '灵韵', value: primaryView.value.parts.lingyun },
])
</script>

<style scoped>
.result-card {
  margin-bottom: 14px;
  border: 1px solid var(--edge-soft);
  background: linear-gradient(160deg, var(--gold-50) 0%, var(--ink-bg-paper) 55%);
}

.result-card :deep(.el-card__body) {
  padding: 16px 18px 12px;
}

.result-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.result-title {
  margin: 0;
  font-size: 12.5px;
  letter-spacing: 1px;
  color: var(--ink-500);
}

.result-total {
  margin: 2px 0 0;
  font-family: var(--font-num);
  font-size: 34px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--gold-700);
}

.result-unit {
  margin-left: 4px;
  font-size: 13px;
  font-weight: 400;
  color: var(--ink-400);
}

.grade-tag {
  font-weight: 600;
  letter-spacing: 1px;
}

.result-breakdown {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-top: 12px;
  padding: 10px 0;
  border-top: 1px dashed var(--edge-strong);
  border-bottom: 1px dashed var(--edge-strong);
}

.bd {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bd__label {
  font-size: 11.5px;
  color: var(--ink-400);
}

.bd__value {
  font-family: var(--font-num);
  font-size: 16px;
  font-weight: 600;
  color: var(--ink-900);
}

.result-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.result-empty__score {
  font-family: var(--font-num);
  font-size: 15px;
  color: var(--ink-900);
}

.result-wuyun {
  margin-top: 6px;
}

.result-meta {
  margin: 8px 0 0;
  font-size: 11.5px;
  color: var(--ink-400);
}

@media (max-width: 720px) {
  .result-breakdown {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>

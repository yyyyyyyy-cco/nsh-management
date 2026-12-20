<!-- 评级区间：抗拆 / 空拆评分档位（阈值随词条均值动态浮动） -->
<template>
  <div>
    <div class="grade-current">
      <p v-for="(s, i) in sets" :key="i">
        <b>{{ i === 0 ? '第一套' : '第二套' }}</b>
        {{ summaryOf(s) }}
      </p>
    </div>
    <div class="grade-grid">
      <div v-for="tbl in tables" :key="tbl.title" class="grade-col">
        <p class="grade-col__title">{{ tbl.title }}</p>
        <table class="ref-table">
          <thead>
            <tr>
              <th class="num">分数下限</th>
              <th>评级</th>
              <th>参考</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="band in tbl.bands" :key="band.name">
              <td class="num">{{ fmtScore(band.threshold) }}</td>
              <td class="name-cell">{{ band.name }}</td>
              <td>{{ fmtNote(band) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <p class="ref-note">
      分数下限 = 基准阈值 + 词条均值收益 × 6 槽 ×
      系数（随面板收益浮动）；抗拆默认挂御千障、计土周天与坦度词条，空拆不计。
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { GradeBandRow, SetResult } from '@/utils/innerCalc'
import { fmtScore } from './format'

const props = defineProps<{
  grades: { offense: GradeBandRow[]; empty: GradeBandRow[] }
  sets: [SetResult, SetResult]
}>()

const tables = computed(() => [
  { title: '抗拆评级', bands: props.grades.offense },
  { title: '空拆评级', bands: props.grades.empty },
])

function fmtNote(band: GradeBandRow): string {
  const parts = [band.note, band.desc && band.desc !== band.name ? band.desc : ''].filter(Boolean)
  return parts.join(' · ') || '—'
}

/** 潮光特供版只算第一套抗拆 / 第二套空拆，另一视角评分单元格为 "/"，显示时跳过 */
function summaryOf(set: SetResult): string {
  const part = (label: string, score: number, grade: string) =>
    Number.isFinite(score) ? `${label} ${fmtScore(score)}（${grade || '—'}）` : ''
  return [part('抗拆', set.total, set.grade), part('空拆', set.emptyTotal, set.emptyGrade)].filter(Boolean).join(' · ')
}
</script>

<style scoped src="./refTables.css"></style>

<style scoped>
.grade-current {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  margin-bottom: 10px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.grade-current p {
  margin: 0;
}

.grade-current b {
  margin-right: 4px;
  color: var(--gold-700);
}

.grade-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.grade-col__title {
  margin: 0 0 6px;
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 600;
  color: var(--gold-700);
}

.grade-col .ref-note {
  grid-column: 1 / -1;
}

@media (max-width: 720px) {
  .grade-grid {
    grid-template-columns: 1fr;
  }
}
</style>

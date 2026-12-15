<!-- 评级区间：抗拆 / 空拆评分档位（阈值随词条均值动态浮动） -->
<template>
  <div>
    <div class="grade-current">
      <p v-for="(s, i) in sets" :key="i">
        <b>{{ i === 0 ? '第一套' : '第二套' }}</b>
        抗拆 {{ fmtScore(s.total) }}（{{ s.grade }}） · 空拆 {{ fmtScore(s.emptyTotal) }}（{{ s.emptyGrade }}）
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

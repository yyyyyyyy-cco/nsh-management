<!-- 词条满值收益一览：输出词条 / 防御词条的满值与单条收益（含均值） -->
<template>
  <div class="affix-ref">
    <div v-for="tbl in tables" :key="tbl.title" class="affix-ref__col">
      <div class="affix-ref__head">
        <span class="affix-ref__title">{{ tbl.title }}</span>
        <span class="affix-ref__avg">均值收益 {{ fmtPercent(tbl.avg) }}</span>
      </div>
      <table class="ref-table">
        <thead>
          <tr>
            <th>词条</th>
            <th class="num">满值</th>
            <th class="num">单条收益</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tbl.rows" :key="row.name">
            <td class="name-cell">{{ row.name }}</td>
            <td class="num">{{ fmtNum(row.full) }}</td>
            <td class="gain">{{ fmtPercent(row.gain) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="ref-note">满值 = 单条词条的最大数值；单条收益按第一套基准模型折算（评分时 100 分 ≈ 1% 输出收益）。</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { AffixRefRow } from '@/utils/innerCalc'
import { fmtNum, fmtPercent } from './format'

const props = defineProps<{
  affixRef: AffixRefRow[]
  defenseRef: AffixRefRow[]
  avgGain: number
  avgDefenseGain: number
}>()

const tables = computed(() => [
  { title: '输出词条', avg: props.avgGain, rows: props.affixRef },
  { title: '防御词条', avg: props.avgDefenseGain, rows: props.defenseRef },
])
</script>

<style scoped src="./refTables.css"></style>

<style scoped>
.affix-ref {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.affix-ref .ref-note {
  grid-column: 1 / -1;
}

.affix-ref__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 6px;
}

.affix-ref__title {
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 600;
  color: var(--gold-700);
}

.affix-ref__avg {
  font-size: 12px;
  color: var(--ink-500);
}

@media (max-width: 720px) {
  .affix-ref {
    grid-template-columns: 1fr;
  }
}
</style>

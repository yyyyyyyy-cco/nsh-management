<!-- 内功收益查询：按第一套/第二套当前搭配重算各内功的期望收益与灵韵收益 -->
<template>
  <div>
    <div class="ref-toolbar">
      <el-radio-group v-model="setIndex" size="small">
        <el-radio-button :value="0">第一套基准</el-radio-button>
        <el-radio-button :value="1">第二套基准</el-radio-button>
      </el-radio-group>
      <span class="ref-hint">各内功的期望收益 / 灵韵收益随所选搭配动态变化</span>
    </div>
    <table class="ref-table">
      <thead>
        <tr>
          <th>分类</th>
          <th>内功</th>
          <th class="num">基础占比</th>
          <th class="num">期望收益</th>
          <th class="num">灵韵收益</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="(row, i) in rows" :key="`${setIndex}-${row.name}`">
          <tr>
            <td v-if="isGroupStart(i)" :rowspan="groupSpan(i)" class="group-cell">{{ row.group }}</td>
            <td class="name-cell">{{ row.name }}</td>
            <td class="num">{{ fmtShare(row.share) }}</td>
            <td class="gain">{{ fmtPercent(row.gain) }}</td>
            <td class="gain">{{ fmtPercent(row.lingyun) }}</td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { SetResult } from '@/utils/innerCalc'
import { fmtPercent, fmtShare } from './format'

const props = defineProps<{ sets: [SetResult, SetResult] }>()
const setIndex = ref(0)
const rows = computed(() => props.sets[setIndex.value].innerRef)

function isGroupStart(i: number): boolean {
  return i === 0 || rows.value[i - 1].group !== rows.value[i].group
}

function groupSpan(i: number): number {
  let span = 1
  while (i + span < rows.value.length && rows.value[i + span].group === rows.value[i].group) span += 1
  return span
}
</script>

<style scoped src="./refTables.css"></style>

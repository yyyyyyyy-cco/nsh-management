<!-- 周天收益参考：1~3 层金/木/火/土周天的计算数值与收益（按两套基准分别重算） -->
<template>
  <div>
    <div class="ref-toolbar">
      <el-radio-group v-model="setIndex" size="small">
        <el-radio-button :value="0">第一套基准</el-radio-button>
        <el-radio-button :value="1">第二套基准</el-radio-button>
      </el-radio-group>
      <span class="ref-hint">周天收益与当前面板、会心/会伤等乘区挂钩</span>
    </div>
    <table class="ref-table">
      <thead>
        <tr>
          <th>周天</th>
          <th class="num">计算数值</th>
          <th class="num">收益</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label">
          <td class="name-cell">{{ row.label }}</td>
          <td class="num">{{ fmtPercent(row.value) }}</td>
          <td class="gain">{{ fmtPercent(row.gain) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { SetResult } from '@/utils/innerCalc'
import { fmtPercent } from './format'

const props = defineProps<{ sets: [SetResult, SetResult] }>()
const setIndex = ref(0)
const rows = computed(() => props.sets[setIndex.value].heavenRef)
</script>

<style scoped src="./refTables.css"></style>

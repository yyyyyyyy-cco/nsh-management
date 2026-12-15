<!-- 收益参考面板：内功收益查询 / 周天收益参考 / 词条满值收益 / 评级区间 -->
<template>
  <el-card shadow="never" class="ref-panel">
    <el-tabs v-model="tab">
      <el-tab-pane label="内功收益查询" name="skill">
        <InnerSkillRefTable :sets="result.sets" />
      </el-tab-pane>
      <el-tab-pane label="周天收益参考" name="heaven">
        <InnerHeavenRefTable :sets="result.sets" />
      </el-tab-pane>
      <el-tab-pane label="词条满值收益" name="affix">
        <InnerAffixRefTable
          :affix-ref="result.affixRef"
          :defense-ref="result.defenseRef"
          :avg-gain="result.avgGain"
          :avg-defense-gain="result.avgDefenseGain"
        />
      </el-tab-pane>
      <el-tab-pane label="评级区间" name="grade">
        <InnerGradeTable :grades="result.grades" :sets="result.sets" />
      </el-tab-pane>
    </el-tabs>
  </el-card>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { RatingResult } from '@/utils/innerCalc'
import InnerAffixRefTable from './InnerAffixRefTable.vue'
import InnerGradeTable from './InnerGradeTable.vue'
import InnerHeavenRefTable from './InnerHeavenRefTable.vue'
import InnerSkillRefTable from './InnerSkillRefTable.vue'

defineProps<{ result: RatingResult }>()
const tab = ref('skill')
</script>

<style scoped>
.ref-panel {
  border: 1px solid var(--edge-soft);
}

.ref-panel :deep(.el-card__body) {
  padding: 8px 18px 16px;
}
</style>

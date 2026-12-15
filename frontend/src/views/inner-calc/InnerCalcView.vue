<!-- 内功评级：按拆塔内功计算器（Excel 公式图）实时重算两套搭配的评分与收益参考 -->
<template>
  <div class="inner-calc">
    <header class="calc-head">
      <div class="calc-head__title">
        <h1>内功评级</h1>
        <p>逆水寒进攻团拆塔内功评分 · 数据版本 v{{ meta.version }}（{{ meta.updatedAt }} 更新）</p>
      </div>
      <div class="calc-head__controls">
        <label class="ctl">
          <span>职业</span>
          <el-select v-model="inputs.className" class="ctl__select">
            <el-option v-for="name in result.lists.classes" :key="name" :label="name" :value="name" />
          </el-select>
        </label>
        <label class="ctl">
          <span>战斗时长</span>
          <el-input-number
            v-model="inputs.duration"
            :min="1"
            :max="600"
            :step="10"
            controls-position="right"
            class="ctl__num"
          />
        </label>
        <label class="ctl">
          <span>士气</span>
          <el-input-number
            v-model="inputs.morale"
            :min="0"
            :max="30"
            controls-position="right"
            class="ctl__num ctl__num--sm"
          />
        </label>
        <el-button @click="reset">恢复表内默认</el-button>
      </div>
    </header>

    <div class="build-grid">
      <section v-for="(_set, i) in inputs.sets" :key="i" class="build-col">
        <InnerResultCard :title="i === 0 ? '第一套' : '第二套'" :result="result.sets[i]" />
        <InnerBuildCard
          v-model="inputs.sets[i]"
          :title="i === 0 ? '第一套搭配' : '第二套搭配'"
          :options="result.lists"
          :set-result="result.sets[i]"
        />
      </section>
    </div>

    <InnerWuyunPanel
      v-model:toggles="inputs.wuyunToggles"
      v-model:numbers="inputs.wuyunNumbers"
      :wuyun="result.wuyun"
    />

    <InnerReferencePanel :result="result" />
  </div>
</template>

<script setup lang="ts">
import InnerBuildCard from './InnerBuildCard.vue'
import InnerReferencePanel from './InnerReferencePanel.vue'
import InnerResultCard from './InnerResultCard.vue'
import InnerWuyunPanel from './InnerWuyunPanel.vue'
import { useInnerCalc } from './useInnerCalc'

const { meta, inputs, result, reset } = useInnerCalc()
</script>

<style scoped>
.inner-calc {
  max-width: 1280px;
  margin: 0 auto;
}

.calc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 20px;
  margin-bottom: 16px;
}

.calc-head__title h1 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
  letter-spacing: 2px;
  color: var(--ink-900);
}

.calc-head__title p {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--ink-400);
}

.calc-head__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}

.ctl {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.ctl__select {
  width: 104px;
}

.ctl__num {
  width: 112px;
}

.ctl__num--sm {
  width: 88px;
}

.build-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.build-col {
  min-width: 0;
}

@media (max-width: 1100px) {
  .build-grid {
    grid-template-columns: 1fr;
  }
}
</style>

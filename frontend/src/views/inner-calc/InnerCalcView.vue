<!-- 内功评级：拆塔内功计算器网页版（内功评级 / 装备换装 / PVP 简略 + 高级设置抽屉） -->
<template>
  <div class="inner-calc">
    <header class="calc-head">
      <div class="calc-head__title">
        <h1>内功评级</h1>
        <p>
          逆水寒进攻团拆塔内功评分 · {{ meta.variantLabel }} · 数据版本 v{{ meta.version }}（{{ meta.updatedAt }}
          更新）
        </p>
      </div>
      <div class="calc-head__controls">
        <label class="ctl">
          <span>版本</span>
          <el-radio-group v-model="variant">
            <el-radio-button v-for="v in variants" :key="v.key" :value="v.key">{{ v.label }}</el-radio-button>
          </el-radio-group>
        </label>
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
        <el-button @click="advancedOpen = true">高级设置</el-button>
        <el-button @click="reset">恢复表内默认</el-button>
      </div>
    </header>

    <el-tabs v-model="activeTab" class="calc-tabs">
      <el-tab-pane label="内功评级" name="rating">
        <div class="build-grid">
          <section v-for="(_set, i) in inputs.sets" :key="i" class="build-col">
            <InnerResultCard
              :title="cards[i].title"
              :result="result.sets[i]"
              :primary="cards[i].primary"
              :show-empty="cards[i].showEmpty"
            />
            <InnerBuildCard
              v-model="inputs.sets[i]"
              :title="`${cards[i].title}搭配`"
              :options="result.lists"
              :set-result="result.sets[i]"
            />
            <InnerWuyunPanel
              v-model:toggles="inputs.wuyunToggles"
              v-model:numbers="inputs.wuyunNumbers"
              :title="cards[i].wuyunTitle"
              :wuyun="result.wuyun[i]"
            />
          </section>
        </div>

        <InnerReferencePanel :result="result" />
      </el-tab-pane>

      <el-tab-pane label="装备换装" name="equipment" lazy>
        <InnerEquipmentPanel v-model:equipment="inputs.equipment" :result="result" />
      </el-tab-pane>

      <el-tab-pane label="PVP 简略" name="pvp" lazy>
        <InnerPvpPanel v-model:pvp="inputs.pvp" :result="result.pvp" />
      </el-tab-pane>
    </el-tabs>

    <InnerAdvancedDrawer
      v-model:open="advancedOpen"
      v-model:advanced="inputs.advanced"
      v-model:trial="inputs.trial"
      :options="result.lists"
      @apply-trial="applyTrial"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'

import { trialEquivalents } from '@/utils/innerCalc'
import InnerAdvancedDrawer from './InnerAdvancedDrawer.vue'
import InnerBuildCard from './InnerBuildCard.vue'
import InnerEquipmentPanel from './InnerEquipmentPanel.vue'
import InnerPvpPanel from './InnerPvpPanel.vue'
import InnerReferencePanel from './InnerReferencePanel.vue'
import InnerResultCard from './InnerResultCard.vue'
import InnerWuyunPanel from './InnerWuyunPanel.vue'
import { useInnerCalc } from './useInnerCalc'

const { variants, variant, meta, inputs, result, reset } = useInnerCalc()

const activeTab = ref<'rating' | 'equipment' | 'pvp'>('rating')
const advancedOpen = ref(false)

const cards = computed(() =>
  variant.value === 'chaoguang'
    ? [
        { title: '第一套', primary: 'anti' as const, showEmpty: false, wuyunTitle: '第一套抗拆武蕴灵窍' },
        { title: '第二套', primary: 'empty' as const, showEmpty: false, wuyunTitle: '第二套空拆武蕴灵窍' },
      ]
    : [
        { title: '第一套', primary: 'anti' as const, showEmpty: true, wuyunTitle: '第一套武蕴灵窍' },
        { title: '第二套', primary: 'anti' as const, showEmpty: true, wuyunTitle: '第二套武蕴灵窍' },
      ],
)

function applyTrial(setIndex: 0 | 1) {
  const set = inputs.sets[setIndex]
  for (const eq of trialEquivalents(inputs.trial)) {
    const list = eq.target === 'attack' ? set.attack : set.defense
    list[eq.index] = eq.value
  }
  ElMessage.success(`已把试用内功等价词条填入${setIndex === 0 ? '第一套' : '第二套'}词条区`)
}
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
  margin-bottom: 12px;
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

.calc-tabs :deep(.el-tabs__header) {
  margin-bottom: 14px;
}

.calc-tabs :deep(.el-tabs__item) {
  font-family: var(--font-serif);
  letter-spacing: 1px;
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

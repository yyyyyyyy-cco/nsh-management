<!-- 高级设置抽屉：共用参数 / 两套模型配置 / 试用内功 -->
<template>
  <el-drawer v-model="open" size="min(720px, 92vw)" :with-header="false" class="adv-drawer">
    <div class="adv-head">
      <div>
        <h2>高级设置</h2>
        <p>面板基准、伤害占比、技能与增益开关；默认值取自计算器表格，改乱了可点「恢复表内默认」</p>
      </div>
      <el-button link size="small" @click="open = false">关闭</el-button>
    </div>

    <el-tabs v-model="tab" class="adv-tabs">
      <el-tab-pane label="共用参数" name="shared">
        <InnerModelConfigForm v-model="advanced.shared" :groups="SHARED_GROUPS" :options="options" />
      </el-tab-pane>
      <el-tab-pane label="第一套模型" name="set0">
        <InnerModelConfigForm v-model="advanced.sets[0]" :groups="SET_GROUPS" :options="options" />
      </el-tab-pane>
      <el-tab-pane label="第二套模型" name="set1">
        <InnerModelConfigForm v-model="advanced.sets[1]" :groups="SET_GROUPS" :options="options" />
      </el-tab-pane>
      <el-tab-pane label="试用内功" name="trial">
        <el-card shadow="never" class="trial-card">
          <p class="trial-hint">
            填入一件「试用内功」的面板数值，换算为等价词条数值后，可一键填入某一套的词条区（内外防按大攻计）。
          </p>
          <div class="trial-grid">
            <label v-for="f in TRIAL_FIELDS" :key="f.key" class="trial-field">
              <span>{{ f.label }}</span>
              <el-input-number
                :model-value="Number(trial[f.key] ?? 0)"
                :controls="false"
                :min="0"
                size="small"
                class="trial-field__input"
                @update:model-value="(v: number | undefined | null) => setTrial(f.key, v)"
              />
            </label>
          </div>
          <div class="trial-equiv">
            <div v-for="eq in equivalents" :key="eq.label" class="trial-equiv__row">
              <span>{{ eq.label }}</span>
              <b>{{ fmtNum(eq.value) }}</b>
            </div>
          </div>
          <div class="trial-actions">
            <el-button size="small" type="primary" plain @click="emit('applyTrial', 0)">填入第一套词条</el-button>
            <el-button size="small" type="primary" plain @click="emit('applyTrial', 1)">填入第二套词条</el-button>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  SET_GROUPS,
  SHARED_GROUPS,
  TRIAL_FIELDS,
  trialEquivalents,
  type AdvancedInputs,
  type TrialFieldKey,
  type TrialInputs,
} from '@/utils/innerCalc'
import { fmtNum } from './format'
import InnerModelConfigForm from './InnerModelConfigForm.vue'

const open = defineModel<boolean>('open', { required: true })
const advanced = defineModel<AdvancedInputs>('advanced', { required: true })
const trial = defineModel<TrialInputs>('trial', { required: true })
defineProps<{ options: { coop: string[]; ultimate: string[] } }>()
const emit = defineEmits<{ applyTrial: [setIndex: 0 | 1] }>()

const tab = ref('shared')
const equivalents = computed(() => trialEquivalents(trial.value))

function setTrial(key: TrialFieldKey, value?: number | null) {
  trial.value[key] = value ?? 0
}
</script>

<style scoped>
.adv-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--edge-soft);
}

.adv-head h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 1px;
  color: var(--ink-900);
}

.adv-head p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--ink-400);
}

.adv-tabs {
  margin-top: 6px;
}

.trial-card {
  border: 1px solid var(--edge-soft);
}

.trial-hint {
  margin: 0 0 12px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--ink-500);
}

.trial-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px 12px;
}

.trial-field {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.trial-field__input {
  flex: 1;
  min-width: 0;
}

.trial-field__input :deep(.el-input__inner) {
  text-align: right;
}

.trial-equiv {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 18px;
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px dashed var(--edge-strong);
  border-radius: var(--radius-md);
  background: var(--ink-bg-paper);
}

.trial-equiv__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  color: var(--ink-600);
}

.trial-equiv__row b {
  font-family: var(--font-num);
  font-size: 14px;
  color: var(--gold-700);
}

.trial-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

@media (max-width: 560px) {
  .trial-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

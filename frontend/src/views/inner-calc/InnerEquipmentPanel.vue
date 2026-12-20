<!-- 装备换装对比：两套基准 × 12 部位原套路/新套路选择，实时输出换装收益与推荐 -->
<template>
  <div class="equip">
    <el-card shadow="never" class="equip-pick">
      <template #header>
        <div class="equip-head">
          <div class="equip-head__title">
            <span class="equip-title">装备换装对比</span>
            <el-radio-group v-model="setIndex" size="small">
              <el-radio-button :value="0">第一套基准</el-radio-button>
              <el-radio-button :value="1">第二套基准</el-radio-button>
            </el-radio-group>
          </div>
          <span class="equip-hint">选择要替换的部位（原套路 → 新套路），按当前模型与搭配实时计算换装收益</span>
        </div>
      </template>

      <div v-for="group in groups" :key="group.key" class="equip-group">
        <p class="equip-group__title">{{ group.title }}</p>
        <div class="equip-list">
          <div
            v-for="slot in group.slots"
            :key="slot.key"
            class="equip-row"
            :class="{ 'equip-row--changed': isChanged(slot.key) }"
          >
            <span class="equip-row__slot">{{ slot.label }}</span>
            <el-select
              :model-value="selections[slot.key]?.old || ''"
              size="small"
              class="equip-row__select"
              @update:model-value="(v: unknown) => update(slot.key, 'old', v)"
            >
              <el-option v-for="opt in options[slot.key] ?? []" :key="opt" :label="opt" :value="opt" />
            </el-select>
            <span class="equip-row__arrow">→</span>
            <el-select
              :model-value="selections[slot.key]?.new || ''"
              size="small"
              class="equip-row__select"
              @update:model-value="(v: unknown) => update(slot.key, 'new', v)"
            >
              <el-option v-for="opt in options[slot.key] ?? []" :key="opt" :label="opt" :value="opt" />
            </el-select>
          </div>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="equip-result">
      <div class="verdict">
        <div>
          <p class="verdict__label">换装结论</p>
          <p class="verdict__value" :class="res.recommended === '推荐' ? 'is-good' : 'is-bad'">
            {{ res.recommended || '—' }}
          </p>
        </div>
        <div class="verdict__score">
          <span>综合换装收益</span>
          <b>{{ fmtScore(res.combined) }}</b>
        </div>
      </div>

      <div class="totals">
        <div class="total">
          <span>输出维度</span>
          <b :class="signClass(res.outputTotal)">{{ fmtPercent(res.outputTotal) }}</b>
          <em>权重 {{ fmtPercent(res.outputWeight, 0) }}</em>
        </div>
        <div class="total">
          <span>坦度维度</span>
          <b :class="signClass(res.tankTotal)">{{ fmtPercent(res.tankTotal) }}</b>
          <em>权重 {{ fmtPercent(res.tankWeight, 0) }}</em>
        </div>
      </div>

      <div class="breakdown">
        <div class="col">
          <p class="col__title">输出维度收益</p>
          <div v-for="row in res.outputRows" :key="row.label" class="gain-row">
            <span>{{ row.label }}</span>
            <b :class="signClass(row.gain)">{{ fmtPercent(row.gain) }}</b>
          </div>
        </div>
        <div class="col">
          <p class="col__title">坦度维度收益</p>
          <div v-for="row in res.tankRows" :key="row.label" class="gain-row">
            <span>{{ row.label }}</span>
            <b :class="signClass(row.gain)">{{ fmtPercent(row.gain) }}</b>
          </div>
        </div>
      </div>
      <p class="note">输出/坦度维度按单条属性收益加权合成（100 分 ≈ 1% 收益）；数值随面板、词条与高级设置联动。</p>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { EQUIPMENT_SLOTS, type EquipmentInputs, type RatingResult } from '@/utils/innerCalc'
import { fmtPercent, fmtScore } from './format'

const model = defineModel<EquipmentInputs>('equipment', { required: true })
const props = defineProps<{ result: RatingResult }>()

const setIndex = ref<0 | 1>(0)
const res = computed(() => props.result.equipment[setIndex.value])
const selections = computed(() => model.value[setIndex.value])
const options = computed(() => props.result.equipmentOptions)

const groups = computed(() => [
  { key: 'weapon', title: '武器', slots: EQUIPMENT_SLOTS.filter((s) => s.group === 'weapon') },
  { key: 'armor', title: '防具', slots: EQUIPMENT_SLOTS.filter((s) => s.group === 'armor') },
  { key: 'jewelry', title: '首饰', slots: EQUIPMENT_SLOTS.filter((s) => s.group === 'jewelry') },
])

function isChanged(slotKey: string): boolean {
  const choice = selections.value[slotKey]
  return !!choice && choice.old !== choice.new
}

function update(slotKey: string, side: 'old' | 'new', value: unknown) {
  const choice = selections.value[slotKey]
  if (!choice || typeof value !== 'string') return
  choice[side] = value
}

function signClass(value: number): string {
  if (!Number.isFinite(value) || value === 0) return 'is-zero'
  return value > 0 ? 'is-good' : 'is-bad'
}
</script>

<style scoped src="./equipmentPanel.css"></style>

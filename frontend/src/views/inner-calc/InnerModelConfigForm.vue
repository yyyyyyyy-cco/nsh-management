<!-- 高级设置表单：按分组渲染数字 / 百分比 / 下拉 / 开关字段 -->
<template>
  <div class="cfg-form">
    <section v-for="group in groups" :key="group.key" class="cfg-group">
      <header class="cfg-group__head">
        <h3>{{ group.title }}</h3>
        <span v-if="group.hint">{{ group.hint }}</span>
      </header>
      <div class="cfg-grid" :class="{ 'cfg-grid--bool': group.fields.every((f) => f.kind === 'bool') }">
        <div v-for="field in group.fields" :key="field.key" class="cfg-field">
          <span class="cfg-field__label">{{ field.label }}</span>
          <el-switch
            v-if="field.kind === 'bool'"
            :model-value="model[field.key] === '有'"
            size="small"
            @update:model-value="(v: unknown) => setValue(field, v ? '有' : '无')"
          />
          <el-select
            v-else-if="field.kind === 'select'"
            :model-value="String(model[field.key] ?? '')"
            size="small"
            class="cfg-field__control"
            @update:model-value="(v: unknown) => setValue(field, typeof v === 'string' ? v : '')"
          >
            <el-option v-for="opt in optionsOf(field)" :key="opt" :label="opt" :value="opt" />
          </el-select>
          <div v-else class="cfg-field__num">
            <el-input-number
              :model-value="displayValue(field)"
              :controls="false"
              :min="0"
              size="small"
              class="cfg-field__input"
              @update:model-value="(v: number | undefined | null) => setNumber(field, v)"
            />
            <span v-if="field.kind === 'pct'" class="cfg-field__unit">%</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { FieldValue, ModelFieldDef, ModelGroupDef } from '@/utils/innerCalc'

const model = defineModel<Record<string, FieldValue>>({ required: true })
const props = defineProps<{
  groups: ModelGroupDef[]
  options: { coop: string[]; ultimate: string[] }
}>()

function optionsOf(field: ModelFieldDef): string[] {
  if (field.optionsKey === 'coop') return props.options.coop
  if (field.optionsKey === 'ultimate') return props.options.ultimate
  return field.options ?? []
}

function displayValue(field: ModelFieldDef): number {
  const raw = model.value[field.key]
  const value = typeof raw === 'number' ? raw : 0
  return field.kind === 'pct' ? Math.round(value * 100 * 1e6) / 1e6 : value
}

function setValue(field: ModelFieldDef, value: FieldValue) {
  model.value[field.key] = value
}

function setNumber(field: ModelFieldDef, value?: number | null) {
  const v = value ?? 0
  model.value[field.key] = field.kind === 'pct' ? Number((v / 100).toPrecision(12)) : v
}
</script>

<style scoped>
.cfg-group {
  padding: 12px 14px;
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-md);
  background: var(--ink-bg-paper);
}

.cfg-group + .cfg-group {
  margin-top: 10px;
}

.cfg-group__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-bottom: 10px;
}

.cfg-group__head h3 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--gold-700);
}

.cfg-group__head span {
  font-size: 11.5px;
  color: var(--ink-400);
}

.cfg-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 8px 14px;
}

.cfg-grid--bool {
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
}

.cfg-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
}

.cfg-field__label {
  flex-shrink: 0;
  font-size: 12.5px;
  color: var(--ink-600);
}

.cfg-field__control {
  flex: 1;
  min-width: 0;
}

.cfg-field__num {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  justify-content: flex-end;
}

.cfg-field__input {
  width: 86px;
}

.cfg-field__input :deep(.el-input__inner) {
  text-align: right;
}

.cfg-field__unit {
  font-size: 11.5px;
  color: var(--ink-400);
}
</style>

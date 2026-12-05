<!-- 常驻表成员下拉：选项按职业分组，可点选职业或输入姓名/职业过滤。 -->
<template>
  <el-select
    :model-value="modelValue"
    size="small"
    :placeholder="placeholder"
    clearable
    filterable
    @update:model-value="(v: number | null) => emit('update:modelValue', v)"
  >
    <template #label="{ value }">
      <span>{{ nameOf(value) }}</span>
    </template>
    <template #header>
      <div class="prof-filter">
        <span
          v-for="chip in profChips"
          :key="chip || '__all__'"
          class="prof-chip"
          :class="{ active: profFilter === chip }"
          @click.stop="profFilter = chip"
        >
          {{ chip || '全部' }}
        </span>
      </div>
    </template>
    <el-option-group v-for="pg in visibleGroups" :key="pg.label" :label="pg.label">
      <el-option
        v-for="m in pg.members"
        :key="m.member_id"
        :value="m.member_id"
        :label="`${m.member_name}（${m.profession}）`"
      >
        <span class="option-row">
          <span>{{ m.member_name }}</span>
          <span class="option-prof">{{ m.profession }}</span>
        </span>
      </el-option>
    </el-option-group>
  </el-select>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { LineupTemplateMember } from '@/types/lineup'

interface MemberGroup {
  label: string
  members: LineupTemplateMember[]
}

const props = defineProps<{
  modelValue: number | null
  groups: MemberGroup[]
  placeholder: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

/** 点选式职业筛选：空串表示全部。 */
const profFilter = ref('')

const profChips = computed(() => ['', ...props.groups.map((g) => g.label)])

const visibleGroups = computed(() => props.groups.filter((g) => !profFilter.value || g.label === profFilter.value))

const memberMap = computed(() => {
  const map = new Map<number, LineupTemplateMember>()
  for (const group of props.groups) {
    for (const member of group.members) map.set(member.member_id, member)
  }
  return map
})

/** 选项 label 含职业（用于搜索过滤），选中回显只显示姓名。 */
function nameOf(value: unknown): string {
  return typeof value === 'number' ? (memberMap.value.get(value)?.member_name ?? '') : ''
}
</script>

<style scoped>
.prof-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 300px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--edge-faint);
}

.prof-chip {
  padding: 1px 8px;
  border: 1px solid var(--edge-faint);
  border-radius: 10px;
  background: var(--ink-bg-cream);
  color: var(--ink-500);
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
  user-select: none;
}

.prof-chip:hover {
  border-color: var(--gold-300);
  color: var(--gold-700);
}

.prof-chip.active {
  border-color: var(--gold-300);
  background: var(--gold-50);
  color: var(--gold-700);
  font-weight: 700;
}

.option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.option-prof {
  color: var(--ink-400);
  font-size: 11px;
}
</style>

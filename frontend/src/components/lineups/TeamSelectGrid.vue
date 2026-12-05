<!-- 小队多选网格：导入历史排表与常驻表共用（4 分组 × 队伍卡片）。 -->
<template>
  <div class="team-toolbar">
    <span class="hint">选择要导入的小队（可多选）：</span>
    <span class="team-toolbar__actions">
      <el-button link type="primary" size="small" @click="selectAll">全选</el-button>
      <el-button link size="small" @click="clearAll">清空</el-button>
    </span>
  </div>

  <div class="group-list">
    <div v-for="g in groups" :key="g.category" class="team-group" :class="`team-group--${g.type}`">
      <div class="team-group__header">
        <span class="team-group__dot" />
        {{ g.label }}
        <span class="team-group__meta">{{ g.teams.length }}队 · 6人</span>
      </div>
      <div class="team-grid">
        <label
          v-for="t in g.teams"
          :key="t.category + t.team_index"
          class="team-card"
          :class="{ selected: isSelected(t.category, t.team_index) }"
        >
          <el-checkbox
            :model-value="isSelected(t.category, t.team_index)"
            @change="(v: boolean | string | number) => toggleTeam(t.category, t.team_index, !!v)"
          >
            <span class="team-card__title">{{ t.category }} {{ t.team_index + 1 }} 队</span>
          </el-checkbox>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface TeamRef {
  category: string
  team_index: number
}

const props = defineProps<{ teams: TeamRef[]; modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

/** 四大分组（与排表页一致）。 */
const GROUPS = [
  { category: '进攻1', label: '进攻一', type: 'attack' },
  { category: '进攻2', label: '进攻二', type: 'attack' },
  { category: '防守1', label: '防守一', type: 'defense' },
  { category: '防守2', label: '防守二', type: 'defense' },
]

const groups = computed(() =>
  GROUPS.map((g) => ({
    ...g,
    teams: props.teams.filter((t) => t.category === g.category).sort((a, b) => a.team_index - b.team_index),
  })),
)

const selected = computed(() => new Set(props.modelValue))

function isSelected(category: string, teamIndex: number): boolean {
  return selected.value.has(teamKey(category, teamIndex))
}

function teamKey(category: string, teamIndex: number): string {
  return `${category}:${teamIndex}`
}

function toggleTeam(category: string, teamIndex: number, checked: boolean) {
  const next = new Set(props.modelValue)
  if (checked) next.add(teamKey(category, teamIndex))
  else next.delete(teamKey(category, teamIndex))
  emit('update:modelValue', [...next])
}

function selectAll() {
  emit(
    'update:modelValue',
    props.teams.map((t) => teamKey(t.category, t.team_index)),
  )
}

function clearAll() {
  emit('update:modelValue', [])
}
</script>

<style scoped>
.hint {
  color: var(--ink-500);
  font-size: 13px;
  margin: 0;
}

.team-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
}

.team-toolbar__actions {
  display: flex;
  gap: 4px;
}

.group-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 10px;
  max-height: 380px;
  overflow: auto;
  padding-right: 4px;
}

.team-group {
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--ink-bg-paper);
  /* 禁止 flex 压缩：窄屏单列时内容超高的分组若被压缩，会因 overflow: hidden 裁掉小队标签 */
  flex-shrink: 0;
}

.team-group--attack {
  border-color: var(--gold-200);
}

.team-group--defense {
  border-color: #d5dfe8;
}

.team-group__header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: var(--gold-50);
  border-bottom: 1px solid var(--gold-100);
  font-weight: 700;
  font-size: 13px;
  color: var(--gold-700);
  letter-spacing: 1px;
}

.team-group--defense .team-group__header {
  background: #eef3f8;
  border-bottom-color: #dde6ee;
  color: var(--indigo);
}

.team-group__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--gold-gradient);
}

.team-group--defense .team-group__dot {
  background: linear-gradient(135deg, #7b9cc0, var(--indigo));
}

.team-group__meta {
  margin-left: auto;
  font-size: 11px;
  font-weight: 400;
  color: var(--ink-400);
  letter-spacing: 0;
}

.team-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 12px 14px;
}

.team-group--defense .team-grid {
  grid-template-columns: repeat(2, 1fr);
}

.team-card {
  border: 1px solid var(--edge-faint);
  border-radius: var(--radius-md);
  padding: 8px 10px;
  background: var(--ink-bg-cream);
  cursor: pointer;
  transition:
    border-color var(--dur-fast),
    box-shadow var(--dur-fast);
}

.team-card:hover {
  border-color: var(--gold-300);
  box-shadow: var(--shadow-sm);
}

.team-card.selected {
  border-color: var(--gold-400);
  background: var(--gold-50);
}

.team-card__title {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-700);
}

/* ===== 移动端适配 ===== */
@media (max-width: 768px) {
  .team-toolbar {
    flex-wrap: wrap;
    gap: 4px;
  }

  .team-grid,
  .team-group--defense .team-grid {
    grid-template-columns: 1fr;
  }
}
</style>

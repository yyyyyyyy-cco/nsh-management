<!-- 常驻表编辑：每个位置设置首发与替补；导入时首发缺席自动上替补。 -->
<template>
  <el-dialog
    v-model="visible"
    title="编辑常驻表"
    width="min(920px, 96vw)"
    append-to-body
    :close-on-click-modal="false"
    :before-close="requestClose"
  >
    <div class="tip-row">
      <p class="dialog-tip">
        每个位置可设首发与替补：导入时首发不在本场出勤库则自动上替补；同一成员可出现在多个位置，导入时按顺序去重。下拉框内可点选职业，或输入姓名/职业快速筛选。
      </p>
      <el-tag v-if="dirty" type="warning" effect="light" size="small" class="dirty-tag">未保存</el-tag>
    </div>

    <SkeletonTable v-if="loading" variant="table" :rows="6" />
    <EmptyState v-else-if="!members.length" description="常驻库暂无成员" :image-size="72" />

    <el-collapse v-else v-model="activeGroups" class="group-collapse">
      <el-collapse-item v-for="group in groups" :key="group.category" :name="group.category">
        <template #title>
          <span class="group-title" :class="`group-title--${group.type}`">{{ group.label }}</span>
          <span class="group-meta">{{ group.teams.length }} 队 · {{ group.teams.length * 6 }} 个位置</span>
        </template>
        <div class="team-list">
          <div v-for="team in group.teams" :key="team.team_index" class="team-block">
            <div class="team-name">{{ group.category }} {{ team.team_index + 1 }} 队</div>
            <div v-for="slot in team.slots" :key="slot.slot_index" class="slot-row">
              <span class="slot-no">{{ slot.slot_index + 1 }}</span>
              <LineupTemplateMemberSelect
                v-model="slot.member_id"
                class="slot-select"
                :groups="memberGroups"
                placeholder="首发"
              />
              <LineupTemplateMemberSelect
                v-model="slot.backup_member_id"
                class="slot-select"
                :groups="memberGroups"
                placeholder="替补"
              />
            </div>
          </div>
        </div>
      </el-collapse-item>
    </el-collapse>

    <template #footer>
      <el-button :icon="Download" :loading="exporting" :disabled="loading" @click="onExportImage">导出图片</el-button>
      <el-button @click="requestClose()">取消</el-button>
      <el-button type="primary" :loading="saving" @click="onSave">保存常驻表</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'

import {
  exportLineupTemplateImage,
  getLineupTemplate,
  getLineupTemplateMembers,
  saveLineupTemplate,
} from '@/api/lineups'
import type { LineupTemplateMember, LineupTemplateTeam } from '@/types/lineup'
import { useAuthStore } from '@/stores/auth'
import { PROF_ORDER } from '@/utils/constants'
import SkeletonTable from '@/components/common/SkeletonTable.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import LineupTemplateMemberSelect from './LineupTemplateMemberSelect.vue'

const visible = defineModel<boolean>({ required: true })
const emit = defineEmits<{ saved: [] }>()

const loading = ref(false)
const saving = ref(false)
const exporting = ref(false)
/** 加载时的数据快照（JSON），用于判断是否有未保存改动。 */
const snapshot = ref('')
const teams = ref<LineupTemplateTeam[]>([])
const members = ref<LineupTemplateMember[]>([])
const activeGroups = ref<string[]>(['进攻1'])

const GROUPS = [
  { category: '进攻1', label: '进攻一', type: 'attack' },
  { category: '进攻2', label: '进攻二', type: 'attack' },
  { category: '防守1', label: '防守一', type: 'defense' },
  { category: '防守2', label: '防守二', type: 'defense' },
]

const groups = computed(() =>
  GROUPS.map((g) => ({
    ...g,
    teams: teams.value.filter((t) => t.category === g.category).sort((a, b) => a.team_index - b.team_index),
  })),
)

/** 成员按职业展示顺序分组；未知职业归入「其他」。 */
const memberGroups = computed(() => {
  const order = [...PROF_ORDER, '其他']
  const grouped = new Map<string, LineupTemplateMember[]>()
  for (const member of members.value) {
    const key = order.includes(member.profession) ? member.profession : '其他'
    const list = grouped.get(key) ?? []
    list.push(member)
    grouped.set(key, list)
  }
  return order.filter((p) => grouped.has(p)).map((p) => ({ label: p, members: grouped.get(p)! }))
})

/** 是否有未保存改动（加载完成前不算）。 */
const dirty = computed(() => snapshot.value !== '' && JSON.stringify(teams.value) !== snapshot.value)

async function load() {
  loading.value = true
  try {
    const [template, options] = await Promise.all([getLineupTemplate(), getLineupTemplateMembers()])
    teams.value = structuredClone(template.data)
    members.value = options
    snapshot.value = JSON.stringify(teams.value)
  } finally {
    loading.value = false
  }
}

/** 关闭入口（X / 遮罩 / 取消）：有未保存改动时二次确认。 */
async function requestClose(done?: () => void) {
  if (dirty.value) {
    try {
      await ElMessageBox.confirm('常驻表有未保存的改动，确定关闭吗？', '提示', {
        confirmButtonText: '放弃改动',
        cancelButtonText: '继续编辑',
        type: 'warning',
      })
    } catch {
      return
    }
  }
  if (done) done()
  else visible.value = false
}

async function onSave() {
  saving.value = true
  try {
    await saveLineupTemplate({ data: teams.value })
    ElMessage.success('常驻表已保存')
    emit('saved')
    visible.value = false
  } finally {
    saving.value = false
  }
}

/** 一键导出当前编辑内容为 PNG（未保存的改动也包含在内）。 */
async function onExportImage() {
  exporting.value = true
  try {
    const blob = await exportLineupTemplateImage(teams.value)
    const guildName = (useAuthStore().user?.guild_name || '未命名帮会').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    const tag = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `常驻表_${guildName}_${tag}.png`
    link.click()
    URL.revokeObjectURL(url)
    ElMessage.success('常驻表图片已导出')
  } catch {
    ElMessage.error('导出失败，请稍后重试')
  } finally {
    exporting.value = false
  }
}

watch(visible, (open) => {
  if (open) load()
})
</script>

<style scoped>
.dialog-tip {
  color: var(--ink-500);
  font-size: 13px;
  margin: 0 0 12px;
  line-height: 1.6;
}

.tip-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.tip-row .dialog-tip {
  flex: 1;
  margin-bottom: 0;
}

.dirty-tag {
  flex-shrink: 0;
  margin-top: 2px;
}

.group-collapse {
  border: none;
}

.group-title {
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--gold-700);
}

.group-title--defense {
  color: var(--indigo);
}

.group-meta {
  margin-left: auto;
  margin-right: 12px;
  font-size: 11px;
  color: var(--ink-400);
}

.team-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
  padding: 4px 2px;
}

.team-block {
  border: 1px solid var(--edge-soft);
  border-radius: var(--radius-md);
  background: var(--ink-bg-cream);
  padding: 10px;
}

.team-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--ink-700);
  margin-bottom: 8px;
}

.slot-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.slot-row:last-child {
  margin-bottom: 0;
}

.slot-no {
  width: 16px;
  flex-shrink: 0;
  text-align: center;
  font-size: 11px;
  color: var(--ink-400);
}

.slot-select {
  flex: 1;
  min-width: 0;
}

@media (max-width: 768px) {
  .team-list {
    grid-template-columns: 1fr;
  }
}
</style>

<!-- 导入排表：来源可选常驻表或历史赛程，按小队多选导入。 -->
<template>
  <el-dialog v-model="visible" title="导入排表" width="min(760px, 94vw)" append-to-body :close-on-click-modal="false">
    <SkeletonTable v-if="showSkeleton" variant="table" :rows="5" />

    <template v-else>
      <!-- 第一步：选择来源（常驻表 / 历史赛程） -->
      <p class="dialog-tip">选择来源：</p>
      <el-select v-model="selectedSource" placeholder="请选择来源" style="width: 100%">
        <el-option :value="TEMPLATE_ID" label="常驻表（最常用阵容）" />
        <el-option v-for="h in history" :key="h.schedule_id" :value="h.schedule_id" :label="scheduleLabel(h)" />
      </el-select>

      <!-- 第二步：按小队多选 -->
      <template v-if="selectedSource !== null">
        <div v-if="isTemplate" class="template-bar">
          <el-tag v-if="templateEmpty" type="warning" effect="light" size="small"
            >常驻表尚未设置（可在常驻库页设置）</el-tag
          >
          <span v-else class="template-bar__tip">已设置 {{ templatePlaced }} 个位置的首发/替补</span>
        </div>

        <TeamSelectGrid v-model="selectedTeams" :teams="currentTeams" />

        <p class="dialog-hint">
          <template v-if="isTemplate">
            导入规则：每个位置首发在本场出勤库则上首发；否则替补在出勤库则上替补；都不在则留空。同一成员只排入一次，未选中的小队不受影响。
          </template>
          <template v-else>
            导入规则：仅当前候选池（出勤正常）中出现的成员按原位置排入，未出现的槽位留空，其余小队不受影响。
          </template>
        </p>
      </template>
    </template>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :disabled="selectedTeams.length === 0" :loading="saving" @click="onConfirm">
        确认导入（{{ selectedTeams.length }} 个小队）
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { useSkeletonLoading } from '@/composables/useSkeletonLoading'
import SkeletonTable from '@/components/common/SkeletonTable.vue'

import { getLineupHistory, getLineupTemplate, importLineup, importLineupTemplate } from '@/api/lineups'
import type { LineupHistoryItem, LineupTemplateInfo } from '@/types/lineup'
import TeamSelectGrid from './TeamSelectGrid.vue'

const props = defineProps<{ scheduleId: number }>()
const emit = defineEmits<{ imported: [] }>()
const visible = defineModel<boolean>({ required: true })

/** 下拉中「常驻表」的固定选项值（历史赛程使用真实 schedule_id，均 > 0）。 */
const TEMPLATE_ID = 0

const loading = ref(false)
const showSkeleton = useSkeletonLoading(loading)
const saving = ref(false)
const history = ref<LineupHistoryItem[]>([])
const template = ref<LineupTemplateInfo | null>(null)
const selectedSource = ref<number | null>(null)
const selectedTeams = ref<string[]>([])

const isTemplate = computed(() => selectedSource.value === TEMPLATE_ID)

const currentTeams = computed(() => {
  if (isTemplate.value) return template.value?.data ?? []
  return history.value.find((h) => h.schedule_id === selectedSource.value)?.teams ?? []
})

const templateEmpty = computed(
  () =>
    !template.value?.data.some((team) =>
      team.slots.some((slot) => slot.member_id !== null || slot.backup_member_id !== null),
    ),
)

const templatePlaced = computed(() => {
  let count = 0
  for (const team of template.value?.data ?? []) {
    for (const slot of team.slots) {
      if (slot.member_id !== null || slot.backup_member_id !== null) count += 1
    }
  }
  return count
})

function scheduleLabel(h: LineupHistoryItem): string {
  return `vs ${h.opponent} · ${dayjs(h.match_time).format('MM-DD HH:mm')}`
}

/** 切换来源时清空已选小队。 */
watch(selectedSource, () => {
  selectedTeams.value = []
})

watch(visible, async (v) => {
  if (!v) return
  loading.value = true
  selectedSource.value = null
  selectedTeams.value = []
  try {
    const [historyItems, templateInfo] = await Promise.all([getLineupHistory(props.scheduleId), getLineupTemplate()])
    history.value = historyItems
    template.value = templateInfo
  } finally {
    loading.value = false
  }
})

async function onConfirm() {
  if (selectedSource.value === null || selectedTeams.value.length === 0) return
  saving.value = true
  try {
    const res = isTemplate.value
      ? await importLineupTemplate(props.scheduleId, { team_keys: selectedTeams.value })
      : await importLineup(props.scheduleId, {
          source_schedule_id: selectedSource.value,
          team_keys: selectedTeams.value,
        })
    ElMessage.success(res.message)
    visible.value = false
    emit('imported')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.dialog-tip {
  color: var(--ink-500);
  font-size: 13px;
  margin: 0 0 8px;
}

.template-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
}

.template-bar__tip {
  font-size: 12px;
  color: var(--ink-400);
}

.dialog-hint {
  margin-top: 12px;
  font-size: 12px;
  color: var(--ink-400);
  line-height: 1.6;
}
</style>

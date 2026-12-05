<template>
  <div class="member-list">
    <el-tabs v-model="activeTab" class="member-tabs" @tab-change="onTabChange">
      <el-tab-pane label="成员列表" name="list">
        <el-card shadow="never" class="page-card">
          <MemberStatsBar :show-skeleton="showSkeleton" :stats="stats" :total="total" />
          <ProfessionShortage :refresh-key="shortageRefreshKey" />
          <MemberToolbar
            :query="query"
            :exporting="exporting"
            :selected-count="selectedIds.length"
            @search="handleSearch"
            @create="openForm()"
            @import="importVisible = true"
            @export="openExport"
            @open-template="templateVisible = true"
            @batch-delete="onBatchDelete"
          />
          <MemberTablePanel
            :is-mobile="isMobile"
            :loading="loading"
            :show-skeleton="showSkeleton"
            :items="items"
            :total="total"
            :selected-ids="selectedIds"
            :query="query"
            @selection-change="onSelectionChange"
            @toggle-select="toggleSelect"
            @sort-change="onSortChange"
            @edit="openForm"
            @delete="onDelete"
            @detail="goDetail"
            @reload="load"
          />
        </el-card>
      </el-tab-pane>
      <el-tab-pane label="出勤率统计" name="rate">
        <AttendanceRatePanel />
      </el-tab-pane>
      <!-- 改名审核：仅严格管理员（developer 虽可进入本页，但审核接口对新功能一律 403） -->
      <el-tab-pane v-if="isStrictAdmin" label="改名审核" name="game-id-requests">
        <GameIdReviewPanel @reviewed="load" />
      </el-tab-pane>
    </el-tabs>

    <MemberFormDialog v-model="formVisible" :member="editingMember" @success="load" />
    <MemberImportDialog v-model="importVisible" @success="load" />
    <LineupTemplateDialog v-model="templateVisible" />
    <MemberExportDialog
      v-model="exportVisible"
      :format="exportFormat"
      :default-statuses="defaultExportStatuses"
      :loading="exporting"
      @confirm="confirmExport"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { MEMBER_STATUSES } from '@/utils/constants'
import { useMemberList } from '@/composables/useMemberList'
import type { MemberInfo } from '@/types/member'
import AttendanceRatePanel from '@/components/members/AttendanceRatePanel.vue'
import GameIdReviewPanel from '@/components/members/GameIdReviewPanel.vue'
import LineupTemplateDialog from '@/components/members/LineupTemplateDialog.vue'
import MemberExportDialog from '@/components/members/MemberExportDialog.vue'
import MemberFormDialog from '@/components/members/MemberFormDialog.vue'
import MemberImportDialog from '@/components/members/MemberImportDialog.vue'
import MemberStatsBar from '@/components/members/MemberStatsBar.vue'
import MemberTablePanel from '@/components/members/MemberTablePanel.vue'
import MemberToolbar from '@/components/members/MemberToolbar.vue'
import ProfessionShortage from '@/components/members/ProfessionShortage.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// 严格管理员（不含 developer）：改名审核入口与接口权限保持一致
const isStrictAdmin = computed(() => auth.user?.role === 'admin')

const activeTab = ref('list')

// 支持从首页「出勤排行」跳转直达出勤率统计 Tab、从改名审核直达审核 Tab；刷新时从 URL 恢复
const TAB_NAMES = ['list', 'rate', 'game-id-requests']
if (typeof route.query.tab === 'string' && TAB_NAMES.includes(route.query.tab)) {
  activeTab.value = route.query.tab
}
// 非管理员不展示改名审核 Tab，避免 URL 残留导致空白
if (activeTab.value === 'game-id-requests' && !isStrictAdmin.value) {
  activeTab.value = 'list'
}

/** Tab 切换同步到 URL，刷新后保持当前 Tab。 */
function onTabChange(name: string | number) {
  router.replace({ query: { ...route.query, tab: String(name) } })
}

// 数据与操作逻辑（见 composables/useMemberList）
const {
  loading,
  showSkeleton,
  items,
  total,
  stats,
  selectedIds,
  shortageRefreshKey,
  exporting,
  query,
  load,
  handleSearch,
  onSortChange,
  onExport,
  onSelectionChange,
  toggleSelect,
  onDelete,
  onBatchDelete,
} = useMemberList()

// 移动端（≤768px，与 MainLayout 抽屉断点一致）渲染行列表，桌面端渲染表格
const mq = window.matchMedia('(max-width: 768px)')
const isMobile = ref(mq.matches)
const onMqChange = (e: MediaQueryListEvent) => {
  isMobile.value = e.matches
  selectedIds.value = [] // 形态切换时清空勾选，避免残留「看不见的已勾选」
}

const formVisible = ref(false)
const importVisible = ref(false)
const templateVisible = ref(false)
const editingMember = ref<MemberInfo | null>(null)
const exportVisible = ref(false)
const exportFormat = ref<'xlsx' | 'png'>('xlsx')

// 导出类型默认值：列表已按状态筛选时沿用该类型，否则全选
const defaultExportStatuses = computed(() => {
  const current = query.status
  if (current && MEMBER_STATUSES.some((item) => item.value === current)) return [current]
  return MEMBER_STATUSES.map((item) => item.value)
})

function openExport(format: 'xlsx' | 'png') {
  exportFormat.value = format
  exportVisible.value = true
}

async function confirmExport(statuses: string[]) {
  if (await onExport(exportFormat.value, statuses)) exportVisible.value = false
}

function openForm(member: MemberInfo | null = null) {
  editingMember.value = member
  formVisible.value = true
}

/** 进入成员详情页（点击成员 ID/名字） */
function goDetail(member: MemberInfo) {
  router.push({ name: 'member-detail', params: { id: member.id } })
}

onMounted(() => {
  mq.addEventListener('change', onMqChange)
  load()
})

onUnmounted(() => mq.removeEventListener('change', onMqChange))
</script>

<style scoped>
/* ===== 排序箭头强化：激活态放大并高亮，便于区分升/降序 ===== */
.member-list :deep(.caret-wrapper) {
  width: 20px;
  height: 34px;
}

.member-list :deep(.caret-wrapper .sort-caret) {
  border-width: 6px;
  left: 6px;
}

.member-list :deep(.caret-wrapper .sort-caret.ascending) {
  border-bottom-color: var(--gold-300);
  top: 4px;
}

.member-list :deep(.caret-wrapper .sort-caret.descending) {
  border-top-color: var(--gold-300);
  bottom: 6px;
}

.member-list :deep(.el-table__header th.ascending .sort-caret.ascending) {
  border-bottom-color: var(--gold-600);
}

.member-list :deep(.el-table__header th.descending .sort-caret.descending) {
  border-top-color: var(--gold-600);
}

.member-list :deep(.el-table__header th.is-sortable .cell) {
  color: var(--ink-800);
  font-weight: 600;
}

.member-list :deep(.el-table__header th.ascending .cell),
.member-list :deep(.el-table__header th.descending .cell) {
  color: var(--gold-700);
}

/* finesse · register=product · shell=member-list: row-list(≤768px) + toolbar grid(≤768px) 主操作满宽 + 2×2 + 44px 触控 */

/* ===== 移动端适配 ===== */
@media (max-width: 768px) {
  /* 卡片内边距收紧（对齐赛程详情/联赛总览），为行列表释放横向空间 */
  .page-card :deep(.el-card__body) {
    padding: 14px;
  }
}
</style>

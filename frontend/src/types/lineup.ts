/** 排表类型定义。 */

export interface LineupSlot {
  slot_index: number
  member_id: number | null
  member_name: string
  remark: string
  profession?: string | null
}

export interface LineupTeam {
  category: string
  team_index: number
  slots: LineupSlot[]
}

export interface LineupInfo {
  id: number
  schedule_id: number
  data: LineupTeam[]
  title_remark: string
  groups_remark: Record<string, string>
  updated_at: string
}

export interface LineupCandidate {
  member_id: number | null
  member_name: string
  profession: string
  member_status: 'formal' | 'substitute' | 'external' | 'filler' | 'deleted'
  attendance_remark: string | null
}

/** 历史排表条目（含完整排表数据，供导入预览）。 */
export interface LineupHistoryItem {
  schedule_id: number
  opponent: string
  match_time: string
  teams: LineupTeam[]
}

/** 常驻表槽位：首发 + 替补两个候选人（均可为空）。 */
export interface LineupTemplateSlot {
  slot_index: number
  member_id: number | null
  member_name: string
  backup_member_id: number | null
  backup_member_name: string
}

export interface LineupTemplateTeam {
  category: string
  team_index: number
  slots: LineupTemplateSlot[]
}

/** 帮会级常驻表（最常用阵容模板）。 */
export interface LineupTemplateInfo {
  id: number
  data: LineupTemplateTeam[]
  updated_at: string
}

/** 常驻表编辑器的成员选项（常驻库全量，含编外）。 */
export interface LineupTemplateMember {
  member_id: number
  member_name: string
  profession: string
  status: 'formal' | 'substitute' | 'external'
}

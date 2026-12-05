/** 排表接口。 */
import http from './http'
import type {
  LineupCandidate,
  LineupHistoryItem,
  LineupInfo,
  LineupTeam,
  LineupTemplateInfo,
  LineupTemplateMember,
  LineupTemplateTeam,
} from '@/types/lineup'

export function getLineup(scheduleId: number): Promise<LineupInfo> {
  return http.get(`/schedules/${scheduleId}/lineup`)
}

export interface LineupSavePayload {
  data: LineupTeam[]
  title_remark?: string
  groups_remark?: Record<string, string>
}

export function saveLineup(scheduleId: number, payload: LineupSavePayload): Promise<LineupInfo> {
  return http.put(`/schedules/${scheduleId}/lineup`, payload)
}

export function getLineupCandidates(scheduleId: number): Promise<LineupCandidate[]> {
  return http.get(`/schedules/${scheduleId}/lineup/candidates`)
}

/** 历史排表列表（本帮会有排表的其他赛程）。 */
export function getLineupHistory(scheduleId: number): Promise<LineupHistoryItem[]> {
  return http.get(`/schedules/${scheduleId}/lineup/history`)
}

/** 按小队导入历史排表（仅候选池成员，其余留空）。 */
export function importLineup(
  scheduleId: number,
  payload: { source_schedule_id: number; team_keys: string[] },
): Promise<{ message: string }> {
  return http.post(`/schedules/${scheduleId}/lineup/import`, payload)
}

/** 常驻表（帮会级最常用阵容模板）。 */
export function getLineupTemplate(): Promise<LineupTemplateInfo> {
  return http.get('/lineup-template')
}

export function saveLineupTemplate(payload: { data: LineupTemplateTeam[] }): Promise<LineupTemplateInfo> {
  return http.put('/lineup-template', payload)
}

/** 常驻表编辑器的成员选项（常驻库全量，含编外）。 */
export function getLineupTemplateMembers(): Promise<LineupTemplateMember[]> {
  return http.get('/lineup-template/members')
}

/** 按常驻表导入选中队伍（首发缺席自动上替补）。 */
export function importLineupTemplate(
  scheduleId: number,
  payload: { team_keys: string[] },
): Promise<{ message: string }> {
  return http.post(`/schedules/${scheduleId}/lineup/import-template`, payload)
}

/** 一键导出常驻表 PNG（导出当前编辑内容，无需先保存）。 */
export async function exportLineupTemplateImage(data: LineupTemplateTeam[]): Promise<Blob> {
  return http.post('/lineup-template/export-image', { data }, { responseType: 'blob' })
}

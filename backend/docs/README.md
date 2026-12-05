# 后端项目 开发文档

## 需求说明

### 功能概述
基于 FastAPI + SQLAlchemy + SQLite 的后端服务，为帮会联赛管理系统提供 RESTful API，涵盖认证、常驻库、联赛日程、出勤库、排表、录屏审核、数据分析、系统配置等模块。

### 业务目标
- 多帮会数据隔离（guild_id），每个帮会一个管理员账号 + 一个帮众共享账号
- JWT 认证 + 角色权限控制（developer/admin/member）
- 登录限流（5 次失败锁定 5 分钟）
- 全部业务规则按 database-design.md v1.12 落表

### 用户场景
- 开发者：创建帮会、派发账号、删除帮会、全局管理
- 管理员：登录、管理成员/赛程/出勤/排表、审核录屏、导入 CSV 分析、调整小队分配、系统配置
- 帮众：浏览联赛总览（录屏上传）、查看个人战绩与联赛日程（详情内录屏提交/数据分析只读）、提交录屏链接

## 开发计划

### 功能清单
- [x] 后端项目初始化、目录结构搭建（P0）
- [x] 依赖安装（FastAPI、SQLAlchemy、Pydantic、JWT、Alembic 等）（P0）
- [x] 数据库配置（异步连接、Session 管理）（P0）
- [x] 数据模型定义（13 张表，见 database-design.md v1.12）（P0）
- [x] Pydantic Schema 定义（P0）
- [x] 全局异常处理、CORS 配置（P0）
- [x] 认证模块：登录/登出/获取用户信息 + 登录限流（含未知账号锁定）（P0）
- [x] 常驻库 API（CRUD、搜索筛选、Excel 导入、出勤率统计、职业统计）（P1）
- [x] 联赛日程 API（CRUD、级联创建/删除）（P1）
- [x] 出勤库 API（导入成员/替补/补人、请假导入、状态管理、职业切换）（P1）
- [x] 排表 API（候选池、JSON 排表存取、导入历史排表、常驻表模板与首发/替补导入、标题/组备注）（P2）
- [x] 录屏审核 API（提交、审核、批量审核、全局进度）（P2）
- [x] 数据分析 API（CSV 导入解析、6 榜排行、职业 17 项统计、16 项衍生指标、阵营对比、小队分析）（P2）
- [x] 分析调整 API（小队分析内未排表成员→目标队伍临时分配，仅作用于分析视图）（P2）
- [x] 系统配置 API（职业配置、账号管理、帮会管理、开发者角色）（P2）
- [x] 个人战绩 API（玩家名搜索、按游戏 ID 聚合历史比赛数据与排名）（P2）
- [x] 系统日志 API（审计中间件自动落库写操作与 5xx、查询/统计/清理，仅开发者）（P2）
- [x] 游戏 ID 改名申请 API（帮众提交/成员历史、管理员审核列表与原子审核、经审核通过的新旧 ID 战绩关联）（P1）
- [x] Docker 部署（Dockerfile、docker-compose、deploy.sh、entrypoint.sh）（P2）

### 依赖关系
- 依赖 database-design.md v1.12（表结构）
- 依赖 tech-stack.md（技术选型、requirements.txt）
- 认证模块是其他所有 API 的前置（依赖注入校验 Token）
- 排表/录屏/分析依赖赛程模块的级联创建

## 进度跟踪


> **权威口径（2026-10-03，F-71）**：阶段完成度与模块状态以 `memory-bank/progress.md` 为**唯一权威**（`AGENTS.md §3.4`）；本节的勾选清单只用于跟踪**本端功能点**的实现情况，不复制进度权威。
### 当前状态
**状态**：已完成
**完成进度**：100%（全部功能模块开发完成）

### 已完成
- ✅ 项目初始化、目录结构、依赖安装（venv，Python 3.11；本机 3.12 亦可）
- ✅ 数据库配置（SQLAlchemy 2.0.36 异步 + aiosqlite）
- ✅ 13 张表模型 + 17 个 Alembic 迁移（data/nsh.db）
- ✅ Pydantic Schema、全局异常处理、CORS
- ✅ 认证模块（登录/登出/me + 5 次失败锁定 5 分钟 + 未知账号锁定 + 锁定倒计时 remaining_seconds）
- ✅ 开发者角色（developer，不绑定帮会，可创建帮会/派发账号/删除帮会）
- ✅ 默认数据初始化（app/init_db.py：仅空库时初始化，admin/member 密码可选）
- ✅ 常驻库 API：CRUD、搜索（姓名）、职业/状态筛选（正式/替补/编外）、分页、批量删除、职业统计聚合
- ✅ 常驻库 Excel 导入（openpyxl 后端解析、表头自动识别、重名跳过、非法职业跳过、编外回导）
- ✅ 常驻库导出类型多选（Excel/PNG；statuses 筛选，状态标签与正式→替补→编外排序）
- ✅ 出勤率统计接口（正常/(正常+请假)，无记录为 null）
- ✅ 联赛日程 API：CRUD + 时间范围查询（日历用）
- ✅ 级联创建（建赛程自动建空排表，验证 lineups=1）
- ✅ 级联删除（录屏→分析→出勤→排表→赛程，验证 lineups=0）
- ✅ 局数校验（1-3）、结果/每局结果校验（数量与局数一致）
- ✅ 出勤库 API：一键导入正式（幂等）、替补候选与导入、添加补人、批量导入成员、请假导入
- ✅ 状态切换（单人/批量，即时生效）、人数统计（总/正常/请假；2026-12-05 取消 60 人上限）
- ✅ 出勤职业切换（PUT attendance/{id}/profession，校验主/副职业范围，补人不可改）
- ✅ 排表 API：空结构初始化（10队×6槽）、候选池（出勤正常成员，含补人）
- ✅ 保存校验（结构/槽位序号/成员归属本帮会/姓名按库规范化/备注清理）
- ✅ 导入历史排表（GET/POST lineup/history + import，按小队导入，仅候选池成员排入）
- ✅ 排表备注（title_remark 标题备注、groups_remark 各组备注 JSON）
- ✅ 排表请假联动（get_lineup 读取时自动清空请假成员槽位）
- ✅ 补人姓名规范化（新增/查重/排表职业映射/候选池/历史导入统一去除首尾空白；规范化后重名或空名显式报冲突）
- ✅ 录屏审核 API：提交/审核/批量审核/全局进度（请假人员自动排除）
- ✅ 数据分析 API：CSV 导入/6 榜排行/职业 17 项统计/16 项衍生指标/阵营对比/小队分析（HTML 报告导出已移除）
- ✅ 16 项衍生指标计算（calculate_indicators：效率/生存/占比/技能四类）
- ✅ 阵营对比接口（camp-compare：11 项指标差值/波动值）
- ✅ 小队分析接口（squad-analysis：关联排表，仅我方阵营，未排表兜底）
- ✅ 分析调整 API（squad_adjustments：GET/PUT，临时分配未排表成员到目标队伍，仅作用于分析视图）
- ✅ 个人战绩 API（玩家名搜索、按游戏 ID 聚合历史战绩与排名）
- ✅ 系统日志 API（审计中间件：写操作 + 5xx 自动落库、登录埋点、查询/统计/清理、90 天保留清理，仅开发者）
- ✅ 系统配置 API：职业配置（含 remark 说明字段）、账号管理、帮会管理（开发者）
- ✅ 级联删除帮会（DELETE /config/guilds/{id}，仅开发者，删除全部关联数据）
- ✅ 删除账号（DELETE /config/accounts/{id}，不能删自己/开发者）
- ✅ 用户表新增 plain_password 字段（本地管理工具查看明文密码）
- ✅ 用户表 guild_id 允许 NULL（developer 角色）、relationship + guild_name 属性
- ✅ Docker 部署：backend/frontend Dockerfile（多阶段构建）、docker-compose.yml、deploy.sh、entrypoint.sh、nginx.conf
- ✅ .env.example 部署环境变量模板
- ✅ 成员详情接口（GET /members/{member_id}，require_admin；注册于 /export、/export-image、/profession-stats、/attendance-rate 等具体路径之后，防动态路由捕获 422）
- ✅ 游戏 ID 改名申请 API（2026-09-20，新增 member_game_id_requests 表 + 迁移 o9p0q1r2s3t4）：候选检索（member）、提交（member，条件写入 + 部分唯一索引防并发重复）、成员历史（member/admin 分角色脱敏）、审核列表与审核（严格 admin，申请状态与 members.name 同事务原子提交）；成员直接改名（同一事务失效待审 + 自动记录 approved 关联，操作管理员为提交/审核人快照）/删除、账号删除、整帮会删除均同步维护关联
- ✅ 个人战绩新旧 ID 关联（2026-09-20）：approved 申请作为已确认名称关系来源，输入任一端合并查询最近 10 场；可检测冲突（其他成员占用、他人批准记录重叠、失效引用、同局多名称/阵营）一律 409 并可退回精确查询；指标公式与单局排名口径不变
- ✅ 成员档案 API（2026-10-12，`member_archive`）：`GET /members/{id}/attendance-history` / `recording-history` / `lineup-history` 三个只读端点（require_admin）；三档案按 `member_id` 关联天然跨改名；排表历史叠加「该场出勤库存在同 member_id」双条件过滤防主键复用误关联（与 `lineup_attendance.purge_stale_slots` 主判定同口径）；注册于 members.router 之前（防御性顺序）；测试 `backend/tests/test_member_archive.py` 9 用例；方案见 `memory-bank/design-member-archive.md`

### 进行中
- 无

### 待开始
- 无

### 下一步计划
测试与优化：补充单元测试、压力测试、安全审计；未解决风险见 `memory-bank/security-review.md` §十。

### 隔离与导出回归（2026-09-18 新增）
在项目根目录用 backend 虚拟环境运行（无需 pytest/httpx2，不连接业务数据库）：

```bat
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_security_fixes.py
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_member_exports.py
```

覆盖：账号跨帮会创建拒绝（403）、开发者目标帮会校验（400/404/422）、批量 ID 边界（空/超限/非正整数 → 422）、未绑定帮会创建/导入成员拒绝、出勤率跨帮会隔离、Excel 新旧格式回导兼容与来源行不可改写归属。

### 改名申请与新旧 ID 关联回归（2026-09-20 新增）
```bat
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_game_id_requests.py
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_game_id_requests_concurrency.py
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_my_stats_aliases.py
backend\.venv\Scripts\python.exe -X utf8 backend\scripts\selfcheck_migration_game_id.py
```
覆盖：角色矩阵与租户隔离、参数边界、重复待审与竞争、审核原子性/重放、直接改名与删除联动、账号删除快照、响应脱敏；独立连接文件库并发（重复提交/双审核/同名竞争/改名竞争）；改名链与改回、新名无数据、跨帮会隔离、冲突 409 与精确退路、最近 10 场整体截取；临时库迁移升级/回退与约束生效。


### 代码结构（模块目录）

| 目录 | 说明 | 权威源 |
|------|------|--------|
| `app/api/v1/` | 薄路由：参数校验 + 调用 service | `progress.md` 目录树 |
| `app/services/` | 业务逻辑层 | `progress.md` |
| `app/models/` | SQLAlchemy 模型（13 张表） | `database-design.md` |
| `app/schemas/` | Pydantic 模型（请求/响应契约） | `design-document-v2.md` |
| `app/core/` | 配置、数据库、安全等基础设施 | `tech-stack.md` |
| `app/utils/` | 纯工具函数 | — |

### 更新记录
| 日期 | 更新内容 |
|------|----------|
| 2026-08-06 | 初始化文档 |
| 2026-08-06 | 阶段一完成：基础框架 + 认证模块，冒烟测试通过 |
| 2026-08-07 | 常驻库模块完成（CRUD/筛选/导入/出勤率），测试通过 |
| 2026-08-11 | 联赛日程模块完成（CRUD/级联创建与删除），测试通过 |
| 2026-08-11 | 出勤库模块完成（导入/补人/状态/保存），术语”客人”改为”补人” |
| 2026-08-11 | 排表模块完成（空结构/候选池/保存校验/规范化），测试通过 |
| 2026-08-17 | 录屏审核模块完成（列表/提交/审核/批量审核/进度统计） |
| 2026-08-17 | 数据分析模块完成（CSV导入/排行榜/职业统计/HTML报告导出） |
| 2026-08-17 | 系统配置模块完成（职业配置/账号管理/帮会管理） |
| 2026-08-18 | 开发者角色完善（plain_password/developer role/帮会CRUD/账号删除） |
| 2026-08-18 | 出勤库增强（批量导入成员/请假导入/职业切换） |
| 2026-08-18 | 排表增强（导入历史排表/标题备注/组备注/请假联动） |
| 2026-08-18 | 认证增强（未知账号锁定/锁定倒计时 remaining_seconds） |
| 2026-08-18 | Docker 部署完成（Dockerfile/docker-compose/deploy.sh/nginx.conf） |
| 2026-08-18 | 测试脚本清理（删除 7 个硬编码脚本，新增 generate_import_template） |
| 2026-08-26 | 数据分析 API 增强（16 项衍生指标/阵营对比/小队分析接口）、移除 HTML 报告导出，文档对齐 |
| 2026-08-26 | 新增分析调整 API（squad_adjustments），文档全面对齐（developer 角色、表数 10、迁移数 9、v1.6 引用） |
| 2026-09-15 | 补人姓名规范化修复（出勤与排表姓名匹配统一去首尾空白，新增 utils/member_names 与 services/lineup_attendance，重名冲突显式报错） |
| 2026-09-15 | 文档失实项修正：表数 10→11、迁移数 13→14、database-design 引用 v1.6→v1.9、帮众场景按代码校正、补个人战绩/系统日志模块、移除「保存考勤」失实表述 |
| 2026-09-17 | 登记规划中功能：成员详情接口 GET /members/{member_id}（P1，方案见 stats-report-plan.md） |
| 2026-09-17 | 成员详情接口实施完成（GET /members/{member_id}，require_admin，注册于全部具体路径之后防路由捕获） |
| 2026-09-18 | 修复登录响应丢失 guild_icon：User 模型补 guild_icon property（与 guild_name 对称），UserOut.model_validate 序列化恢复正常（修复前登录后切换账号图标显示为空，/me 手动构造路径正常） |
| 2026-09-18 | 用户隔离定向修复（security-review §十 F-1～F-5）：①`POST /config/accounts` 管理员仅能为本帮会创建、跨帮会 403，开发者目标帮会需存在（400/404/422），service 写库前校验帮会存在；②`attendance_rate` 关联 Schedule 按 guild_id 聚合；③未绑定帮会创建/导入成员提前 403（更正：Member.guild_id 非空约束本就存在，原为 500 风险非写入成功）；④Excel 导出各 Sheet 加帮会来源行 + 文件名含帮会名，导入兼容新旧格式且归属以认证帮会为准；⑤批量 ID 统一 BatchIds（1～500 严格正整数） |
| 2026-09-18 | 新增回归脚本：`scripts/selfcheck_security_fixes.py`（8 项，真实 JWT + ASGI 路由）、`scripts/selfcheck_member_exports.py`（8 项，出勤隔离 + Excel 回导），16 项全部通过 |
| 2026-09-20 | 新增游戏 ID 改名申请与新旧 ID 关联模块：member_game_id_requests 表 + 迁移 o9p0q1r2s3t4；新增 services/game_id_request_service、game_id_request_lifecycle、player_identity_service 与 api/v1/game_id_requests；members/accounts/guilds 服务接入生命周期维护；my_stats 路由抽 Schema 至 schemas/my_stats.py 并改用严格 member/admin 依赖；4 个 selfcheck 脚本（含并发与迁移）全部通过 |
| 2026-09-20 | 管理员直接改名自动记录关联：`game_id_request_lifecycle.record_admin_rename`（同一事务写入 approved 关联，提交/审核人=操作管理员快照，备注标注来源）；`member_service.update_member` 增加 operator 参数并接入；selfcheck_game_id_requests 扩展直接改名断言、selfcheck_my_stats_aliases 新增直接改名合并用例（13/5/10/1 项全部通过） |
| 2026-10-02 | 新增 `POST /api/v1/auth/password`（自助改密：须提供当前口令，成功后 `token_version+1` 使所有旧令牌失效）；口令策略改为 ASVS 5.0.0 对齐（删除强制字母+数字，改长度+词表，见 `app/core/password_policy.py`）；审计中间件补充「携带凭证的读请求被拒（401/403）」留痕与控制字符转义 |
| 2026-10-09 | 帮众禁用自助改密（产品决策）：`app/api/deps.py` 新增依赖 `require_non_member`——`POST /api/v1/auth/password` 仅开发者/管理员可用，member 返回 403（依赖先于 body 校验）；帮众密码由管理员在账号管理重置（既有 `PUT /config/accounts/{id}` 带 `password` 字段）；`test_api_endpoints.py` 调整专用账号（新增 a_selfadmin）并新增帮众 403 用例；全量 pytest **267 passed**、ruff 通过 |
| 2026-10-12 | 新增成员档案 API（`member_archive`）：出勤明细 / 录屏记录（含未提交）/ 排表历史三个只读端点（require_admin，注册于 members.router 之前）；排表历史按「槽位命中 + 该场出勤库存在同 member_id」双条件过滤防主键复用误关联；新增 `schemas/member_archive.py` 与 `services/member_archive_service.py`；`tests/test_member_archive.py` 9 用例（含删除复用 id 的陈旧引用过滤、改名后按 member_id 仍可见、跨帮会 404、接线断言）；全量 pytest **276 passed + 89 subtests**、ruff check+format 通过 |
| 2026-10-14 | 修复「删除帮众后历史排表丢人、候选池显示为补」（用户报告）：①`lineup_service._purge_deleted_members` 增加姓名快照兜底——本场存在「member_id 为空且 is_filler=False」的同名出勤记录时，失效槽位转补人形态保留（member_id 置空、姓名与备注保留），无快照仍照旧清空；②`lineup_attendance.candidate_pool` 三档判定（is_filler → filler；非补人但关联不到成员 → deleted；其余取常驻库状态）；③新增 `tests/test_lineup_member_delete.py` 4 用例（槽位保留并落库 / 候选池 deleted 标记 / 无快照仍清空 / 删除后可直接重新保存）；全量 pytest 通过、ruff 通过 |
| 2026-10-14 | 出勤记录删除后排表幽灵槽位同步清理（用户报告「删出勤库记录后排表残留无职业槽位」；方案经用户确认）：①两个槽位清理函数（请假/失效）自 `lineup_service` 迁入 `lineup_attendance.py`（`purge_leave_members` / `purge_stale_slots`；原服务临近 300 行硬限，语义同属「出勤→排表」联动）；②`purge_stale_slots` 扩展——补人/快照槽位（member_id 为空且有姓名）的规范化姓名在本场出勤库完全不存在 → 清空（保留备注），与正式成员口径统一；③`test_lineup_member_delete.py` +2 用例、`test_lineup_import.py` 未选中队伍用例前置合法化（补人需在本场出勤库有同名记录）；全量 pytest 通过、ruff 通过 |
| 2026-11-24 | 常驻库新增「编外」成员类型（`external`）：①`MEMBER_STATUSES` 与 Excel/PNG 状态标签/排序扩展为三类；②统计接口新增 `external_count`，职业筛选下按实际状态计数；③`/members/export` 与 `/members/export-image` 新增 `statuses` 逗号分隔多选参数；④Excel 导入识别「编外 / external / 2」，模板增加编外示例；⑤出勤快捷入口保持仅正式/替补，编外经「导入成员」手动加入；新增 `tests/test_member_external_status.py`、扩展 image 导出用例；全量 pytest 与 ruff 通过 |
| 2026-12-05 | 新增常驻表模板（帮会级最常用阵容）：①`lineup_templates` 表（10 队 × 6 槽，每槽首发 + 替补，帮会级 1:1，迁移 `q1r2s3t4u5v6`）；②`services/lineup_template_service.py`（读写/成员选项/导入）+ `api/v1/lineup_templates.py`（GET/PUT/成员选项/PNG 导出，require_admin）；③`POST /schedules/{id}/lineup/import-template`——首发在出勤库上首发、否则替补、都不在留空，同一成员按队伍/槽位顺序先到先得；④`POST /lineup-template/export-image` 一键导出阵容图（Pillow，含首发/替补/职业，导出当前编辑内容）；⑤删除帮会级联清理模板；⑥`tests/test_lineup_template.py` 15 用例；全量 pytest、ruff check+format 通过 |
| 2026-12-05 | 录屏链接提交支持平台分享文案：`RecordingSubmit` 从文本中自动提取第一个 http/https 链接（RFC 3986 字符集，遇空白/中文停止），支持直接粘贴 B 站等「【标题】https://…」格式；无链接或链接超过 512 字符校验失败；前端提交前同口径提取并给出提示；新增 `tests/test_recording_submit_url.py` 5 用例 |

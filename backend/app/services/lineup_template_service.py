"""常驻表业务：帮会级固定阵容模板的读写与「首发缺席上替补」的导入。"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.lineup import Lineup
from app.models.lineup_template import LineupTemplate
from app.models.member import Member
from app.services.lineup_attendance import LineupServiceError, candidate_pool
from app.services.lineup_service import get_lineup
from app.utils.lineup_structure import empty_template_data, validate_template_structure


async def get_template(session: AsyncSession, guild_id: int) -> LineupTemplate:
    """获取常驻表（GET 不写库：无记录时返回内存空结构，首次保存才插入）。"""
    template = (
        await session.execute(select(LineupTemplate).where(LineupTemplate.guild_id == guild_id))
    ).scalar_one_or_none()
    if template is None:
        return LineupTemplate(guild_id=guild_id, data=empty_template_data())
    if not template.data:
        template.data = empty_template_data()
        await session.commit()
        await session.refresh(template)
    return template


async def list_member_options(session: AsyncSession, guild_id: int) -> list[dict]:
    """常驻表编辑器的成员选项：本帮会常驻库全量（含编外）。"""
    rows = (
        await session.execute(
            select(Member.id, Member.name, Member.main_profession, Member.status)
            .where(Member.guild_id == guild_id)
            .order_by(Member.main_profession, Member.name)
        )
    ).all()
    return [
        {"member_id": mid, "member_name": name, "profession": profession, "status": status}
        for mid, name, profession, status in rows
    ]


async def save_template(session: AsyncSession, guild_id: int, data: list[dict]) -> LineupTemplate:
    """保存常驻表：校验固定结构与成员归属本帮会，姓名一律取常驻库当前值。

    允许同一成员出现在多个位置（含首发/替补交叉），导入时按顺序去重。
    """
    validate_template_structure(data)

    member_ids = {
        slot[key]
        for team in data
        for slot in team["slots"]
        for key in ("member_id", "backup_member_id")
        if slot.get(key) is not None
    }
    name_map: dict[int, str] = {}
    if member_ids:
        rows = (
            await session.execute(
                select(Member.id, Member.name).where(Member.guild_id == guild_id, Member.id.in_(member_ids))
            )
        ).all()
        name_map = {mid: name for mid, name in rows}
        missing = member_ids - set(name_map)
        if missing:
            raise LineupServiceError("常驻表包含本帮会常驻库中不存在的成员，请刷新后重试", 400)

    for team in data:
        for slot in team["slots"]:
            starter = slot.get("member_id")
            backup = slot.get("backup_member_id")
            slot["member_id"] = starter
            slot["member_name"] = name_map[starter] if starter is not None else ""
            slot["backup_member_id"] = backup
            slot["backup_member_name"] = name_map[backup] if backup is not None else ""

    template = await get_template(session, guild_id)
    template.data = data
    session.add(template)
    await session.commit()
    await session.refresh(template)
    return template


async def import_template(
    session: AsyncSession, guild_id: int, schedule_id: int, team_keys: list[str]
) -> tuple[Lineup, int, int]:
    """按常驻表导入选中队伍：首发在出勤库→上首发；否则替补在→上替补；都不在→留空。

    同一成员只占一个槽位：按队伍/槽位顺序先到先得（槽位内首发先于替补），
    当前排表未选中小队中已占用的成员同样计入。返回（排表, 首发人数, 替补人数）。
    """
    current = await get_lineup(session, guild_id, schedule_id)
    template = (
        await session.execute(select(LineupTemplate).where(LineupTemplate.guild_id == guild_id))
    ).scalar_one_or_none()
    if template is None or not template.data:
        raise LineupServiceError("常驻表尚未设置，请先编辑常驻表后再导入", 404)

    candidates = await candidate_pool(session, guild_id, schedule_id)
    pool_ids = {c["member_id"] for c in candidates if c["member_id"] is not None}
    mid_name = {c["member_id"]: c["member_name"] for c in candidates if c["member_id"] is not None}

    keys = set(team_keys)
    used: set[int] = {
        slot["member_id"]
        for team in current.data
        if f"{team['category']}:{team['team_index']}" not in keys
        for slot in team["slots"]
        if slot.get("member_id") is not None
    }

    template_map = {(t["category"], t["team_index"]): t for t in template.data}
    new_data = []
    starter_count = backup_count = 0
    for team in current.data:
        team_key = f"{team['category']}:{team['team_index']}"
        if team_key not in keys:
            new_data.append(team)
            continue
        src_team = template_map.get((team["category"], team["team_index"]))
        slots = []
        for slot in team["slots"]:
            src = (
                src_team["slots"][slot["slot_index"]]
                if src_team and slot["slot_index"] < len(src_team["slots"])
                else {}
            )
            starter = src.get("member_id")
            backup = src.get("backup_member_id")
            picked: int | None = None
            is_starter = False
            if starter is not None and starter in pool_ids and starter not in used:
                picked, is_starter = starter, True
            elif backup is not None and backup in pool_ids and backup not in used:
                picked = backup
            if picked is None:
                slots.append({**slot, "member_id": None, "member_name": "", "remark": ""})
                continue
            used.add(picked)
            if is_starter:
                starter_count += 1
            else:
                backup_count += 1
            slots.append({**slot, "member_id": picked, "member_name": mid_name.get(picked, ""), "remark": ""})
        new_data.append({**team, "slots": slots})

    current.data = new_data
    session.add(current)
    await session.commit()
    await session.refresh(current)
    return current, starter_count, backup_count

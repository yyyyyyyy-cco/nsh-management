"""常驻表接口：帮会级固定阵容模板的读取/保存、成员选项与图片导出（管理员）。"""

import asyncio
from datetime import UTC, datetime
from urllib.parse import quote

from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_admin
from app.core.database import get_db
from app.models.guild import Guild
from app.models.member import Member
from app.models.user import User
from app.schemas.lineup import LineupTemplateMemberOut, LineupTemplateOut, LineupTemplateUpdate
from app.services import lineup_template_service
from app.utils.lineup_template_image import draw_template_png

router = APIRouter(prefix="/lineup-template", tags=["常驻表"])


@router.get("", response_model=LineupTemplateOut)
async def get_lineup_template(
    current_user: User = Depends(require_admin),
    session: AsyncSession = Depends(get_db),
) -> LineupTemplateOut:
    template = await lineup_template_service.get_template(session, current_user.guild_id)
    # 未落库的空常驻表（GET 不写库）：补展示占位值，首次保存时才会真正插入
    if template.id is None:
        template.id = 0
    if template.updated_at is None:
        template.updated_at = datetime.now(UTC)
    return LineupTemplateOut.model_validate(template)


@router.get("/members", response_model=list[LineupTemplateMemberOut])
async def list_template_members(
    current_user: User = Depends(require_admin),
    session: AsyncSession = Depends(get_db),
) -> list[dict]:
    return await lineup_template_service.list_member_options(session, current_user.guild_id)


@router.put("", response_model=LineupTemplateOut)
async def save_lineup_template(
    body: LineupTemplateUpdate,
    current_user: User = Depends(require_admin),
    session: AsyncSession = Depends(get_db),
) -> LineupTemplateOut:
    template = await lineup_template_service.save_template(
        session, current_user.guild_id, [t.model_dump() for t in body.data]
    )
    return LineupTemplateOut.model_validate(template)


@router.post("/export-image")
async def export_template_image(
    body: LineupTemplateUpdate,
    current_user: User = Depends(require_admin),
    session: AsyncSession = Depends(get_db),
) -> Response:
    """一键导出常驻表 PNG（10 队 × 6 位置，含首发/替补与职业），导出当前编辑内容不必先保存。"""
    data = [t.model_dump() for t in body.data]
    member_ids = {
        slot.get(key)
        for team in data
        for slot in team["slots"]
        for key in ("member_id", "backup_member_id")
        if slot.get(key) is not None
    }
    prof_map: dict[int, str] = {}
    name_map: dict[int, str] = {}
    if member_ids:
        rows = (
            await session.execute(
                select(Member.id, Member.name, Member.main_profession).where(
                    Member.guild_id == current_user.guild_id, Member.id.in_(member_ids)
                )
            )
        ).all()
        prof_map = {mid: profession for mid, _, profession in rows}
        name_map = {mid: name for mid, name, _ in rows}
    # 姓名一律以常驻库当前值为准：编辑中清除下拉后 member_id 已空，不能用前端残留的旧姓名
    for team in data:
        for slot in team["slots"]:
            starter = slot.get("member_id")
            backup = slot.get("backup_member_id")
            slot["member_name"] = name_map.get(starter, "") if starter is not None else ""
            slot["backup_member_name"] = name_map.get(backup, "") if backup is not None else ""
    guild = await session.get(Guild, current_user.guild_id) if current_user.guild_id else None
    content = await asyncio.to_thread(draw_template_png, data, prof_map, guild.name if guild else None)
    date_tag = datetime.now(UTC).astimezone().strftime("%Y%m%d")
    guild_part = f"_{guild.name}" if guild else ""
    quoted = quote(f"常驻表{guild_part}_{date_tag}.png")
    return Response(
        content=content,
        media_type="image/png",
        headers={
            "Content-Disposition": f"attachment; filename=lineup_template_{current_user.guild_id}_{date_tag}.png; filename*=UTF-8''{quoted}"  # noqa: E501
        },
    )

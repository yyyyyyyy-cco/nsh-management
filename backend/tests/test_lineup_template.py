"""常驻表（阵容模板）读写与「首发缺席上替补」导入的回归测试。

锁定语义：
- 常驻表帮会级一张；保存时姓名取常驻库当前值，拒绝外帮会成员；
- 导入与历史排表导入一致：只保留本场出勤正常成员，未选中小队不动；
- 每个槽位首发在出勤库→上首发；否则替补在→上替补；都不在→留空；
- 同一成员只占一个槽位：按队伍/槽位顺序先到先得（槽位内首发先于替补），
  当前排表其他小队已占用的成员同样计入。
"""

from __future__ import annotations

import io
import unittest
from datetime import UTC, datetime

from PIL import Image
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.core.database import Base
from app.models.attendance import AttendanceRecord
from app.models.guild import Guild
from app.models.lineup import Lineup
from app.models.member import Member
from app.models.schedule import Schedule
from app.services import lineup_template_service
from app.services.lineup_attendance import LineupServiceError
from app.utils.lineup_structure import empty_lineup_data, empty_template_data
from app.utils.lineup_template_image import draw_template_png


class _Base(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        self.engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with self.engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.session = async_sessionmaker(self.engine, expire_on_commit=False)()
        guild = Guild(name="常驻表测试")
        self.session.add(guild)
        await self.session.flush()
        self.gid = guild.id
        self.schedule = Schedule(guild_id=self.gid, opponent="对手", match_time=datetime.now(UTC), rounds=2)
        self.session.add(self.schedule)
        await self.session.flush()

    async def asyncTearDown(self) -> None:
        await self.session.close()
        await self.engine.dispose()

    async def _member(self, name: str, profession: str = "铁衣", guild_id: int | None = None) -> int:
        member = Member(guild_id=guild_id or self.gid, name=name, main_profession=profession, status="formal")
        self.session.add(member)
        await self.session.flush()
        return member.id

    async def _attend(self, name: str, member_id: int | None) -> None:
        self.session.add(
            AttendanceRecord(
                schedule_id=self.schedule.id,
                member_id=member_id,
                member_name=name,
                profession="铁衣",
                status="normal",
            )
        )
        await self.session.commit()

    async def _save_template(self, picks: list[tuple[int | None, int | None]]) -> None:
        """把前 len(picks) 个槽位写入第一队（首发, 替补）。"""
        data = empty_template_data()
        for i, (starter, backup) in enumerate(picks):
            data[0]["slots"][i] = {
                **data[0]["slots"][i],
                "member_id": starter,
                "backup_member_id": backup,
            }
        await lineup_template_service.save_template(self.session, self.gid, data)

    async def _import(self):
        return await lineup_template_service.import_template(self.session, self.gid, self.schedule.id, ["进攻1:0"])


class TemplateStructureTest(_Base):
    async def test_empty_template_structure(self) -> None:
        data = empty_template_data()
        self.assertEqual(len(data), 10)
        self.assertTrue(all(len(team["slots"]) == 6 for team in data))
        self.assertEqual(
            set(data[0]["slots"][0]),
            {"slot_index", "member_id", "member_name", "backup_member_id", "backup_member_name"},
        )

    async def test_get_does_not_persist(self) -> None:
        template = await lineup_template_service.get_template(self.session, self.gid)
        self.assertIsNone(template.id, "GET 未设置时不写库")
        self.assertEqual(len(template.data), 10)

    async def test_save_uses_member_current_name(self) -> None:
        mid = await self._member("张三")
        await self._save_template([(mid, None)])
        template = await lineup_template_service.get_template(self.session, self.gid)
        self.assertEqual(template.data[0]["slots"][0]["member_name"], "张三", "姓名快照取常驻库当前值")

    async def test_save_rejects_foreign_member(self) -> None:
        other_guild = Guild(name="别的帮会")
        self.session.add(other_guild)
        await self.session.flush()
        foreign_mid = await self._member("外帮成员", guild_id=other_guild.id)
        with self.assertRaises(LineupServiceError):
            await self._save_template([(foreign_mid, None)])

    async def test_save_rejects_bad_structure(self) -> None:
        with self.assertRaises(LineupServiceError):
            await lineup_template_service.save_template(self.session, self.gid, empty_template_data()[:-1])

    async def test_member_options_only_current_guild(self) -> None:
        await self._member("本帮甲")
        other_guild = Guild(name="别的帮会")
        self.session.add(other_guild)
        await self.session.flush()
        await self._member("外帮乙", guild_id=other_guild.id)
        options = await lineup_template_service.list_member_options(self.session, self.gid)
        self.assertEqual([o["member_name"] for o in options], ["本帮甲"])


class TemplateImportTest(_Base):
    async def test_without_template_is_404(self) -> None:
        with self.assertRaises(LineupServiceError) as ctx:
            await self._import()
        self.assertEqual(ctx.exception.status_code, 404)

    async def test_starter_hit(self) -> None:
        mid = await self._member("首发甲")
        await self._attend("首发甲", mid)
        await self._save_template([(mid, None)])
        lineup, starters, backups = await self._import()
        slot = lineup.data[0]["slots"][0]
        self.assertEqual((slot["member_id"], slot["member_name"]), (mid, "首发甲"))
        self.assertEqual((starters, backups), (1, 0))

    async def test_backup_when_starter_absent(self) -> None:
        starter = await self._member("缺席首发")
        backup = await self._member("在勤替补")
        await self._attend("在勤替补", backup)
        await self._save_template([(starter, backup)])
        lineup, starters, backups = await self._import()
        slot = lineup.data[0]["slots"][0]
        self.assertEqual((slot["member_id"], slot["member_name"]), (backup, "在勤替补"))
        self.assertEqual((starters, backups), (0, 1))

    async def test_empty_when_both_absent(self) -> None:
        starter = await self._member("缺席首发")
        backup = await self._member("缺席替补")
        await self._save_template([(starter, backup)])
        lineup, starters, backups = await self._import()
        slot = lineup.data[0]["slots"][0]
        self.assertIsNone(slot["member_id"])
        self.assertEqual(slot["member_name"], "")
        self.assertEqual((starters, backups), (0, 0))

    async def test_same_member_used_once_first_come(self) -> None:
        """槽位 0 的替补与槽位 1 的首发是同一人：按槽位顺序，槽位 0 先命中，槽位 1 留空。"""
        mid = await self._member("多面手")
        await self._attend("多面手", mid)
        await self._save_template([(None, mid), (mid, None)])
        lineup, _, _ = await self._import()
        slots = lineup.data[0]["slots"]
        self.assertEqual(slots[0]["member_id"], mid)
        self.assertIsNone(slots[1]["member_id"], "同一成员不能占两个槽位")

    async def test_member_in_other_team_is_respected(self) -> None:
        """当前排表其他小队已占用的成员，常驻表导入到本队时跳过。"""
        mid = await self._member("已在二队")
        await self._attend("已在二队", mid)
        existing = empty_lineup_data()
        existing[1]["slots"][0] = {**existing[1]["slots"][0], "member_id": mid, "member_name": "已在二队"}
        self.session.add(Lineup(schedule_id=self.schedule.id, data=existing, title_remark="", groups_remark={}))
        await self.session.commit()
        await self._save_template([(mid, None)])
        lineup, _, _ = await self._import()
        self.assertIsNone(lineup.data[0]["slots"][0]["member_id"], "其他小队已占用则本队留空")
        self.assertEqual(lineup.data[1]["slots"][0]["member_id"], mid, "未选中的小队保持原样")

    async def test_unselected_teams_untouched(self) -> None:
        mid = await self._member("在池甲")
        await self._attend("在池甲", mid)
        await self._save_template([(mid, None)])  # 模板第一队槽位 0 首发
        lineup, _, _ = await self._import()
        self.assertEqual(lineup.data[0]["slots"][0]["member_id"], mid)
        for team in lineup.data[1:]:
            self.assertTrue(all(s["member_id"] is None for s in team["slots"]), "未选中的小队不应被改动")


class TemplateImageExportTest(unittest.TestCase):
    """图片导出为纯绘制函数：校验 PNG 签名与画布尺寸（960 × 固定布局高度）。"""

    def test_draw_filled_template(self) -> None:
        data = empty_template_data()
        data[0]["slots"][0] = {
            **data[0]["slots"][0],
            "member_id": 1,
            "member_name": "张三",
            "backup_member_id": 2,
            "backup_member_name": "李四",
        }
        content = draw_template_png(data, {1: "铁衣", 2: "素问"}, "测试帮会")
        self.assertTrue(content.startswith(b"\x89PNG\r\n\x1a\n"))
        image = Image.open(io.BytesIO(content))
        self.assertEqual(image.width, 960)
        self.assertGreater(image.height, 900)

    def test_draw_empty_template(self) -> None:
        content = draw_template_png(empty_template_data())
        self.assertTrue(content.startswith(b"\x89PNG"))


if __name__ == "__main__":
    unittest.main()

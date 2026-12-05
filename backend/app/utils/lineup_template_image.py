"""常驻表图片导出：绘制 10 队 × 6 位置的首发/替补阵容图（PNG），供群内分享。"""

import io
from datetime import UTC, datetime

from PIL import Image, ImageDraw, ImageFont

from app.utils.constants import LINEUP_LAYOUT, SLOTS_PER_TEAM
from app.utils.image_export import load_font

# 画布与布局常量
WIDTH = 960
PADDING = 24
HEADER_H = 78
FOOTER_H = 30
GROUP_TITLE_H = 30
GROUP_GAP = 12
CARD_GAP = 10
CARD_PAD = 10
CARD_TITLE_H = 24
ROW_H = 23
CARD_H = CARD_PAD * 2 + CARD_TITLE_H + SLOTS_PER_TEAM * ROW_H

# 配色（呼应宣纸鎏金主题，与成员导出图一致）
BG = (250, 247, 240)
GOLD = (166, 124, 26)
GOLD_SOFT = (217, 182, 74)
INK = (43, 38, 32)
INK_SOFT = (138, 131, 120)
WHITE = (255, 255, 255)
LINE = (230, 223, 206)
ROW_LINE = (244, 239, 228)
DEFENSE = (91, 124, 160)


def _fit(
    draw: ImageDraw.ImageDraw,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    max_width: float,
) -> str:
    """超宽文本截断加省略号（中文按像素宽度计算）。"""
    if draw.textlength(text, font=font) <= max_width:
        return text
    for end in range(len(text) - 1, 0, -1):
        candidate = text[:end] + "…"
        if draw.textlength(candidate, font=font) <= max_width:
            return candidate
    return "…"


def _draw_team_card(
    draw: ImageDraw.ImageDraw,
    team: dict,
    x: float,
    y: int,
    width: float,
    category: str,
    team_index: int,
    prof_map: dict[int, str],
    fonts: tuple,
) -> None:
    name_font, small_font = fonts[0], fonts[1]
    draw.rounded_rectangle([x, y, x + width, y + CARD_H], radius=8, fill=WHITE, outline=LINE)
    draw.text((x + CARD_PAD, y + CARD_PAD - 2), f"{category} {team_index + 1} 队", font=small_font, fill=INK)
    slots = team.get("slots") or []
    filled = sum(1 for s in slots if s.get("member_name"))
    count_text = f"{filled}/{SLOTS_PER_TEAM}"
    draw.text(
        (x + width - CARD_PAD - draw.textlength(count_text, font=small_font), y + CARD_PAD),
        count_text,
        font=small_font,
        fill=INK_SOFT,
    )
    top = y + CARD_PAD + CARD_TITLE_H
    for i in range(SLOTS_PER_TEAM):
        slot = slots[i] if i < len(slots) else {}
        row_y = top + i * ROW_H
        draw.text((x + CARD_PAD, row_y + 4), str(i + 1), font=small_font, fill=INK_SOFT)
        tx = x + CARD_PAD + 15
        name = (slot.get("member_name") or "").strip()
        backup = (slot.get("backup_member_name") or "").strip()
        if name:
            profession = prof_map.get(slot.get("member_id") or -1, "")
            reserve = 62 if backup else 0
            max_name_w = width - CARD_PAD * 2 - 15 - (34 if profession else 0) - reserve
            display = _fit(draw, name, name_font, max_name_w)
            draw.text((tx, row_y + 2), display, font=name_font, fill=INK)
            if profession:
                draw.text(
                    (tx + draw.textlength(display, font=name_font) + 4, row_y + 5),
                    profession,
                    font=small_font,
                    fill=INK_SOFT,
                )
            if backup:
                backup_text = f"替 {backup}"
                draw.text(
                    (x + width - CARD_PAD - draw.textlength(backup_text, font=small_font), row_y + 5),
                    backup_text,
                    font=small_font,
                    fill=INK_SOFT,
                )
        else:
            draw.text((tx, row_y + 4), "—", font=small_font, fill=INK_SOFT)
        if i < SLOTS_PER_TEAM - 1:
            draw.line([x + CARD_PAD, row_y + ROW_H - 2, x + width - CARD_PAD, row_y + ROW_H - 2], fill=ROW_LINE)


def draw_template_png(
    data: list[dict],
    prof_map: dict[int, str] | None = None,
    guild_name: str | None = None,
) -> bytes:
    """绘制常驻表图片，返回 PNG 字节流。data 缺失的队伍按空卡片绘制。"""
    prof_map = prof_map or {}
    teams = {(t.get("category"), t.get("team_index")): t for t in data}

    title_font = load_font(26)
    sub_font = load_font(13)
    group_font = load_font(15)
    small_font = load_font(10)
    name_font = load_font(13)
    fonts = (name_font, small_font)

    team_total = sum(count for _, count in LINEUP_LAYOUT)
    height = HEADER_H + len(LINEUP_LAYOUT) * (GROUP_TITLE_H + CARD_H + GROUP_GAP) + FOOTER_H
    img = Image.new("RGB", (WIDTH, height), BG)
    draw = ImageDraw.Draw(img)

    # ===== 头部 =====
    draw.rectangle([0, 0, WIDTH, 6], fill=GOLD_SOFT)
    title = f"{guild_name} · 常驻表" if guild_name else "常驻表"
    draw.text((PADDING, 20), title, font=title_font, fill=INK)
    date_text = datetime.now(UTC).astimezone().strftime("%Y-%m-%d")
    draw.text(
        (WIDTH - PADDING - draw.textlength(date_text, font=sub_font), 32),
        date_text,
        font=sub_font,
        fill=INK_SOFT,
    )

    # ===== 四个分组 =====
    y = HEADER_H
    for category, count in LINEUP_LAYOUT:
        accent = GOLD if category.startswith("进攻") else DEFENSE
        draw.rectangle([PADDING, y + 8, PADDING + 4, y + 21], fill=accent)
        draw.text((PADDING + 12, y + 6), category, font=group_font, fill=accent)
        meta = f"{count} 队 · {count * SLOTS_PER_TEAM} 个位置"
        draw.text(
            (WIDTH - PADDING - draw.textlength(meta, font=small_font), y + 10),
            meta,
            font=small_font,
            fill=INK_SOFT,
        )
        y += GROUP_TITLE_H
        card_w = (WIDTH - PADDING * 2 - (count - 1) * CARD_GAP) / count
        for team_index in range(count):
            x = PADDING + team_index * (card_w + CARD_GAP)
            _draw_team_card(
                draw,
                teams.get((category, team_index)) or {},
                x,
                y,
                card_w,
                category,
                team_index,
                prof_map,
                fonts,
            )
        y += CARD_H + GROUP_GAP

    # ===== 底部 =====
    footer = f"共 {team_total} 队 · {team_total * SLOTS_PER_TEAM} 个位置"
    draw.text((PADDING, height - FOOTER_H + 6), footer, font=sub_font, fill=INK_SOFT)

    buffer = io.BytesIO()
    img.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()

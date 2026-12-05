"""录屏模块 Pydantic Schema。"""

import re

from pydantic import BaseModel, Field, field_validator

from app.schemas.common import BatchIds, UtcDatetime

# 从平台分享文案中提取链接：只取 RFC 3986 允许的 URL 字符，遇到空白/中文/中文标点即停止
_URL_PATTERN = re.compile(r"https?://[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+")
MAX_URL_LENGTH = 512


class RecordingOut(BaseModel):
    """录屏记录输出。"""

    id: int
    schedule_id: int
    member_id: int | None
    member_name: str
    profession: str | None = None  # 职业快照（取自出勤库，便于按职业排序）
    round_number: int
    url: str | None
    note: str | None = None  # 帮众备注（前端展示层对帮众脱敏，仅管理员可见）
    status: str
    review_remark: str | None
    reviewed_at: UtcDatetime | None
    created_at: UtcDatetime

    model_config = {"from_attributes": True}


class RecordingSubmit(BaseModel):
    """提交录屏链接：可直接粘贴平台分享文案（如「【标题】https://…」），自动提取其中链接。"""

    url: str = Field(
        ...,
        min_length=1,
        max_length=1024,
        description="录屏链接或包含链接的分享文案（自动提取 http/https 链接，链接最长 512 字符）",
    )

    @field_validator("url")
    @classmethod
    def _extract_link(cls, value: str) -> str:
        match = _URL_PATTERN.search(value)
        if match is None:
            raise ValueError("未识别到有效链接（需包含 http:// 或 https:// 开头的链接）")
        link = match.group(0)
        if len(link) > MAX_URL_LENGTH:
            raise ValueError(f"录屏链接过长（最多 {MAX_URL_LENGTH} 字符）")
        return link


class RecordingNoteSubmit(BaseModel):
    """提交备注（自由内容，仅管理员可见，不影响审核状态）。"""

    note: str = Field(
        ...,
        min_length=1,
        max_length=500,
        description="备注内容（可填写任何内容）",
    )


class RecordingReview(BaseModel):
    """审核录屏。"""

    remark: str | None = Field(None, max_length=255, description="审核备注")


class BatchApproveRequest(BaseModel):
    """批量审核通过。"""

    ids: BatchIds = Field(..., description="录屏记录 ID 列表")


class RoundProgress(BaseModel):
    """单局审核进度。"""

    round_number: int
    total: int
    approved: int
    rejected: int
    pending: int


class RecordingListResponse(BaseModel):
    """录屏列表响应。"""

    items: list[RecordingOut]
    progress: list[RoundProgress]

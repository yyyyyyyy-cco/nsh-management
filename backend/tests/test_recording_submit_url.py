"""录屏提交链接解析：支持直接粘贴平台分享文案并自动提取链接（2026-12-05）。

背景：B 站等平台「复制链接」会得到「【标题】https://…」的混合文本，原 `^https?://`
锚定校验会把这类文案整体拒绝。现改为从文案中提取第一个 http(s) 链接。
锁定语义：
- 分享文案自动提取链接（标题/前后文字丢弃），URL 遇到空白或中文即停止；
- 纯链接原样保存；http 与 https 均允许；
- 文案中无链接、或链接超过 512 字符 → 校验失败。
"""

from __future__ import annotations

import unittest

from pydantic import ValidationError

from app.schemas.recording import RecordingSubmit

BILI_SHARE = (
    "【韩国第一深情尹锡悦，迎来了他的戒严两周年纪念日】"
    "https://www.bilibili.com/video/BV1xekaztER3?vd_source=c69bfa3e81682486e9cc2d3883fca35e"
)


class RecordingSubmitUrlTest(unittest.TestCase):
    def test_extract_from_share_text(self) -> None:
        body = RecordingSubmit(url=BILI_SHARE)
        self.assertEqual(
            body.url,
            "https://www.bilibili.com/video/BV1xekaztER3?vd_source=c69bfa3e81682486e9cc2d3883fca35e",
        )

    def test_plain_link_unchanged(self) -> None:
        self.assertEqual(RecordingSubmit(url="https://b23.tv/abc").url, "https://b23.tv/abc")
        self.assertEqual(RecordingSubmit(url="http://example.com/v").url, "http://example.com/v")

    def test_extract_stops_at_chinese_text(self) -> None:
        body = RecordingSubmit(url="【标题】https://b23.tv/xyz复制此链接打开")
        self.assertEqual(body.url, "https://b23.tv/xyz")

    def test_text_without_link_rejected(self) -> None:
        with self.assertRaises(ValidationError):
            RecordingSubmit(url="没有链接的分享文案")

    def test_link_over_512_rejected(self) -> None:
        with self.assertRaises(ValidationError):
            RecordingSubmit(url="https://example.com/" + "a" * 520)


if __name__ == "__main__":
    unittest.main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从拆塔内功计算器 Excel 抽取网页数据包（公式依赖闭包）与对拍缓存。

用法（需 openpyxl；可用 backend/.venv 运行）：
  backend/.venv/Scripts/python.exe scripts/extract_inner_skill_calc.py <xlsx> --version 4.2.2.1 --updated-at 2026-12-08

输出：
  frontend/src/utils/innerCalc/data/v<version>.json          —— 公式图：闭包内非空单元格 + 用到的 LAMBDA 定义
  frontend/src/utils/innerCalc/__fixtures__/v<version>.cached.json —— 缓存值对拍 fixture（含 WPS 旧缓存 stale 清单）
抽取范围 = 从「内功评级计算器」输出单元格出发的引用闭包（含 LAMBDA 定义体内的引用）；
首版仅内功评级核心：未被引用的武蕴灵窍、装备换装对比等区域不会进入数据包。
生成后可执行 `cd frontend && npx prettier --write src/utils/innerCalc` 统一 JSON 格式。
"""
from __future__ import annotations

import argparse
import json
import re
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "frontend" / "src" / "utils" / "innerCalc" / "data"
FIXTURE_DIR = ROOT / "frontend" / "src" / "utils" / "innerCalc" / "__fixtures__"
SHEETS = ["内功评级计算器", "计算器主体", "计算器副本", "pvp简略计算", "固定数据库"]
SHEET_ORDER = {s: i for i, s in enumerate(SHEETS)}
_REF_RE = re.compile(
    r"(?:([\u4e00-\u9fffA-Za-z_][\w\u4e00-\u9fff.]*)!)?"
    r"(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?"
)
# WPS 不因 LAMBDA 定义名（会心1/会伤1）的依赖变化而重算这些单元格，缓存为旧值
# （线性公式算不出非线性的缓存值）；对拍时从根向下游传播标 stale 跳过。
STALE_ROOTS = ["计算器主体!P43", "计算器主体!P44", "计算器主体!P45",
               "计算器副本!P43", "计算器副本!P44", "计算器副本!P45", "内功评级计算器!D9"]


def build_targets() -> list[tuple[str, str]]:
    """网页工具要读出的全部单元格：评分/分项、收益表、下拉列表、输入格。"""
    R, M, C, DB = "内功评级计算器", "计算器主体", "计算器副本", "固定数据库"
    t: list[tuple[str, str]] = []

    def add(sheet, coords):
        t.extend((sheet, c) for c in coords)

    add(R, [f"{c}{r}" for r in ("7", "8", "11", "12") for c in "PQRSTLN"])
    add(R, [f"D{r}" for r in (16, 17, 18, 19, 29, 30, 31, 32)])
    add(R, [f"{s}{r}" for rows in (range(17, 26), range(30, 39)) for r in rows for s in "GH"])
    add(R, ["J26", "L26", "J39", "L39"])
    add(R, [f"{c}{r}" for r in (26, 40) for c in "PQTU"])
    add(R, [f"{c}{r}" for r in (27, 41) for c in "PT"])
    add(R, [f"{c}{r}" for r in range(17, 26) for c in "QU"])
    add(R, [f"{c}{r}" for r in range(31, 40) for c in "QU"])
    add(R, [f"{c}{r}" for r in range(4, 13) for c in "BCDFGH"] + ["E7", "I7"])
    add(R, [f"{c}{r}" for r in range(4, 11) for c in ("U", "V", "W", "X", "Y")])
    add(R, [f"{c}{r}" for r in range(4, 11) for c in ("BC", "BD", "BG", "BH")])
    add(R, [f"C{r}" for r in range(16, 20)] + [f"C{r}" for r in range(29, 33)])
    slots = [*range(17, 20), *range(21, 26), *range(30, 33), *range(34, 39)]
    add(R, [f"E{r}" for r in slots] + [f"F{r}" for r in slots])
    add(R, [f"{c}{r}" for rows in (range(17, 26), range(31, 40)) for r in rows for c in "OS"])
    add(R, ["R3", "R4"])
    # 武蕴灵窍计算参考（第 41-68 行整块 + 灵窍评分汇总 J7/J8/J11/J12）
    add(R, [f"{c}{r}" for r in range(41, 69) for c in "BCDEFGHI"])
    add(R, ["J7", "J8", "J11", "J12"])
    for model in (M, C):
        add(model, [f"H{r}" for r in range(21, 41)] + [f"G{r}" for r in (21, 27, 31, 34, 38)])
        add(model, [f"{c}{r}" for r in range(21, 41) for c in "IJK"])
        add(model, [f"{c}{r}" for r in range(42, 55) for c in "NOP"])
    add(M, ["B3"])
    add(DB, [f"A{r}" for r in range(2, 20)] + [f"G{r}" for r in range(2, 7)])
    return t


def _scan_refs(text: str, cur_sheet: str, lambdas: dict[str, str]):
    """扫描公式里的单元格引用（可含范围）与 LAMBDA 名称调用。"""
    body = re.sub(r'"[^"]*"', '""', text.lstrip("="))
    cells, names = [], []
    for m in _REF_RE.finditer(body):
        if m.start() > 0 and (body[m.start() - 1].isalnum() or body[m.start() - 1] in "_."):
            continue
        sheet = m.group(1) or cur_sheet
        if sheet not in SHEET_ORDER:
            continue
        first = m.group(2).replace("$", "")
        cells.append((sheet, f"{first}:{m.group(3).replace('$', '')}" if m.group(3) else first))
    for name in lambdas:
        if re.search(r"(?<![\w\u4e00-\u9fff.])" + re.escape(name) + r"\s*\(", body):
            names.append(name)
    return cells, names


def _expand(wb, sheet: str, ref: str) -> list[tuple[str, str]]:
    if ":" not in ref:
        return [(sheet, ref)]
    return [(sheet, c.coordinate) for row in wb[sheet][ref] for c in row]


def collect_closure(wb, lambdas: dict[str, str], targets):
    """从目标单元格求引用闭包，返回 (闭包单元格集合, 用到的 LAMBDA 名称)。"""
    seen: set[tuple[str, str]] = set()
    used: set[str] = set()
    queue: deque[tuple[str, str]] = deque(targets)
    while queue:
        sheet, ref = queue.popleft()
        for key in _expand(wb, sheet, ref):
            if key in seen:
                continue
            seen.add(key)
            raw = wb[sheet][key[1]].value
            text = getattr(raw, "text", raw)
            if not (isinstance(text, str) and text.startswith("=")):
                continue
            refs, names = _scan_refs(text, sheet, lambdas)
            queue.extend((s, r) for s, r in refs if s in SHEET_ORDER)
            for name in names:
                if name not in used:
                    used.add(name)
                    queue.extend((s, r) for s, r in _scan_refs(lambdas[name], sheet, {})[0] if s in SHEET_ORDER)
    return seen, used


def stale_cells(wb, cells: dict) -> list[str]:
    """从 STALE_ROOTS 沿反向引用关系传播出全部受旧缓存影响的单元格。"""
    rev: dict[str, set[str]] = {}
    for key, value in cells.items():
        if isinstance(value, str) and value.startswith("="):
            for ref_sheet, ref in _scan_refs(value, key.split("!", 1)[0], {})[0]:
                for target in _expand(wb, ref_sheet, ref):
                    rev.setdefault(f"{target[0]}!{target[1]}", set()).add(key)
    stale = {root for root in STALE_ROOTS if root in cells}
    queue = deque(stale)
    while queue:
        for dep in rev.get(queue.popleft(), ()):
            if dep not in stale:
                stale.add(dep)
                queue.append(dep)
    return sorted(stale)


def _cell_text(value):
    text = getattr(value, "text", value)
    if isinstance(text, str) and text.startswith("="):
        return "=" + text.lstrip("=")
    return value if isinstance(value, (int, float, str, bool)) or value is None else str(text)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("xlsx", type=Path)
    parser.add_argument("--version", required=True, help="数据包版本号，如 4.2.2.1")
    parser.add_argument("--updated-at", required=True, help="表格更新日期，如 2026-12-08")
    parser.add_argument("--title", default="进攻团内功评级计算器")
    args = parser.parse_args()

    import openpyxl  # 延迟导入：--help 不依赖 openpyxl

    wb = openpyxl.load_workbook(args.xlsx, data_only=False)
    wbv = openpyxl.load_workbook(args.xlsx, data_only=True)
    missing = [s for s in SHEETS if s not in wb.sheetnames]
    if missing:
        raise SystemExit(f"缺少工作表: {missing}")

    lambdas = {name: dn.attr_text for name, dn in wb.defined_names.items()}
    seen, used = collect_closure(wb, lambdas, build_targets())
    cells, cached = {}, {}
    for sheet, coord in sorted(seen, key=lambda x: (SHEET_ORDER[x[0]], x[1])):
        text = _cell_text(wb[sheet][coord].value)
        if text is not None:
            cells[f"{sheet}!{coord}"] = text
        cval = wbv[sheet][coord].value
        if cval is not None:
            cached[f"{sheet}!{coord}"] = cval

    pack = {"meta": {"version": args.version, "updatedAt": args.updated_at, "title": args.title,
                     "sourceFile": args.xlsx.name},
            "names": {name: lambdas[name].lstrip("=") for name in sorted(used)}, "cells": cells}
    fixture = {"version": args.version, "stale": stale_cells(wb, cells), "values": cached}

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    FIXTURE_DIR.mkdir(parents=True, exist_ok=True)
    data_path = DATA_DIR / f"v{args.version}.json"
    fixture_path = FIXTURE_DIR / f"v{args.version}.cached.json"
    data_path.write_text(json.dumps(pack, ensure_ascii=False, indent=0), encoding="utf-8")
    fixture_path.write_text(json.dumps(fixture, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"closure={len(seen)} stored={len(cells)} cached={len(cached)} stale={len(fixture['stale'])} "
          f"lambdas={sorted(used)}")
    print(f"wrote {data_path.relative_to(ROOT)} ({data_path.stat().st_size}B), "
          f"{fixture_path.relative_to(ROOT)} ({fixture_path.stat().st_size}B)")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从拆塔内功计算器 Excel 抽取网页数据包（公式依赖闭包）与对拍缓存。

用法（需 openpyxl；可用 backend/.venv 运行）：
  backend/.venv/Scripts/python.exe scripts/extract_inner_skill_calc.py <xlsx> \
      --version 4.2.2.2 --updated-at 2026-12-16 --variant regular
variant: regular=常规版 / chaoguang=潮光特供版；「计算器主体(抗拆）」「计算器副本（空拆）」
表名按前缀归一化为 计算器主体/计算器副本；输出 packs/v<ver>-<variant>.json 与对拍缓存。
抽取范围 = 评级计算器输出格出发的引用闭包；生成后可 `cd frontend && npx prettier --write src/utils/innerCalc`。
"""
from __future__ import annotations

import argparse
import json
import re
from collections import deque
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "frontend" / "src" / "utils" / "innerCalc" / "packs"
FIXTURE_DIR = ROOT / "frontend" / "src" / "utils" / "innerCalc" / "__fixtures__"
VARIANTS = {"regular": "常规版", "chaoguang": "潮光特供版"}
FIXED_SHEETS = ("内功评级计算器", "pvp简略计算", "固定数据库")
SHEETS = ["内功评级计算器", "计算器主体", "计算器副本", "pvp简略计算", "固定数据库"]
SHEET_ORDER = {s: i for i, s in enumerate(SHEETS)}
_REF_RE = re.compile(
    r"(?:([\u4e00-\u9fffA-Za-z_][\w\u4e00-\u9fff.]*)!)?"
    r"(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?"
)
# WPS 未重算的旧缓存根格：登记后对拍 fixture 会向下游传播标记 stale。
STALE_ROOTS: list[str] = []

def resolve_sheets(wb) -> dict[str, str]:
    """规范表名 -> 实际表名；模型表允许带版本后缀（如 计算器主体(抗拆））。"""
    found: dict[str, str] = {}
    for name in wb.sheetnames:
        if name in FIXED_SHEETS:
            canon = name
        else:
            canon = next((c for c in ("计算器主体", "计算器副本") if name.startswith(c)), None)
        if canon:
            if canon in found:
                raise SystemExit(f"工作表重复匹配: {canon}")
            found[canon] = name
    missing = [c for c in SHEETS if c not in found]
    if missing:
        raise SystemExit(f"缺少工作表: {missing}")
    return {c: found[c] for c in SHEETS}

def norm_formula(text: str, actual_of: dict[str, str]) -> str:
    for canon, actual in actual_of.items():
        if actual != canon:
            text = text.replace(f"'{actual}'!", f"{canon}!").replace(f"{actual}!", f"{canon}!")
    return text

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
    add(R, ["R3", "R4", "K4"])
    add(R, [f"{c}{r}" for r in range(42, 71) for c in "BCDEFGHIJKLMNOP"])  # 武蕴灵窍两套区块
    for model in (M, C):
        add(model, [f"{c}{r}" for r in range(21, 41) for c in "GH"])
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

def _expand(wss: dict, sheet: str, ref: str) -> list[tuple[str, str]]:
    if ":" not in ref:
        return [(sheet, ref)]
    return [(sheet, c.coordinate) for row in wss[sheet][ref] for c in row]

def collect_closure(wss: dict, lambdas: dict[str, str], targets, actual_of: dict[str, str]):
    """从目标单元格求引用闭包，返回 (闭包单元格集合, 用到的 LAMBDA 名称)。"""
    seen: set[tuple[str, str]] = set()
    used: set[str] = set()
    queue: deque[tuple[str, str]] = deque(targets)
    while queue:
        sheet, ref = queue.popleft()
        for key in _expand(wss, sheet, ref):
            if key in seen:
                continue
            seen.add(key)
            raw = wss[sheet][key[1]].value
            text = getattr(raw, "text", raw)
            if not (isinstance(text, str) and text.startswith("=")):
                continue
            refs, names = _scan_refs(norm_formula(text, actual_of), sheet, lambdas)
            queue.extend((s, r) for s, r in refs if s in SHEET_ORDER)
            for name in names:
                if name not in used:
                    used.add(name)
                    queue.extend((s, r) for s, r in _scan_refs(lambdas[name], sheet, {})[0] if s in SHEET_ORDER)
    return seen, used

def stale_cells(wss: dict, cells: dict) -> list[str]:
    """从 STALE_ROOTS 沿反向引用关系传播出全部受旧缓存影响的单元格。"""
    rev: dict[str, set[str]] = {}
    for key, value in cells.items():
        if isinstance(value, str) and value.startswith("="):
            for ref_sheet, ref in _scan_refs(value, key.split("!", 1)[0], {})[0]:
                for target in _expand(wss, ref_sheet, ref):
                    rev.setdefault(f"{target[0]}!{target[1]}", set()).add(key)
    stale = {root for root in STALE_ROOTS if root in cells}
    queue = deque(stale)
    while queue:
        for dep in rev.get(queue.popleft(), ()):
            if dep not in stale:
                stale.add(dep)
                queue.append(dep)
    return sorted(stale)

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("xlsx", type=Path)
    parser.add_argument("--version", required=True, help="数据包版本号，如 4.2.2.2")
    parser.add_argument("--updated-at", required=True, help="表格更新日期，如 2026-12-16")
    parser.add_argument("--variant", required=True, choices=sorted(VARIANTS))
    parser.add_argument("--title", default="进攻团内功评级计算器")
    args = parser.parse_args()

    import openpyxl  # 延迟导入：--help 不依赖 openpyxl

    wb = openpyxl.load_workbook(args.xlsx, data_only=False)
    wbv = openpyxl.load_workbook(args.xlsx, data_only=True)
    actual_of = resolve_sheets(wb)
    wss = {canon: wb[actual] for canon, actual in actual_of.items()}
    wvs = {canon: wbv[actual] for canon, actual in actual_of.items()}
    lambdas = {name: norm_formula(dn.attr_text, actual_of) for name, dn in wb.defined_names.items()}

    seen, used = collect_closure(wss, lambdas, build_targets(), actual_of)
    cells, cached = {}, {}
    for sheet, coord in sorted(seen, key=lambda x: (SHEET_ORDER[x[0]], x[1])):
        raw = wss[sheet][coord].value
        text = getattr(raw, "text", raw)
        if isinstance(text, str) and text.startswith("="):
            cells[f"{sheet}!{coord}"] = "=" + norm_formula(text, actual_of).lstrip("=")
        elif text is not None:
            cells[f"{sheet}!{coord}"] = raw if isinstance(raw, (int, float, str, bool)) else str(text)
        cval = wvs[sheet][coord].value
        if cval is not None:
            cached[f"{sheet}!{coord}"] = cval

    stem = f"v{args.version}-{args.variant}"
    pack = {"meta": {"version": args.version, "updatedAt": args.updated_at, "title": args.title,
                     "sourceFile": args.xlsx.name, "variant": args.variant,
                     "variantLabel": VARIANTS[args.variant]},
            "names": {name: lambdas[name].lstrip("=") for name in sorted(used)}, "cells": cells}
    fixture = {"version": stem, "variant": args.variant, "stale": stale_cells(wss, cells), "values": cached}

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    FIXTURE_DIR.mkdir(parents=True, exist_ok=True)
    data_path, fixture_path = DATA_DIR / f"{stem}.json", FIXTURE_DIR / f"{stem}.cached.json"
    data_path.write_text(json.dumps(pack, ensure_ascii=False, indent=0), encoding="utf-8")
    fixture_path.write_text(json.dumps(fixture, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"[{args.variant}] closure={len(seen)} stored={len(cells)} cached={len(cached)} "
          f"stale={len(fixture['stale'])} lambdas={sorted(used)}")
    print(f"wrote {data_path.relative_to(ROOT)} ({data_path.stat().st_size}B), "
          f"{fixture_path.relative_to(ROOT)} ({fixture_path.stat().st_size}B)")

if __name__ == "__main__":
    main()

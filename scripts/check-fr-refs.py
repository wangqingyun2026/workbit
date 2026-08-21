# -*- coding: utf-8 -*-
"""FR 引用完整性检查（切片前/切片后通用）。

用法：
    python scripts/check-fr-refs.py                 # 检查 docs/specs/
    python scripts/check-fr-refs.py --graph         # 附带模块×模块引用矩阵
    python scripts/check-fr-refs.py --max-lines 800 # 自定义单文件行数上限

退出码：0 = 全绿；1 = 有死链或重复定义（阻断）；0 但有告警 = 仅超限/跨片偏多。

设计前提（PRD 切片化后的护栏）：
- FR 有两种合法定义形态：`#### FR-XXX-NNN 标题` 和表格行 `| FR-XXX-NNN | ... |`
- 切片之间只交叉引用、不互相定义 → 同一编号只能有一处定义
- 被引用但无定义 = 死链，必须阻断
"""
import argparse
import io
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

FR_RE = re.compile(r"FR-([A-Z]+)-(\d{3})")
# 标题定义支持三种写法：
#   #### FR-TASK-001 任务列表                    → 单个
#   #### FR-PROJ-011~012 审核人配置              → 区间
#   #### FR-PROJ-007~008/010 项目成员管理        → 区间 + 枚举混合
HEAD_DEF = re.compile(r"^#{3,4}\s+FR-([A-Z]+)-([\d~/]+)")
TABLE_DEF = re.compile(r"^\|\s*(FR-[A-Z]+-\d{3})\s*\|")


def expand_heading(mod, spec):
    """把 '007~008/010' 展开成 ['FR-PROJ-007', 'FR-PROJ-008', 'FR-PROJ-010']。"""
    out = []
    for tok in spec.split("/"):
        if "~" in tok:
            a, b = tok.split("~", 1)
            if a.isdigit() and b.isdigit():
                out += [f"FR-{mod}-{n:03d}" for n in range(int(a), int(b) + 1)]
        elif tok.isdigit():
            out.append(f"FR-{mod}-{int(tok):03d}")
    return out

ROOT = Path(__file__).resolve().parent.parent
SPECS = ROOT / "docs" / "specs"

# 横切契约块：必须留在主干（workbit-prd.md），不得下沉到切片。
# 依据：块间入度 + 主干引用 Top-12（见 _VibeCoding工作流优化方案.md §9.2）
CORE_FR = (
    {f"FR-TASK-{n:03d}" for n in range(6, 15)}          # 状态机流转 9 态（被引 76 次）
    | {f"FR-ANALYTICS-{n:03d}" for n in range(1, 7)}    # §7.8 复盘统计（27 次）
    | {f"FR-NOTI-{n:03d}" for n in range(1, 8)}         # §7.9 通知系统（23 次）
    | {"FR-PROJ-013",   # 项目创建三级审批   43 次
       "FR-TASK-021",   # 任务审核           30 次
       "FR-PROJ-002",   # 创建项目           24 次
       "FR-PROJ-014",   # 项目负责人变更     22 次
       "FR-TASK-001",   # 任务列表           20 次
       "FR-TASK-015",   # 看板拖拽           16 次
       "FR-TASK-002",   # 创建任务           14 次
       "FR-PROJ-001",   # 项目列表           13 次
       "FR-TASK-029"}   # 关注列表           13 次
)
TRUNK = "workbit-prd.md"


def scan(files):
    """返回 (定义表, 引用表, 文件规模表)。

    定义优先级：heading > table-row。同一编号已有 heading 定义时，
    正文里的表格行（如 §11 追溯矩阵、状态机流转表）一律视为引用，不是定义。
    """
    heads = defaultdict(list)     # fr -> [(file, line, 形态)]
    tables = defaultdict(list)
    refs = defaultdict(Counter)   # file -> Counter(fr)
    sizes = {}                    # file -> (行数, 字符数)
    for f in files:
        text = f.read_text(encoding="utf-8")
        lines = text.split("\n")
        sizes[f.name] = (len(lines), len(text))
        for i, l in enumerate(lines, 1):
            if m := HEAD_DEF.match(l):
                ids = expand_heading(m.group(1), m.group(2))
                kind = "heading" if len(ids) == 1 else f"heading(区间×{len(ids)})"
                for fr in ids:
                    heads[fr].append((f.name, i, kind))
            elif m := TABLE_DEF.match(l.strip()):
                tables[m.group(1)].append((f.name, i, "table-row"))
        for m in FR_RE.finditer(text):
            refs[f.name][f"FR-{m.group(1)}-{m.group(2)}"] += 1

    defs = dict(heads)
    for fr, locs in tables.items():
        if fr not in defs:
            defs[fr] = locs
    return defs, refs, sizes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max-lines", type=int, default=800)
    ap.add_argument("--graph", action="store_true", help="输出模块×模块引用矩阵")
    ap.add_argument("--path", default=str(SPECS))
    args = ap.parse_args()

    base = Path(args.path)
    files = sorted(p for p in base.rglob("*.md") if p.is_file())
    if not files:
        print(f"✗ {base} 下没有 .md 文件")
        return 2

    defs, refs, sizes = scan(files)
    all_refs = Counter()
    for c in refs.values():
        all_refs.update(c)

    blocking = 0
    warning = 0
    print(f"扫描 {len(files)} 个文件，FR 定义 {len(defs)} 个，引用出现 {sum(all_refs.values())} 次\n")

    # --- 1. 死链（阻断） ---
    dead = sorted(f for f in all_refs if f not in defs)
    print("## 1. 死链（被引用、无定义）")
    if dead:
        blocking += len(dead)
        print(f"   ✗ {len(dead)} 个编号 / 累计引用 {sum(all_refs[d] for d in dead)} 次")
        for d in dead:
            where = ", ".join(sorted(fn for fn, c in refs.items() if d in c))
            print(f"     {d:<20} 被引 {all_refs[d]:>3} 次   出现于 {where}")
    else:
        print("   ✓ 无")

    # --- 2. 重复定义（阻断：违反「只引用不定义」） ---
    dup = {f: v for f, v in defs.items() if len(v) > 1}
    print("\n## 2. 重复定义（同一 FR 在多处定义）")
    if dup:
        blocking += len(dup)
        print(f"   ✗ {len(dup)} 个")
        for f, locs in sorted(dup.items()):
            print(f"     {f:<20} " + " | ".join(f"{fn}:{ln}({kind})" for fn, ln, kind in locs))
    else:
        print("   ✓ 无")

    # --- 3. 定义形态一致性（告警：形态决定切片能否按 FR 为原子单位切） ---
    kinds = Counter(v[0][2].split("(")[0] + ("(区间)" if "区间" in v[0][2] else "")
                    for v in defs.values())
    print("\n## 3. 定义形态分布（切片的原子单位）")
    for k, n in kinds.most_common():
        print(f"   {k:<16}{n:>4} 个编号")
    if len(kinds) > 1:
        warning += 1
        rng = {(v[0][0], v[0][1]) for v in defs.values() if "区间" in v[0][2]}
        tbl = sorted(f for f, v in defs.items() if v[0][2] == "table-row")
        print(f"   ⚠ 三种粒度并存 → FR 编号不能直接当切片原子单位")
        print(f"     区间标题 {len(rng)} 处（一段覆盖多个编号，切片时不可拆开）")
        if tbl:
            print(f"     表格行 {len(tbl)} 个（结构深度低于 heading）："
                  f"{', '.join(tbl[:8])}{' …' if len(tbl) > 8 else ''}")

    # --- 4. 核心契约 FR 归属（告警） ---
    print("\n## 4. 核心契约 FR 是否留在主干")
    misplaced = [(f, defs[f][0][0]) for f in sorted(CORE_FR)
                 if f in defs and defs[f][0][0] != TRUNK]
    missing = [f for f in sorted(CORE_FR) if f not in defs]
    if misplaced:
        warning += len(misplaced)
        for f, fn in misplaced:
            print(f"   ⚠ {f:<20} 定义在 {fn}，应留 {TRUNK}")
    if missing:
        blocking += len(missing)
        for f in missing:
            print(f"   ✗ {f:<20} 无定义")
    if not misplaced and not missing:
        print(f"   ✓ {len(CORE_FR)} 个核心 FR 全部在 {TRUNK}")

    # --- 5. 跨文件引用（切片后的真实装载成本） ---
    home = {f: v[0][0] for f, v in defs.items()}
    cross = Counter()
    for fn, c in refs.items():
        for fr, n in c.items():
            if fr in home and home[fr] != fn:
                cross[(fn, home[fr])] += n
    print("\n## 5. 跨文件引用（装载一个切片时需要额外打开的文件）")
    if cross:
        print(f"   跨文件引用边合计 {sum(cross.values())}")
        for (a, b), n in cross.most_common(12):
            print(f"     {a:<28} → {b:<28} {n:>4}")
    else:
        print("   ✓ 无跨文件引用（尚未切片，或切得很干净）")

    # --- 6. 文件规模 ---
    print(f"\n## 6. 文件规模（上限 {args.max_lines} 行）")
    for fn, (ln, ch) in sorted(sizes.items(), key=lambda x: -x[1][0]):
        flag = ""
        if ln > args.max_lines:
            flag = " ⚠超限"
            warning += 1
        print(f"   {fn:<34}{ln:>6} 行 {ch:>8} 字符{flag}")

    print("\n" + "=" * 60)
    if blocking:
        print(f"✗ 阻断项 {blocking} 个，告警 {warning} 个")
        return 1
    print(f"✓ 无阻断项" + (f"，告警 {warning} 个" if warning else "，全绿"))
    return 0


if __name__ == "__main__":
    sys.exit(main())

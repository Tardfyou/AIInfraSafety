"""Check the editorial catalog and generate the public reading map and BibTeX.

Only use the versioned JSON corpus. Never open the running website's private DB.
"""

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from radar.catalog import ROOT as DATA  # noqa: E402
from radar.catalog import cite  # noqa: E402
from radar.config import TRACKS, localday  # noqa: E402
from radar.items import identity, valid_url  # noqa: E402
from radar.plans import EXAMPLES  # noqa: E402

OUT = ROOT / "docs"
ORDER = ("infra", "agent")


def label(s):
    return s.replace("[", "\\[").replace("]", "\\]").replace("|", "\\|")


def norm(s):
    return re.sub("[^a-z0-9]", "", s.lower())


def catalog():
    paths = {}
    ids, titles, publications = set(), set(), set()
    for track in ORDER:
        for g in json.loads((DATA / (track + ".json")).read_text()):
            slug = g["slug"]
            if slug in paths or not re.fullmatch(r"[a-z0-9-]+", slug):
                raise ValueError(f"无效路线 {slug}")
            if len(g["papers"]) != 8 or not all(
                g[k].strip()
                for k in ("group", "title", "current", "exercise", "question", "sequence")
            ):
                raise ValueError(f"不完整的路线 {slug}")
            paths[slug] = {**g, "track": track}
            for p in g["papers"]:
                if ("publication_title" in p or "publication_authors" in p) and not p.get(
                    "publication"
                ):
                    raise ValueError(f"缺少出版信息来源 {p['name']}")
                if not p.get("publication_title", p["title"]).strip() or not all(
                    name.strip() for name in p.get("publication_authors", p["authors"])
                ):
                    raise ValueError(f"出版题录不完整 {p['name']}")
                i = identity(p["url"])
                key = norm(p["title"])
                pub = p.get("publication") or p["url"]
                if i in ids or key in titles or identity(pub) in publications:
                    raise ValueError(f"重复论文 {slug} {p['name']}")
                if any(
                    not valid_url(x) or not x.startswith("https://") for x in (p["url"], pub)
                ):
                    raise ValueError(f"缺少原文链接 {p['name']}")
                if not p["authors"] or any(
                    not a.strip() or "Award Winner" in a for a in p["authors"]
                ):
                    raise ValueError(f"作者字段无效 {key}")
                if not (1900 <= p["year"] <= int(localday()[:4])) or any(
                    not p[k].strip()
                    for k in ("name", "title", "zh", "method", "guide", "question", "venue")
                ):
                    raise ValueError(f"题录或导读不完整 {key}")
                ids.add(i)
                titles.add(key)
                publications.add(identity(pub))
    for slug, g in paths.items():
        nxt = set(g["next_topics"])
        if not nxt.issubset(paths) or slug in nxt or len(nxt) != 2:
            raise ValueError(f"延伸路线无效 {slug}")
    return paths


def render(paths):
    refs = []
    papers = [p for g in paths.values() for p in g["papers"]]
    years = [p["year"] for p in papers]
    totals = Counter(g["track"] for g in paths.values())
    venues = sum(x["venue"] != "arXiv" for x in papers)
    lines = [
        "# 安全论文阅读地图",
        "",
        f"{len(paths)} 条路线 · {len(papers)} 篇不同论文 · {min(years)} 至 {max(years)} 年",
        "",
        f"AI Infra 安全有 {totals['infra']} 条路线，Agent 安全有 {totals['agent']} 条。每条路线的前两篇入门，中间四篇对照方法，最后两篇追踪进展或讨论边界。可下载[整库 BibTeX](AIInfraSafety.bib)。",
        "",
        f"其中 {venues} 篇标有出版来源，其他 {len(papers) - venues} 篇按 arXiv 开放版本登记。使用 arXiv 链接不代表论文从未正式发表。年份采用所列版本。文献是面向研究入门的精选，不能替代系统性文献检索。",
        "",
        "部署后打开“论文精选”，可以搜索作者和研究方法、查看中文导读、做笔记、归档并导出收藏夹内的精选引用。原论文著作权归原作者和出版方。",
        "",
        "## 可以从这里开始",
        "",
        "- 第一次读系统论文，可以从[模型与测量](#systems)读到[在线推理](#serving)、[KV 缓存](#kv)和[共享隔离](#isolation)。",
        "- 研究训练可信性，可以从[训练并行](#parallel)读到[故障恢复](#resilience)、[可验证执行](#verification)和[模型制品](#artifacts)。",
        "- 第一次读智能体安全，可以从[智能体架构](#agency)读到[权限委托](#capabilities)、[指令分层](#injection)和[安全评测](#evaluation)。",
        "- 研究多智能体协作，可以从[编排与诊断](#multiagent)读到[身份传播](#delegation)、[情境隐私](#privacy)和[行为监控](#control)。",
        "- 研究推理服务的真实开销，可以对照[加速器数据流](#accelerators)、[服务测量](#service-metrics)、[端侧推理](#on-device)和[能耗](#energy)。",
        "- 判断评测结论能否复用，可以从[标注分歧](#annotation)读到[评测污染](#contamination)、[群体表现](#subgroups)和[裁判一致性](#judges)。",
        "- 检查工具调用是否满足用户意图，可以从[主动澄清](#clarification)读到[结构化输出](#structured)、[手机操作](#mobile)和[长任务](#horizon)。",
        "",
    ]
    covered = set()
    templates = set()
    lines += [
        "## 按目标选读",
        "",
        "每个专题都能在站内保存为个人计划，也可调整顺序和阅读深度。先读每条路线的前 2 篇，核心版读前 6 篇，完整版读 8 篇。已读进度跨计划共享。",
        "",
        "| 专题 | 阅读次序 | 完成后试一试 |",
        "|---|---|---|",
    ]
    for sample in EXAMPLES:
        slugs = sample["topics"]
        if (
            sample["slug"] in templates
            or len(slugs) != len(set(slugs))
            or not set(slugs).issubset(paths)
            or not slugs
        ):
            raise ValueError(f"计划中的路线错误 {sample['slug']}")
        templates.add(sample["slug"])
        covered.update(slugs)
        sequence = " → ".join(f"[{label(paths[t]['title'])}](#{t})" for t in slugs)
        lines.append(
            f"| {label(sample['title'])} | {sequence} | {label(sample['outcome'])} |"
        )
    if set(paths) != covered:
        raise ValueError("还有路线未纳入选读专题")
    lines.append("")
    for key in ORDER:
        lines.extend(["## " + TRACKS[key], "", "| 主题 | 路线 | 前两篇 |", "|---|---|---|"])
        for slug, g in paths.items():
            if g["track"] != key:
                continue
            pair = " → ".join(label(x["name"]) for x in g["papers"][:2])
            lines.append(f"| {g['group']} | [{g['title']}](#{slug}) | {pair} |")
        lines.append("")
    lines.extend(["## 分方向清单", ""])
    for slug, g in paths.items():
        lines.extend(
            [
                f'<a id="{slug}"></a>',
                "",
                f"### {g['title']}",
                "",
                g["question"],
                "",
                g["sequence"],
                "",
                g["current"],
                "",
            ]
        )
        for n, p in enumerate(g["papers"], 1):
            outlet = f"{label(p['venue'])} {p['year']}"
            if p.get("publication"):
                if p.get("publication_title"):
                    outlet += " · " + label(p["publication_title"])
                outlet = f"[{outlet}]({p['publication']})"
            lines.append(
                f"{n}. **{label(p['name'])}**　[{label(p['title'])}]({p['url']}) · {outlet} · {p['method']}"
            )
            entry = {
                "item_id": identity(p["url"]),
                "name": p["name"],
                "publication": p.get("publication", ""),
                "year": p["year"],
                "venue": p["venue"],
                "citation": p.get("publication_title", p["title"]),
                "author_list": json.dumps(p.get("publication_authors", p["authors"])),
                "url": p["url"],
            }
            refs.append(cite(entry))
        links = " · ".join(f"[{paths[t]['title']}](#{t})" for t in g["next_topics"])
        lines.extend(["", f"**读后自测**　{g['exercise']}", "", f"延伸阅读　{links}", ""])
    return {"reading-map.md": "\n".join(lines), "AIInfraSafety.bib": "\n".join(refs)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    guides = catalog()
    for name, text in render(guides).items():
        path = OUT / name
        if args.check:
            if not path.exists() or text != path.read_text():
                raise SystemExit(f"请更新 {path.name}")
        else:
            path.write_text(text)
    print(
        f"{len(guides)} 条路线，{sum(len(g['papers']) for g in guides.values())} 篇论文，题录检查通过"
    )


if __name__ == "__main__":
    main()

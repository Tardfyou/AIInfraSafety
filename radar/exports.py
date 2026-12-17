"""Public reading outputs contain no private notes or account state."""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from datetime import UTC, datetime
from email.utils import format_datetime
from html import escape

from .config import CREDIT, KINDS, LICENSE, TRACKS
from .library import digest, listing


def title(item):
    return item["zh_title"] or item["title"]


def snippet(item):
    return item["zh_summary"] or item["summary"]


def human_track(item):
    return TRACKS.get(item["track"], "Agent 安全 / AI Infra 安全")


def label(item):
    return {"digest": "上游日报收录", "announcement": "arXiv 公告"}.get(
        item["precision"], "原文发布"
    )


def md(value):
    return re.sub(r"([\\\[\]\x60*_<>!#|])", r"\\\1", value)


def markdown(conn, when, track=""):
    group = digest(conn, when, track, private=False)
    counts = group["counts"]
    lines = [
        f"# {TRACKS.get(track, 'AIInfraSafety')} · 安全日报 · {when}",
        "",
        " · ".join(f"{counts[k]} 条{v}" for k, v in KINDS.items()),
        "",
    ]
    if group["topics"]:
        lines.extend(
            ["当日主题　" + " · ".join(f"{t} ({n})" for t, n in group["topics"]), ""]
        )
    for kind, caption in KINDS.items():
        if not counts[kind]:
            continue
        lines.extend(["## " + caption, ""])
        for item in group["items"]:
            if item["kind"] != kind:
                continue
            url = item["url"].replace("(", "%28").replace(")", "%29")
            lead = f"### [{md(title(item))}]({url})"
            lines.extend(
                [
                    lead,
                    "",
                    f"{md(item['source'])} · {human_track(item)} · {label(item)}",
                    "",
                ]
            )
            if item["zh_title"]:
                lines.extend(["本机机译 · " + md(item["title"]), ""])
            if snippet(item):
                lines.extend([md(snippet(item)), ""])
            if item["credit"]:
                lines.extend([f"[AI Safety HOT 收录页]({item['credit']})", ""])
    lines.extend(
        [
            "---",
            "",
            f"部分短摘要及题录来自 {CREDIT}，经本地筛选和分类。上游仓库文字遵循 [CC BY-NC 4.0]({LICENSE})。",
            "原作版权归原作者与来源所有。日期按北京时间，机器翻译仅供参考，请以原文为准。",
            "",
        ]
    )
    return "\n".join(lines)


def rss(conn, args, base):
    filters = {k: args.get(k, "") for k in ("track", "tag", "kind", "q")}
    rows = listing(conn, {**filters, "limit": "50"}, private=False)["items"]
    root = ET.Element("rss", version="2.0")
    channel = ET.SubElement(root, "channel")
    heading = " · ".join(
        k
        for k in [
            "AIInfraSafety",
            TRACKS.get(filters["track"]),
            KINDS.get(filters["kind"]),
            filters["tag"],
            filters["q"],
        ]
        if k
    )
    ET.SubElement(channel, "title").text = heading
    ET.SubElement(channel, "link").text = base
    ET.SubElement(
        channel, "description"
    ).text = (
        f"本地安全阅读站。部分条目经 {CREDIT} 收录，仓库文字采用 CC BY-NC 4.0 · {LICENSE}"
    )
    ET.SubElement(channel, "language").text = "zh-CN"
    ET.SubElement(channel, "ttl").text = "30"
    for row in rows:
        n = ET.SubElement(channel, "item")
        ET.SubElement(n, "title").text = title(row)
        ET.SubElement(n, "link").text = row["url"]
        ET.SubElement(n, "guid", isPermaLink="false").text = "aiinfrasafety:" + row["id"]
        if row["precision"] in ("time", "announcement"):
            dt = datetime.fromtimestamp(row["published"], UTC)
            ET.SubElement(n, "pubDate").text = format_datetime(dt, usegmt=True)
        for tag in [human_track(row), KINDS[row["kind"]], *row["tags"]]:
            ET.SubElement(n, "category").text = tag
        desc = escape(row["source"]) + " · " + label(row) + " " + row["day"] + "<br/>"
        if row["zh_title"]:
            desc += "本机机译 · " + escape(row["title"]) + "<br/>"
        desc += escape(snippet(row))
        if row["credit"]:
            desc += f'<br/><a href="{escape(row["credit"], quote=True)}">AI Safety HOT</a> · <a href="{LICENSE}">CC BY-NC 4.0</a>'
        ET.SubElement(n, "description").text = desc
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)

"""Adapters for public feeds. Never follow links found in articles or run their content."""

from __future__ import annotations

import json
import re

from defusedxml import ElementTree as XML

from .items import Item, clean, valid_url


def parse_feed(data, source):
    root = XML.fromstring(data, forbid_dtd=True)
    if root.tag.split("}")[-1].lower() not in {"feed", "rss", "rdf"}:
        raise ValueError("预期 RSS 或 Atom 格式")
    nodes = root.findall(".//{*}item") or root.findall("{*}entry")
    for node in nodes[:2500]:

        def field(*names, node=node):
            for name in names:
                value = node.findtext("{*}" + name)
                if value:
                    return value
            return ""

        title = clean(field("title"), 300, True)
        link = field("link")
        if not link:
            link = next(
                (
                    n.get("href", "")
                    for n in node.findall("{*}link")
                    if n.get("rel", "alternate") == "alternate"
                ),
                "",
            )
        date = field("pubDate", "published", "date", "updated")
        abstract = field("description", "summary", "content", "encoded")
        if source.type == "arxiv":
            # RSS timestamps are announcement dates. Versions share a canonical ID.
            text = re.sub(r"(?si)^arxiv:.{0,180}?abstract:\s*", "", abstract)
            yield Item(
                title,
                link,
                source.name,
                date,
                clean(text, 1100),
                authors=field("creator", "author"),
                kind="paper",
                precision="announcement",
            )
        else:
            yield Item(title, link, source.name, date, clean(abstract, 480, True), quality=2)


def parse_hot(data):
    """Decode a legacy saved response offline. The public upstream API has been retired."""
    payload = data.decode("utf-8-sig").strip()
    if payload.startswith(("event:", "data:")):
        payload = "\n".join(
            s[5:].strip() for s in payload.splitlines() if s.startswith("data:")
        )
    packet = json.loads(payload)
    result = packet.get("result", {})
    if "error" in packet or result.get("isError"):
        raise ValueError("上游简报接口暂时不可用")
    body = result.get("structuredContent") or json.loads(result["content"][0]["text"])
    rows = []
    for entry in body["items"]:
        links = entry.get("links") or {}
        date = entry.get("publishedAt") or entry.get("publishedDate")
        rows.append(
            Item(
                entry.get("title"),
                links.get("original") or links.get("aihot"),
                (entry.get("source") or {}).get("name", "AI Safety HOT"),
                date,
                entry.get("summary"),
                original=entry.get("originalTitle"),
                credit=links.get("aihot"),
                story=(entry.get("story") or {}).get("publicId", ""),
                quality=5,
            )
        )
    page = body.get("page", {})
    return rows, page.get("nextCursor") if page.get("hasMore") else None


DIGEST = re.compile(
    r"^\d+[、.]\s*\[(.+?)\]\((https?://\S+?)\)[：:]\s*(.+?)\s+——\s*(.*?)\s*[｜|]\[站内\]\((https?://aisafetyhot\.com/[^)]+)\)"
)


def parse_archive(path, data):
    day = path.split("/")[-1].split(".")[0]
    if path.startswith("daily/"):
        markdown = data.decode("utf-8-sig")
        n = 0
        for line in markdown.splitlines():
            m = DIGEST.match(line)
            if not m:
                continue
            title, url, summary, source, credit = m.groups()
            n += 1
            yield Item(
                title,
                url,
                source,
                day,
                summary,
                credit=credit,
                precision="digest",
                quality=3,
            )
        if not n and ("站内" in markdown or "# AI 安全日报" not in markdown):
            raise ValueError("日报格式已变化")
        return
    rows = json.loads(data)
    if not isinstance(rows, list):
        raise ValueError("论文归档格式已变化")
    for row in rows[:500]:
        links = row.get("links") or {}
        date = row.get("date") or row.get("publishedAt")
        venue = row.get("venue") or (
            "arXiv " + row["arxivId"] if row.get("arxivId") else "AI Safety HOT"
        )
        if date and len(date) < 10:
            date = None
        yield Item(
            row.get("titleZh") or row.get("title"),
            row.get("url") or links.get("paper"),
            venue,
            date or day,
            row.get("line") or row.get("summaryZh") or "",
            original=row.get("title"),
            authors=", ".join(x for x in row.get("authors", []) if isinstance(x, str)),
            credit=row.get("site") or links.get("aisafetyhot"),
            kind="paper",
            precision="" if date else "digest",
            quality=5 if row.get("line") else 4,
        )


SEVERITIES = {
    "low": "低",
    "moderate": "中",
    "medium": "中",
    "high": "高",
    "critical": "严重",
}


def parse_advisories(data, source):
    """Display maintainer-supplied remediation metadata only. No proof of concept or body."""
    rows = json.loads(data)
    if not isinstance(rows, list):
        raise ValueError("项目公告返回格式已变化")
    for row in rows:
        if row.get("withdrawn_at") or row.get("state") != "published":
            continue
        url = valid_url(row.get("html_url"))
        if not url:
            continue
        fixes = []
        for component in row.get("vulnerabilities") or []:
            package = clean((component.get("package") or {}).get("name"), 55)
            version = clean(component.get("patched_versions"), 70)
            if version:
                fixes.append(f"{package} {version}".strip())
        patched = "、".join(dict.fromkeys(fixes))
        severity = (row.get("severity") or "").lower()
        code = row.get("cve_id") or row.get("ghsa_id") or ""
        remedy = (
            "维护者列出的修复版本为 " + patched + "。"
            if patched
            else "请在项目公告中核对修复进度和维护者建议。"
        )
        text = f"{code} · 维护者评级为{SEVERITIES.get(severity, '未知')}。{remedy}"
        title = clean(row.get("summary"), 255)
        if not title:
            continue
        yield Item(
            f"{source.name.split('/')[-1]} · {title}",
            url,
            source.name,
            row.get("published_at"),
            text,
            kind="advisory",
            severity=severity,
            track=source.track,
            quality=7,
        )

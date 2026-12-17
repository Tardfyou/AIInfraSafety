"""Incremental readers. Persist cursor boundaries as public item IDs, never private tokens."""

from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import dataclass, field
from datetime import date, timedelta

from . import db
from .config import SETTINGS, localday
from .items import Item
from .parsers import parse_advisories, parse_archive, parse_feed, parse_hot
from .topics import route

LOGGER = logging.getLogger(__name__)
TREE = "https://api.github.com/repos/wuyoscar/AISafetyHot/git/trees/main?recursive=1"
RAW = "https://raw.githubusercontent.com/wuyoscar/AISafetyHot/main/"
ARCHIVE_FILE = re.compile(
    r"(?:daily/\d{4}/(\d{4}-\d{2}-\d{2})\.md|(?:daily-papers|papers)/\d{4}/(\d{4}-\d{2}-\d{2})\.json)$"
)


@dataclass
class Result:
    items: list[Item] = field(default_factory=list)
    checkpoints: dict = field(default_factory=dict)
    received: int = 0
    unchanged: bool = False
    etag: str = ""
    modified: str = ""
    error: str = ""
    retry: int = 0

    def consider(self, rows, max_days=None):
        threshold = int(time.time()) - max_days * 86400 if max_days else 0
        for item in rows:
            self.received += 1
            if item.normalize() and item.published >= threshold and route(item):
                self.items.append(item)


def archive_files(tree, history):
    earliest = (date.fromisoformat(localday()) - timedelta(days=history - 1)).isoformat()
    rows = {}
    if tree.get("truncated"):
        raise ValueError("上游目录过大，索引被截断")
    for obj in tree["tree"]:
        path = obj.get("path", "")
        m = ARCHIVE_FILE.fullmatch(path)
        if m and earliest <= (m[1] or m[2]) <= localday():
            rows[path] = obj["sha"]
    return rows


def archive(http, state):
    with db.session() as conn:
        visited = json.loads(db.get(conn, "archive_seen", "{}"))
    latest = http.fetch(TREE, state=state)
    if latest.unchanged:
        return Result(unchanged=True)
    files = archive_files(json.loads(latest.body), SETTINGS["history_days"])
    if not files:
        raise ValueError("近期没有有效归档，请检查上游")
    result = Result(etag=latest.etag, modified=latest.modified)
    failed = 0
    updates = sorted(
        (p for p in files if files[p] != visited.get(p)),
        key=lambda p: p.split("/")[-1],
        reverse=True,
    )
    for path in updates:
        try:
            data = http.fetch(RAW + path).body
            parsed = list(parse_archive(path, data))
            result.consider(parsed)
            visited[path] = files[path]
        except Exception as exc:
            failed += 1
            LOGGER.warning("读取归档失败 %s %s", path, str(exc)[:120])
            if getattr(exc, "retry", 0) or failed >= 4:
                result.retry = getattr(exc, "retry", 0)
                break
    if failed:
        result.error = f"{sum(files[p] != visited.get(p) for p in updates)} 份归档待重试"
        result.etag = result.modified = ""
    result.checkpoints["archive_seen"] = json.dumps(
        {k: v for k, v in visited.items() if k in files}
    )
    result.unchanged = not updates
    return result


def hot(http, source):
    with db.session() as conn:
        seen = json.loads(db.get(conn, "hot_ids", "[]"))
    result = Result()
    cursor = None
    incoming = []
    # Only public 7-day summaries. At most three pages per routine refresh.
    for _ in range(3 if seen else 10):
        args = {"window": "7d", "mode": "selected", "limit": 20}
        if cursor:
            args["cursor"] = cursor
        request = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": "aisafetyhot_get_latest", "arguments": args},
        }
        try:
            response = http.fetch(source.url, payload=request)
            page, cursor = parse_hot(response.body)
        except Exception as e:
            if not incoming:
                raise
            result.error = "简报未读完，将重试"
            result.retry = getattr(e, "retry", 0)
            return result
        result.consider(page)
        ids = [x.credit for x in page if x.credit]
        incoming.extend(ids)
        if not cursor or any(x in seen for x in ids):
            break
    if incoming:
        result.checkpoints["hot_ids"] = json.dumps(list(dict.fromkeys(incoming + seen))[:80])
    return result


def collect(http, source, state):
    if source.type == "hot":
        return hot(http, source)
    if source.type == "archive":
        return archive(http, state)
    response = http.fetch(source.url, state=state)
    if response.unchanged:
        return Result(unchanged=True)
    result = Result(etag=response.etag, modified=response.modified)
    if source.type == "advisory":
        rows = parse_advisories(response.body, source)
    else:
        rows = parse_feed(response.body, source)
    result.consider(rows, SETTINGS["feed_max_days"])
    return result

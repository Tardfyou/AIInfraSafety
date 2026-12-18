"""Explicit, account-scoped interests and an acknowledged-through cursor for the inbox."""

from __future__ import annotations

import json
import secrets
import time

from . import library, search, subjects
from .config import KINDS, SOURCES, TRACKS


def rules(conn):
    rows = conn.execute("""SELECT f.id,f.filters,coalesce(g.title,f.label) label,f.created,f.cutoff
        FROM follows f LEFT JOIN guides g ON g.slug=json_extract(f.filters,'$.topic')
        WHERE f.account=reader_id() ORDER BY f.created DESC,f.rowid DESC""")
    return [{**dict(row), "filters": json.loads(row["filters"])} for row in rows]


def normalize(conn, raw):
    allowed = {"track", "kind", "topic", "tag", "source", "q", "channel"}
    if (
        not isinstance(raw, dict)
        or set(raw) - allowed
        or any(not isinstance(v, str) or len(v) > 160 for v in raw.values())
    ):
        raise ValueError("请检查关注条件")
    filters = {k: " ".join(v.split()) for k, v in raw.items() if v.strip()}
    if (
        not filters
        or filters.get("kind", "paper") not in KINDS
        or filters.get("track", "agent") not in TRACKS
    ):
        raise ValueError("请选择一个方向或输入关键词")
    if topic := filters.get("topic"):
        guide = conn.execute("SELECT title FROM guides WHERE slug=?", (topic,)).fetchone()
        if not guide or set(filters) != {"topic"}:
            raise ValueError("路线不存在")
        return filters, guide["title"]
    if q := filters.get("q"):
        if any(field == 7 for _, field, _ in search.terms(q)):
            raise ValueError("关注只检索公开题录，不包含个人笔记")
    channel = filters.get("channel")
    if channel and channel not in SOURCES:
        raise ValueError("没有这个信源")
    label = " · ".join(
        filter(
            None,
            [
                filters.get("q"),
                filters.get("tag"),
                filters.get("source"),
                SOURCES[channel].name if channel else "",
                TRACKS.get(filters.get("track")),
                KINDS.get(filters.get("kind")),
            ],
        )
    )
    return filters, label


def create(conn, raw):
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    filters, label = normalize(conn, raw)
    canonical = json.dumps(filters, sort_keys=True, ensure_ascii=False)
    existing = conn.execute(
        "SELECT id FROM follows WHERE account=reader_id() AND filters=?", (canonical,)
    ).fetchone()
    if existing:
        return {"id": existing[0], "created": False}
    if (
        conn.execute("SELECT count(*) FROM follows WHERE account=reader_id()").fetchone()[0]
        >= 80
    ):
        raise ValueError("最多保存 80 个关注条件")
    key = secrets.token_hex(10)
    conn.execute(
        """INSERT INTO follows VALUES(?,reader_id(),?,?,?,
                 (SELECT coalesce(max(seen),0) FROM items WHERE seen>0))""",
        (key, canonical, label, int(time.time())),
    )
    return {"id": key, "created": True}


def remove(conn, key):
    return bool(
        conn.execute(
            "DELETE FROM follows WHERE account=reader_id() AND id=?", (key,)
        ).rowcount
    )


def acknowledge(conn, keys, until):
    if (
        not isinstance(keys, list)
        or not all(isinstance(k, str) for k in keys)
        or not 1 <= len(keys) <= 80
        or type(until) is not int
        or until < 0
    ):
        raise ValueError("请检查关注项")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    stamp = min(
        until,
        conn.execute("SELECT coalesce(max(seen),0) FROM items WHERE seen>0").fetchone()[0],
    )
    conn.executemany(
        "UPDATE follows SET cutoff=max(cutoff,?) WHERE id=? AND account=reader_id()",
        [(stamp, k) for k in keys],
    )
    return {"until": stamp}


def matches(fil, row, paths, fields, channels, matchers):
    if topic := fil.get("topic"):
        regex = matchers.get(topic)
        return (
            regex
            and row["track"] in (paths.get(topic), "both")
            and regex.search(fields[1]) is not None
        )
    if fil.get("track") and row["track"] not in (fil["track"], "both"):
        return False
    if fil.get("kind") and row["kind"] != fil["kind"]:
        return False
    if fil.get("source") and row["source"] != fil["source"]:
        return False
    if fil.get("channel") and fil["channel"] not in channels:
        return False
    if fil.get("tag") and fil["tag"] not in json.loads(row["tags"]):
        return False
    return not fil.get("q") or search.rank(fields, search.terms(fil["q"])) > 0


def inbox(conn, args=None, *, count_only=False):
    args = args or {}
    selected = args.get("follow")
    only_new = args.get("new") == "1"
    start = max(0, min(10**8, int(args.get("offset", 0))))
    count = min(80, max(1, int(args.get("limit", 20))))
    follows = rules(conn)
    output = {
        "follows": follows,
        "items": [],
        "total": 0,
        "new": 0,
        "until": 0,
        "offset": start,
    }
    if not follows:
        return output
    paths = dict(conn.execute("SELECT slug,track FROM guides"))
    matchers = subjects.local_rules(conn)
    for rule in follows:
        rule.update(total=0, new=0)
    cutoff = min(f["cutoff"] for f in follows) if count_only else 0
    specs = {f["filters"]["channel"] for f in follows if f["filters"].get("channel")}
    channels = {}
    if specs:
        for item, source in conn.execute(
            """SELECT c.item_id,c.source_id FROM channels c JOIN items t
              ON t.id=c.item_id WHERE c.source_id IN (SELECT value FROM json_each(?)) AND t.seen>?""",
            (json.dumps(sorted(specs)), cutoff),
        ):
            channels.setdefault(item, set()).add(source)
    rows = conn.execute(
        f"""SELECT {library.FIELDS} FROM {library.VIEW}
        WHERE i.seen>? AND i.hidden_at=0 ORDER BY i.seen DESC,i.published DESC,i.id""",
        (cutoff,),
    )
    for row in rows:
        output["until"] = max(output["until"], row["seen"])
        fields = search.strings(row)
        hits = []
        fresh = False
        for rule in follows:
            if not matches(
                rule["filters"], row, paths, fields, channels.get(row["id"], ()), matchers
            ):
                continue
            rule["total"] += 1
            unseen = row["seen"] > rule["cutoff"]
            rule["new"] += int(unseen)
            if not selected or selected == rule["id"]:
                hits.append(rule["id"])
                fresh |= unseen
        if not hits:
            continue
        output["new"] += int(fresh)
        if (
            count_only
            or (only_new and not fresh)
            or (args.get("unread") == "1" and row["read_at"])
        ):
            continue
        if start <= output["total"] < start + count:
            output["items"].append({**library.export(row), "matches": hits, "fresh": fresh})
        output["total"] += 1
    return output

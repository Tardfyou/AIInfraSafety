"""Multi-path study plans reference stable topic slugs and the existing reading state."""

from __future__ import annotations

import json
import secrets
import time
from collections import defaultdict
from pathlib import Path

from . import library

EXAMPLES = json.loads(Path(__file__).with_name("programs.json").read_text())
BY_SLUG = {p["slug"]: p for p in EXAMPLES}
DEPTHS = {2, 6, 8}
# Keep the saved value for "完整" compatible with existing eight-paper plans.
FULL = 8
COLUMNS = "id,title,topics,depth,active,updated,version,template"


class PlanConflict(Exception):
    pass


def listing(conn, *, active_only=False):
    rows = conn.execute(
        f"""SELECT {COLUMNS} FROM plans WHERE account=reader_id()
                    AND (active=1 OR ?=0) ORDER BY active DESC,updated DESC,rowid DESC""",
        (int(active_only),),
    )
    return [{**dict(r), "topics": json.loads(r["topics"])} for r in rows]


def find(conn, key):
    row = conn.execute(
        f"SELECT {COLUMNS} FROM plans WHERE id=? AND account=reader_id()", (key,)
    ).fetchone()
    if not row:
        raise ValueError("找不到此计划")
    return {**dict(row), "topics": json.loads(row["topics"])}


def validate(conn, payload):
    name = payload.get("title")
    topics = payload.get("topics")
    depth = payload.get("depth")
    active = payload.get("active", True)
    template = payload.get("template", "")
    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60 or "\x00" in name:
        raise ValueError("计划名称为 1 至 60 字")
    if (
        not isinstance(topics, list)
        or not 1 <= len(topics) <= 80
        or any(not isinstance(s, str) for s in topics)
        or len(set(topics)) != len(topics)
        or not set(topics).issubset({r[0] for r in conn.execute("SELECT slug FROM guides")})
    ):
        raise ValueError("每条路线只能选择一次")
    if (
        type(depth) is not int
        or depth not in DEPTHS
        or type(active) is not bool
        or not isinstance(template, str)
        or (template and template not in BY_SLUG)
    ):
        raise ValueError("计划参数无效")
    return {
        "title": " ".join(name.split()),
        "topics": topics,
        "depth": depth,
        "active": active,
        "template": template,
    }


def save(conn, method, key, payload):
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    if key:
        old = find(conn, key)
        if type(payload.get("version")) is not int or payload["version"] != old["version"]:
            raise PlanConflict()
        if method == "DELETE":
            conn.execute("DELETE FROM plans WHERE account=reader_id() AND id=?", (key,))
            return {"deleted": True}
        values = {**old, "active": bool(old["active"]), **payload}
    else:
        values = payload
    if set(payload) - {"title", "topics", "depth", "active", "template", "version"}:
        raise ValueError("未知的计划参数")
    values = validate(conn, values)
    if not key and len(listing(conn)) >= 80:
        raise ValueError("保存的计划过多")
    if values["active"]:
        conn.execute(
            """UPDATE plans SET active=0,version=version+1
            WHERE account=reader_id() AND active=1 AND id!=?""",
            (key or "",),
        )
    params = (
        values["title"],
        json.dumps(values["topics"]),
        values["depth"],
        int(values["active"]),
        int(time.time()),
        values["template"],
    )
    if key:
        conn.execute(
            """UPDATE plans SET title=?,topics=?,depth=?,active=?,updated=?,template=?,version=version+1
               WHERE id=? AND account=reader_id()""",
            (*params, key),
        )
    else:
        key = secrets.token_hex(10)
        conn.execute(
            """INSERT INTO plans(title,topics,depth,active,updated,template,id,account)
             VALUES(?,?,?,?,?,?,?,reader_id())""",
            (*params, key),
        )
    return find(conn, key)


def materials(conn):
    lookup = defaultdict(list)
    for (
        r
    ) in conn.execute("""SELECT id,topic,name,position,read_at,year,venue,method,stage,track
        FROM personal WHERE topic IS NOT NULL AND hidden_at=0 ORDER BY topic,position"""):
        lookup[r["topic"]].append(dict(r))
    return lookup


def summarize(plan, lookup):
    rows = [
        r
        for slug in plan["topics"]
        for r in lookup.get(slug, [])
        if plan["depth"] == FULL or r["position"] <= plan["depth"]
    ]
    return {
        **plan,
        "n": len(rows),
        "done": sum(bool(r["read_at"]) for r in rows),
        "next": next((r for r in rows if not r["read_at"]), None),
    }


def active(conn):
    current = listing(conn, active_only=True)
    return summarize(current[0], materials(conn)) if current else None


def page(conn, args):
    depth = int(args.get("depth", 2))
    if depth not in DEPTHS:
        raise ValueError("阅读深度无效")
    lookup = materials(conn)
    guides = [
        dict(r)
        for r in conn.execute("""SELECT slug,track,cluster,title,question,exercise
                        FROM guides ORDER BY (track='infra') DESC,position""")
    ]
    for g in guides:
        g["n"] = len(lookup.get(g["slug"], []))
    personal = [summarize(plan, lookup) for plan in listing(conn)]
    available = {p["slug"] for p in guides}
    templates = [
        summarize({**p, "depth": depth}, lookup)
        for p in EXAMPLES
        if set(p["topics"]) <= available
    ]
    # Hidden material must not be counted or sent to a plan, even if the user knows its slug.
    selected = None
    if key := args.get("plan"):
        selected = next((p for p in personal if p["id"] == key), None)
    elif template := args.get("program"):
        selected = next((p for p in templates if p["slug"] == template), None)
    if selected:
        blocks = []
        for slug in selected["topics"]:
            path = next((g for g in guides if g["slug"] == slug), None)
            if path:
                items = [
                    i
                    for i in lookup.get(slug, [])
                    if selected["depth"] == FULL or i["position"] <= selected["depth"]
                ]
                blocks.append(
                    {
                        **path,
                        "papers": items,
                        "progress": sum(bool(p["read_at"]) for p in items),
                    }
                )
        selected = {**selected, "blocks": blocks}
    return {"examples": templates, "plans": personal, "detail": selected, "guides": guides}


def plan_items(conn, key):
    plan = find(conn, key)
    rows = conn.execute(
        f"""SELECT {library.FIELDS} FROM {library.VIEW}
        JOIN json_each(?) j ON i.topic=j.value WHERE (? OR i.position<=?) AND i.hidden_at=0
        ORDER BY j.key,i.position""",
        (json.dumps(plan["topics"]), plan["depth"] == FULL, plan["depth"]),
    )
    return plan, [library.export(r, curated=True) for r in rows]

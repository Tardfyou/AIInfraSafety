"""Private account library. All writes use the server-selected reader ID."""

from __future__ import annotations

import json
import secrets
import sqlite3
import time

FLAGS = {
    "read": "read_at",
    "hidden": "hidden_at",
    "saved": "saved_at",
    "queued": "queued_at",
    "archived": "archived_at",
    "opened": "opened_at",
}
PRIVATE = set(FLAGS.values()) | {"folders", "changed_at", "note"}
SHELVES = {
    "unread": "read_at=0 AND archived_at=0",
    "queued": "queued_at>0",
    "reading": "opened_at>0 AND read_at=0 AND archived_at=0",
    "done": "read_at>0 AND archived_at=0",
    "archive": "archived_at>0",
    "notes": "note!=''",
    "saved": "saved_at>0",
    "recent": "opened_at>0",
}


def edit(conn, item_id, payload):
    if (
        not isinstance(payload, dict)
        or not payload
        or set(payload) - set(FLAGS) - {"note", "folders"}
    ):
        raise ValueError("请求字段无效")
    row = conn.execute("SELECT kind FROM items WHERE id=?", (item_id,)).fetchone()
    if not row:
        return False
    now = int(time.time())
    changes = {"changed_at": now}
    for k, v in payload.items():
        if k == "note":
            if not isinstance(v, str) or len(v) > 6000:
                raise ValueError("笔记最多 6000 字")
            changes["note"] = v.strip()
        elif k == "folders":
            if (
                not isinstance(v, list)
                or len(v) > 100
                or not all(isinstance(f, str) for f in v)
            ):
                raise ValueError("收藏夹格式无效")
        elif type(v) is bool:
            changes[FLAGS[k]] = now if v else 0
        else:
            raise ValueError("状态须为布尔值")
    if payload.get("archived") and (payload.get("read") is False or payload.get("queued")):
        raise ValueError("阅读状态冲突")
    if payload.get("queued") and payload.get("read"):
        raise ValueError("阅读状态冲突")
    if payload.get("archived") or payload.get("read"):
        changes["queued_at"] = 0
    if payload.get("queued"):
        changes.update(read_at=0, archived_at=0)
    if payload.get("read") is False:
        changes.update(archived_at=0, opened_at=0)
    if payload.get("folders") and payload.get("saved") is False:
        raise ValueError("收藏夹与取消收藏冲突")
    if payload.get("folders"):
        changes["saved_at"] = now
    if "folders" in payload or payload.get("saved") is False:
        names = set(payload.get("folders", []))
        valid = {
            r[0] for r in conn.execute("SELECT id FROM folders WHERE account=reader_id()")
        }
        if not names.issubset(valid):
            raise ValueError("收藏夹不存在")
    conn.execute(
        "INSERT OR IGNORE INTO reading(account,item_id) VALUES(reader_id(),?)", (item_id,)
    )
    if payload.get("archived"):
        changes["read_at"] = (
            conn.execute(
                "SELECT read_at FROM reading WHERE account=reader_id() AND item_id=?",
                (item_id,),
            ).fetchone()[0]
            or now
        )
    # Changing a folder or editing a note should not move an old bookmark to the top.
    if changes.get("saved_at"):
        changes["saved_at"] = (
            conn.execute(
                "SELECT saved_at FROM reading WHERE account=reader_id() AND item_id=?",
                (item_id,),
            ).fetchone()[0]
            or now
        )
    assignments = ",".join(f"{k}=?" for k in changes)
    conn.execute(
        f"UPDATE reading SET {assignments} WHERE account=reader_id() AND item_id=?",
        [*changes.values(), item_id],
    )
    if "folders" in payload or payload.get("saved") is False:
        conn.execute(
            "DELETE FROM membership WHERE account=reader_id() AND item_id=?", (item_id,)
        )
        conn.executemany(
            "INSERT INTO membership VALUES(reader_id(),?,?)", [(f, item_id) for f in names]
        )
    return True


def info(conn):
    folders = conn.execute("""SELECT f.id,f.name,count(p.id) n FROM folders f
        LEFT JOIN membership m ON f.account=m.account AND f.id=m.folder
        LEFT JOIN personal p ON p.id=m.item_id AND p.hidden_at=0
        WHERE f.account=reader_id() GROUP BY f.id ORDER BY f.created,f.rowid""")
    count_sql = ",".join(
        f"count(*) FILTER(WHERE {sql}) AS '{name}'" for name, sql in SHELVES.items()
    )
    counts = dict(
        conn.execute(f"SELECT {count_sql} FROM personal WHERE hidden_at=0").fetchone()
    )
    return {"folders": [dict(f) for f in folders], "counts": counts}


def folder(conn, method, payload, folder_id=None):
    if method == "DELETE":
        if not conn.execute(
            "DELETE FROM folders WHERE account=reader_id() AND id=?", (folder_id,)
        ).rowcount:
            raise ValueError("收藏夹不存在")
        return info(conn)
    if not isinstance(payload, dict) or not isinstance(payload.get("name"), str):
        raise ValueError("需要名称")
    name = " ".join(payload["name"].split())
    if not 1 <= len(name) <= 40:
        raise ValueError("收藏夹名称需为 1–40 字")
    try:
        if method == "POST":
            folder_id = secrets.token_hex(10)
            conn.execute(
                "INSERT INTO folders VALUES(?,reader_id(),?,?)",
                (folder_id, name, int(time.time())),
            )
        elif not conn.execute(
            "UPDATE folders SET name=? WHERE account=reader_id() AND id=?", (name, folder_id)
        ).rowcount:
            raise ValueError("收藏夹不存在")
    except sqlite3.IntegrityError as exc:
        raise ValueError("名称重复") from exc
    return {**info(conn), "id": folder_id}


def bulk(conn, payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("ids"), list):
        raise ValueError("需要选择资料")
    ids = payload["ids"]
    if not 1 <= len(ids) <= 200 or not all(isinstance(i, str) for i in ids):
        raise ValueError("一次最多处理 200 条")
    op = payload.get("action")
    for key in dict.fromkeys(ids):
        if op == "folder":
            current = conn.execute(
                "SELECT folders FROM personal WHERE id=?", (key,)
            ).fetchone()
            if not current:
                raise ValueError("资料已移除")
            updates = {"folders": [*json.loads(current[0]), payload.get("folder")]}
        elif op == "restore":
            updates = {"archived": False}
        elif op in {"read", "queued", "saved", "archived"}:
            updates = {op: True}
        else:
            raise ValueError("不支持的操作")
        if not edit(conn, key, updates):
            raise ValueError("资料不存在")
    return info(conn)

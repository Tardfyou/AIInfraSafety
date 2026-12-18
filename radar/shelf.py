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
PRIVATE = set(FLAGS.values()) | {
    "hits",
    "folders",
    "changed_at",
    "note",
    "labels",
    "pinned_at",
    "revision",
    "comparing",
}
SHELVES = {
    "unread": "read_at=0 AND archived_at=0",
    "queued": "queued_at>0",
    "reading": "opened_at>0 AND read_at=0 AND archived_at=0",
    "done": "read_at>0 AND archived_at=0",
    "archive": "archived_at>0",
    "notes": "note!=''",
    "saved": "saved_at>0",
    "recent": "opened_at>0",
    "pinned": "pinned_at>0",
    "imported": "seen<0",
    "labeled": "labels!='[]'",
    "finished": "read_at>0",
}


class NoteConflict(Exception):
    """Another tab saved a different draft since the editor was opened."""


def clean_labels(values):
    if not isinstance(values, list) or len(values) > 12:
        raise ValueError("最多添加 12 个标签")
    result = {}
    for val in values:
        if not isinstance(val, str):
            raise ValueError("标签格式无效")
        val = " ".join(val.split())
        if not 1 <= len(val) <= 28 or any(c in val for c in ",，\0"):
            raise ValueError("每个标签为 1–28 字")
        result.setdefault(val.casefold(), val)
    return list(result.values())


def annotate(conn, row, payload, now):
    labels = row["labels"]
    pinned = row["pinned_at"]
    revision = row["revision"]
    if "labels" in payload:
        labels = json.dumps(clean_labels(payload["labels"]), ensure_ascii=False)
    if "pinned" in payload:
        if type(payload["pinned"]) is not bool:
            raise ValueError("置顶格式无效")
        pinned = now if payload["pinned"] else 0
    if "note" in payload and row["note"] != payload["note"].strip():
        if payload.get("revision", revision) != revision:
            raise NoteConflict()
        if row["note"]:
            conn.execute(
                """INSERT INTO revisions VALUES(reader_id(),?,?,?,?)""",
                (row["id"], revision, row["note"], now),
            )
            conn.execute(
                """DELETE FROM revisions WHERE account=reader_id() AND item_id=?
               AND revision<=?""",
                (row["id"], revision - 12),
            )
        revision += 1
    conn.execute(
        """INSERT INTO annotations(account,item_id,labels,pinned_at,revision)
               VALUES(reader_id(),?,?,?,?) ON CONFLICT(account,item_id) DO UPDATE
               SET labels=excluded.labels,pinned_at=excluded.pinned_at,revision=excluded.revision""",
        (row["id"], labels, pinned, revision),
    )


def edit(conn, item_id, payload):
    if (
        not isinstance(payload, dict)
        or not payload
        or set(payload) - set(FLAGS) - {"note", "revision", "folders", "labels", "pinned"}
        or (
            "revision" in payload
            and ("note" not in payload or type(payload["revision"]) is not int)
        )
    ):
        raise ValueError("请求字段无效")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    row = conn.execute(
        "SELECT id,note,labels,pinned_at,revision,read_at,saved_at FROM personal WHERE id=?",
        (item_id,),
    ).fetchone()
    if not row:
        return False
    now = int(time.time())
    changes = {"changed_at": now}
    for k, v in payload.items():
        if k in {"revision", "labels", "pinned"}:
            continue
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
    if {"labels", "note", "pinned"}.intersection(payload):
        annotate(conn, row, payload, now)
    if payload.get("archived") or payload.get("read"):
        changes["read_at"] = row["read_at"] or now
    if payload.get("hidden"):
        conn.execute(
            "DELETE FROM comparison WHERE account=reader_id() AND item_id=?", (item_id,)
        )
    # Changing a folder or editing a note should not move an old bookmark to the top.
    if changes.get("saved_at"):
        changes["saved_at"] = row["saved_at"] or now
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
    labels = conn.execute("""SELECT j.value name,count(*) n FROM personal i, json_each(i.labels) j
        WHERE i.hidden_at=0 GROUP BY j.value COLLATE NOCASE ORDER BY n DESC,name""")
    return {
        "folders": [dict(f) for f in folders],
        "counts": counts,
        "labels": [dict(lab) for lab in labels],
    }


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
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    for key in dict.fromkeys(ids):
        if op in ("folder", "remove-folder"):
            current = conn.execute(
                "SELECT folders FROM personal WHERE id=?", (key,)
            ).fetchone()
            if not current:
                raise ValueError("资料已移除")
            fid = payload.get("folder")
            folders = [f for f in json.loads(current[0]) if f != fid]
            if op == "folder":
                folders.append(fid)
            updates = {"folders": folders}
        elif op == "label":
            current = conn.execute(
                "SELECT labels FROM personal WHERE id=?", (key,)
            ).fetchone()
            if not current:
                raise ValueError("资料不存在")
            updates = {"labels": [*json.loads(current[0]), payload.get("label")]}
        elif op == "unread":
            updates = {"read": False}
        elif op == "unqueue":
            updates = {"queued": False}
        elif op == "restore":
            updates = {"archived": False}
        elif op in {"read", "queued", "saved", "archived", "pinned"}:
            updates = {op: True}
        else:
            raise ValueError("不支持的操作")
        if not edit(conn, key, updates):
            raise ValueError("资料不存在")
    return info(conn)

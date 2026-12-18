"""Undo the last bulk operation without touching note text or reverting other devices' edits."""

from __future__ import annotations

import json
import secrets
import threading
import time

from . import shelf

TTL = 120


def state(conn, key):
    row = conn.execute(
        """SELECT r.saved_at,r.read_at,r.hidden_at,r.opened_at,r.queued_at,r.archived_at,r.changed_at,
                   a.labels,a.pinned_at,a.revision
              FROM reading r LEFT JOIN annotations a ON a.account=r.account AND r.item_id=a.item_id
             WHERE r.account=reader_id() AND r.item_id=?""",
        (key,),
    ).fetchone()
    if not row:
        return None
    folders = [
        r[0]
        for r in conn.execute(
            "SELECT folder FROM membership WHERE account=reader_id() AND item_id=? ORDER BY folder",
            (key,),
        )
    ]
    return {**dict(row), "folders": folders}


def restore(conn, key, old):
    if old is None:
        conn.execute("DELETE FROM reading WHERE account=reader_id() AND item_id=?", (key,))
        return True
    folders = old["folders"]
    if folders and conn.execute(
        """SELECT count(*) FROM folders WHERE account=reader_id()
               AND id IN (SELECT value FROM json_each(?))""",
        (json.dumps(folders),),
    ).fetchone()[0] != len(folders):
        return False
    conn.execute(
        """UPDATE reading SET saved_at=:saved_at,read_at=:read_at,opened_at=:opened_at,
               queued_at=:queued_at,archived_at=:archived_at,changed_at=:changed_at
               WHERE account=reader_id() AND item_id=:key""",
        {**old, "key": key},
    )
    if old["labels"] is None:
        conn.execute(
            """DELETE FROM annotations WHERE item_id=? AND account=reader_id() AND revision=0""",
            (key,),
        )
    else:
        conn.execute(
            """UPDATE annotations SET labels=?,pinned_at=?
                      WHERE account=reader_id() AND item_id=?""",
            (old["labels"], old["pinned_at"], key),
        )
    conn.execute("DELETE FROM membership WHERE account=reader_id() AND item_id=?", (key,))
    conn.executemany(
        "INSERT INTO membership VALUES(reader_id(),?,?)", [(f, key) for f in folders]
    )
    return True


class UndoBuffer:
    def __init__(self):
        self.pending = {}
        self.lock = threading.Lock()

    def apply(self, conn, payload):
        if not isinstance(payload, dict):
            raise ValueError("整理操作无效")
        if not conn.in_transaction:
            conn.execute("BEGIN IMMEDIATE")
        owner = conn.execute("SELECT reader_id()").fetchone()[0]
        if payload.get("action") == "undo":
            return self.undo(conn, owner, payload.get("undo"))
        selected = payload.get("ids")
        if (
            not isinstance(selected, list)
            or not 1 <= len(selected) <= 200
            or not all(isinstance(v, str) for v in selected)
        ):
            raise ValueError("一次最多整理 200 条")
        before = {key: state(conn, key) for key in dict.fromkeys(selected)}
        new_folder = None
        if payload.get("action") == "new-folder":
            name = payload.get("label")
            created = shelf.folder(conn, "POST", {"name": name})
            new_folder = (created["id"], " ".join(name.split()))
            payload = {**payload, "action": "folder", "folder": created["id"]}
        updated = shelf.bulk(conn, payload)
        after = {key: state(conn, key) for key in before}
        handle = secrets.token_hex(12)
        with self.lock:
            self.pending[owner] = (handle, time.monotonic() + TTL, before, after, new_folder)
        return {**updated, "undo": handle}

    def undo(self, conn, owner, handle):
        with self.lock:
            current = self.pending.get(owner)
            if not current or current[0] != handle or time.monotonic() >= current[1]:
                return {"expired": True, "restored": 0}
            _, _, before, after, new_folder = self.pending.pop(owner)
        done = 0
        for key, prior in before.items():
            if state(conn, key) == after[key] and restore(conn, key, prior):
                done += 1
        if new_folder:
            conn.execute(
                """DELETE FROM folders WHERE account=reader_id() AND id=? AND name=? COLLATE BINARY
                           AND NOT EXISTS(SELECT 1 FROM membership WHERE account=reader_id() AND folder=folders.id)""",
                new_folder,
            )
        return {"restored": done, "skipped": len(before) - done}

"""Local library, provenance, sync checkpoints and reader state."""

from __future__ import annotations

import json
import sqlite3
import time
from contextlib import contextmanager
from datetime import date, timedelta

from .config import DATA, SETTINGS, localday

SCHEMA = """
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, original TEXT NOT NULL,
    summary TEXT NOT NULL, authors TEXT NOT NULL, url TEXT NOT NULL, credit TEXT NOT NULL,
    source TEXT NOT NULL, track TEXT NOT NULL, kind TEXT NOT NULL,
    published INTEGER NOT NULL, precision TEXT NOT NULL, day TEXT NOT NULL,
    story TEXT NOT NULL, severity TEXT NOT NULL, priority INTEGER NOT NULL,
    tags TEXT NOT NULL, quality INTEGER NOT NULL, seen INTEGER NOT NULL, updated INTEGER NOT NULL,
    saved_at INTEGER DEFAULT 0, read_at INTEGER DEFAULT 0, hidden_at INTEGER DEFAULT 0,
    note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS by_published ON items(published DESC);
CREATE INDEX IF NOT EXISTS by_day ON items(day DESC,track);
CREATE INDEX IF NOT EXISTS by_seen ON items(seen DESC);
CREATE INDEX IF NOT EXISTS saved ON items(saved_at DESC) WHERE saved_at>0;
CREATE TABLE IF NOT EXISTS translations (
    item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
    source_title TEXT NOT NULL, zh_title TEXT NOT NULL, zh_summary TEXT NOT NULL,
    model TEXT NOT NULL, retry INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS channels (
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE, source_id TEXT NOT NULL,
    PRIMARY KEY(item_id,source_id)
);
CREATE INDEX IF NOT EXISTS by_channel ON channels(source_id);
CREATE TABLE IF NOT EXISTS sync (
    id TEXT PRIMARY KEY, checked INTEGER NOT NULL DEFAULT 0,
    success INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL DEFAULT 0,
    failures INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '',
    received INTEGER NOT NULL DEFAULT 0, matched INTEGER NOT NULL DEFAULT 0,
    added INTEGER NOT NULL DEFAULT 0, etag TEXT NOT NULL DEFAULT '', modified TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, started INTEGER, finished INTEGER, added INTEGER,
    failed INTEGER, processed INTEGER, trigger TEXT
);
PRAGMA user_version=1;
"""


@contextmanager
def session():
    conn = sqlite3.connect(DATA / "reader.sqlite3", timeout=12)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys=ON")
        with conn:
            yield conn
    finally:
        conn.close()


def init():
    DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
    with session() as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.executescript(SCHEMA)
        if not get(db, "canonical_publishers"):
            db.execute(
                "UPDATE items SET source='arXiv' WHERE kind='paper' AND source LIKE 'arXiv %'"
            )
            put(db, "canonical_publishers", "1")


def get(db, key, default=""):
    row = db.execute("SELECT value FROM meta WHERE key=?", (key,)).fetchone()
    return row[0] if row else default


def put(db, key, value):
    db.execute("INSERT OR REPLACE INTO meta(key,value) VALUES (?,?)", (key, str(value)))


def state(db, source_id):
    row = db.execute("SELECT * FROM sync WHERE id=?", (source_id,)).fetchone()
    return dict(row) if row else {}


def backup(force=False):
    path = DATA / "backups"
    path.mkdir(exist_ok=True, mode=0o700)
    day = localday()
    target = path / f"reader-{day}.sqlite3"
    if target.exists() and not force:
        return target
    tmp = target.with_suffix(f".{time.time_ns()}.tmp")
    try:
        with session() as db:
            if not db.execute("SELECT 1 FROM items LIMIT 1").fetchone() and not force:
                return None
            write = sqlite3.connect(tmp)
            try:
                db.backup(write)
                if write.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise RuntimeError("备份校验失败")
                write.execute("PRAGMA journal_mode=DELETE")
            finally:
                write.close()
        tmp.chmod(0o600)
        tmp.replace(target)
    finally:
        tmp.unlink(missing_ok=True)
    threshold = str(
        date.fromisoformat(day) - timedelta(days=SETTINGS["backup_keep_days"] - 1)
    )
    for file in path.glob("reader-????-??-??.sqlite3"):
        if file.name[7:17] < threshold:
            file.unlink()
    return target


FIELDS = (
    "id",
    "title",
    "original",
    "summary",
    "authors",
    "url",
    "credit",
    "source",
    "track",
    "kind",
    "published",
    "precision",
    "day",
    "story",
    "severity",
    "priority",
    "tags",
    "quality",
)
PRECEDENCE = {"digest": 0, "announcement": 1, "day": 2, "time": 3}


def merge(new, old):
    # Prefer a maintainer bulletin / Chinese bibliography, keep the abstract and best date.
    if new["quality"] < old["quality"]:
        new, old = old, new
    for key in ("summary", "authors", "original", "credit", "story"):
        if not new[key]:
            new[key] = old[key]
    if (
        new["kind"] == "advisory"
        and old["credit"]
        and old["kind"] == "advisory"
        and not any("\u4e00" <= c <= "\u9fff" for c in new["title"])
    ):
        if any("\u4e00" <= c <= "\u9fff" for c in old["title"]):
            new["original"], new["title"] = new["title"], old["title"]
    if new["original"] == new["title"]:
        new["original"] = ""
    if new["kind"] != "advisory" and old["kind"] == "paper":
        new["kind"] = "paper"
    if new["track"] != old["track"] and new["kind"] != "advisory":
        new["track"] = "both"
    if PRECEDENCE[old["precision"]] > PRECEDENCE[new["precision"]] or (
        new["precision"] == old["precision"] and old["published"] < new["published"]
    ):
        for key in ("published", "day", "precision"):
            new[key] = old[key]
    new["priority"] = max(new["priority"], old["priority"])
    tags = list(dict.fromkeys(json.loads(new["tags"]) + json.loads(old["tags"])))
    new["tags"] = json.dumps(tags[:6], ensure_ascii=False)
    return new


def store(db, item, source_id, now):
    fields = {name: getattr(item, name) for name in FIELDS}
    fields["tags"] = json.dumps(fields["tags"], ensure_ascii=False)
    old = db.execute("SELECT * FROM items WHERE id=?", (item.id,)).fetchone()
    if old:
        fields = merge(fields, {k: old[k] for k in FIELDS})
        if any(fields[k] != old[k] for k in FIELDS):
            assignments = ",".join(f"{k}=:{k}" for k in FIELDS)
            db.execute(
                f"UPDATE items SET {assignments},updated=:now WHERE id=:id",
                {**fields, "now": now},
            )
    else:
        db.execute(
            f"INSERT INTO items ({','.join(FIELDS)},seen,updated) VALUES ({','.join(':' + k for k in FIELDS)},:now,:now)",
            {**fields, "now": now},
        )
    db.execute("INSERT OR IGNORE INTO channels VALUES(?,?)", (item.id, source_id))
    return 0 if old else 1

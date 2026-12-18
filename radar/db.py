"""Local library, provenance, sync checkpoints and reader state."""

from __future__ import annotations

import json
import os
import sqlite3
import time
from contextlib import contextmanager
from datetime import date, timedelta

from .config import DATA, SETTINGS, localday
from .search import match

SCHEMA = """
BEGIN IMMEDIATE;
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
CREATE TABLE IF NOT EXISTS reading (
    account TEXT NOT NULL, item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    saved_at INTEGER NOT NULL DEFAULT 0, read_at INTEGER NOT NULL DEFAULT 0,
    hidden_at INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '',
    opened_at INTEGER NOT NULL DEFAULT 0, queued_at INTEGER NOT NULL DEFAULT 0,
    archived_at INTEGER NOT NULL DEFAULT 0, changed_at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(account,item_id)
);
CREATE TABLE IF NOT EXISTS folders (
    id TEXT PRIMARY KEY, account TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE,
    created INTEGER NOT NULL, UNIQUE(account,name), UNIQUE(account,id)
);
CREATE TABLE IF NOT EXISTS membership (
    account TEXT NOT NULL, folder TEXT NOT NULL, item_id TEXT NOT NULL,
    FOREIGN KEY (account,folder) REFERENCES folders(account,id) ON DELETE CASCADE,
    FOREIGN KEY (account,item_id) REFERENCES reading(account,item_id) ON DELETE CASCADE,
    PRIMARY KEY(account,folder,item_id)
);
CREATE INDEX IF NOT EXISTS item_folders ON membership(account,item_id);
CREATE TABLE IF NOT EXISTS guides (
    slug TEXT PRIMARY KEY, track TEXT NOT NULL, title TEXT NOT NULL, cluster TEXT NOT NULL,
    question TEXT NOT NULL, sequence TEXT NOT NULL, current TEXT NOT NULL, exercise TEXT NOT NULL,
    position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS picks (
    item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
    topic TEXT NOT NULL REFERENCES guides(slug) ON DELETE CASCADE,
    position INTEGER NOT NULL, stage INTEGER NOT NULL, name TEXT NOT NULL, method TEXT NOT NULL,
    guide TEXT NOT NULL, question TEXT NOT NULL, venue TEXT NOT NULL, year INTEGER NOT NULL,
    publication TEXT NOT NULL, citation TEXT NOT NULL, author_list TEXT NOT NULL,
    UNIQUE(topic,position)
);
CREATE TABLE IF NOT EXISTS catalog_history (
    version INTEGER PRIMARY KEY AUTOINCREMENT, moment INTEGER NOT NULL, action TEXT NOT NULL,
    label TEXT NOT NULL, topic TEXT NOT NULL, previous TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS catalog_text (
    item_id TEXT PRIMARY KEY REFERENCES picks(item_id) ON DELETE CASCADE,
    title TEXT NOT NULL, original TEXT NOT NULL, authors TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS annotations (
    account TEXT NOT NULL, item_id TEXT NOT NULL, labels TEXT NOT NULL DEFAULT '[]',
    pinned_at INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (account,item_id) REFERENCES reading(account,item_id) ON DELETE CASCADE,
    PRIMARY KEY(account,item_id)
);
CREATE TABLE IF NOT EXISTS revisions (
    account TEXT NOT NULL, item_id TEXT NOT NULL, revision INTEGER NOT NULL,
    note TEXT NOT NULL, replaced INTEGER NOT NULL,
    FOREIGN KEY (account,item_id) REFERENCES reading(account,item_id) ON DELETE CASCADE,
    PRIMARY KEY(account,item_id,revision)
);
CREATE TABLE IF NOT EXISTS preferences (
    account TEXT PRIMARY KEY, goal INTEGER NOT NULL DEFAULT 3
);
CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY, account TEXT NOT NULL, title TEXT NOT NULL, topics TEXT NOT NULL,
    depth INTEGER NOT NULL, active INTEGER NOT NULL, updated INTEGER NOT NULL,
    version INTEGER NOT NULL DEFAULT 1, template TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS active_plan ON plans(account) WHERE active=1;
CREATE INDEX IF NOT EXISTS reader_plans ON plans(account,updated);
CREATE TABLE IF NOT EXISTS follows (
    id TEXT PRIMARY KEY, account TEXT NOT NULL, filters TEXT NOT NULL,
    label TEXT NOT NULL, created INTEGER NOT NULL, cutoff INTEGER NOT NULL,
    UNIQUE (account,filters)
);
CREATE TABLE IF NOT EXISTS comparison (
    account TEXT NOT NULL, item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    added INTEGER NOT NULL, PRIMARY KEY(account,item_id)
);
CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY, account TEXT NOT NULL, item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    front TEXT NOT NULL, back TEXT NOT NULL, created INTEGER NOT NULL,
    due INTEGER NOT NULL, days INTEGER NOT NULL DEFAULT 0, paused INTEGER NOT NULL DEFAULT 0,
    version INTEGER NOT NULL DEFAULT 1, UNIQUE(account,id)
);
CREATE INDEX IF NOT EXISTS due_cards ON cards(account,paused,due);
CREATE INDEX IF NOT EXISTS paper_cards ON cards(account,item_id);
CREATE TABLE IF NOT EXISTS reviews (
    account TEXT NOT NULL, card_id TEXT NOT NULL, moment INTEGER NOT NULL,
    rating TEXT NOT NULL, prior_due INTEGER NOT NULL, prior_days INTEGER NOT NULL,
    version INTEGER NOT NULL, PRIMARY KEY(account,card_id,version),
    FOREIGN KEY (account,card_id) REFERENCES cards(account,id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS imported (
    account TEXT NOT NULL, item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
    canonical TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(account,canonical)
);
DROP VIEW IF EXISTS personal;
CREATE VIEW personal AS
    SELECT i.id,i.title,i.original,i.summary,i.authors,i.url,i.credit,i.source,i.track,i.kind,
           i.published,i.precision,i.day,i.story,i.severity,i.priority,i.tags,i.quality,i.seen,i.updated,
           coalesce(r.saved_at,0) saved_at,coalesce(r.read_at,0) read_at,
           coalesce(r.hidden_at,0) hidden_at,coalesce(r.note,'') note,coalesce(r.opened_at,0) opened_at,
           coalesce(r.queued_at,0) queued_at,coalesce(r.archived_at,0) archived_at,
           coalesce(r.changed_at,0) changed_at, coalesce(a.labels,'[]') labels,
           coalesce(a.pinned_at,0) pinned_at, coalesce(a.revision,0) revision,
           EXISTS(SELECT 1 FROM comparison WHERE item_id=i.id AND account=reader_id()) comparing,
           coalesce((SELECT json_group_array(folder) FROM membership WHERE account=reader_id()
                    AND item_id=i.id),'[]') AS folders,
           p.topic,p.stage,p.position,p.method,p.name,p.guide,p.question,p.venue,p.year,
           p.publication,g.title AS route_title,g.cluster,
           CASE WHEN p.citation NOT IN(i.original,i.title) THEN p.citation ELSE '' END publication_title,
           coalesce(p.author_list,'[]') publication_authors,
           g.track AS route_track, x.title AS curated_title, x.original AS curated_original,
           x.authors AS curated_authors
       FROM items i LEFT JOIN reading r ON r.item_id=i.id AND r.account=reader_id()
       LEFT JOIN annotations a ON a.account=r.account AND a.item_id=r.item_id
       LEFT JOIN picks p ON p.item_id=i.id LEFT JOIN guides g ON g.slug=p.topic
       LEFT JOIN catalog_text x ON x.item_id=i.id
       WHERE i.seen>=0 OR EXISTS(SELECT 1 FROM imported WHERE item_id=i.id AND account=reader_id());
PRAGMA user_version=4;
"""


def bind_reader(conn, account=None):
    name = str(account or os.environ.get("RADAR_GITHUB_OWNER_ID") or "local")
    conn.create_function("reader_id", 0, lambda: name, deterministic=True)
    conn.create_function("reader_match", -1, match, deterministic=True)
    return name


@contextmanager
def session(account=None):
    conn = sqlite3.connect(DATA / "reader.sqlite3", timeout=12)
    conn.row_factory = sqlite3.Row
    bind_reader(conn, account)
    try:
        conn.execute("PRAGMA foreign_keys=ON")
        with conn:
            yield conn
    finally:
        conn.close()


def init(*, include_guides=False):
    DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
    with session() as db:
        db.execute("PRAGMA journal_mode=WAL")
        if db.execute("PRAGMA user_version").fetchone()[0] > 4:
            raise RuntimeError("资料库版本较新，请更新程序。")
        db.executescript(SCHEMA)
        owner = bind_reader(db)
        if not get(db, "activity_migrated"):
            db.execute("""INSERT OR IGNORE INTO reading(account,item_id,read_at,saved_at,hidden_at,note)
                       SELECT reader_id(),id,read_at,saved_at,hidden_at,note FROM items
                       WHERE read_at>0 OR saved_at>0 OR hidden_at>0 OR note!=''""")
            db.execute("""UPDATE items SET read_at=0,saved_at=0,hidden_at=0,note=''
                       WHERE read_at>0 OR saved_at>0 OR hidden_at>0 OR note!=''""")
            put(db, "activity_migrated", "1")
        if owner != "local" and not get(db, "bound_account"):
            db.execute("PRAGMA defer_foreign_keys=ON")
            for table in (
                "reading",
                "folders",
                "membership",
                "annotations",
                "revisions",
                "preferences",
                "plans",
                "follows",
                "comparison",
                "cards",
                "reviews",
                "imported",
            ):
                db.execute(f"UPDATE {table} SET account=? WHERE account='local'", (owner,))
            put(db, "bound_account", owner)
        if not get(db, "canonical_publishers"):
            db.execute(
                "UPDATE items SET source='arXiv' WHERE kind='paper' AND source LIKE 'arXiv %'"
            )
            put(db, "canonical_publishers", "1")
        if include_guides:
            from .catalog import install

            install(db)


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
PRECEDENCE = {"year": -1, "digest": 0, "announcement": 1, "day": 2, "time": 3}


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
    if old and old["seen"] == 0:
        db.execute("UPDATE items SET seen=? WHERE id=?", (now, item.id))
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

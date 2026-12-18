"""Preview and merge a reading export without replacing existing personal data.

The website's regular small JSON limit also applies here. Upload parts live only in
this process. An interrupted upload or a server restart cannot commit half a library.
"""

from __future__ import annotations

import base64
import binascii
import json
import re
import secrets
import threading
import time
from collections import Counter

from . import following, plans, references, review, shelf, study
from .config import KINDS, TRACKS
from .items import clean, identity, valid_url

MAX_FILE = 12 * 1024 * 1024
TIME_LIMIT = 600
IDENTIFIER = re.compile(r"[a-f0-9]{20,24}")
TIMES = (
    "saved_at",
    "read_at",
    "hidden_at",
    "opened_at",
    "queued_at",
    "archived_at",
    "changed_at",
    "pinned_at",
)


def records(obj, key, limit=10000):
    arr = obj.get(key, [])
    if (
        not isinstance(arr, list)
        or len(arr) > limit
        or not all(isinstance(s, dict) for s in arr)
    ):
        raise ValueError("记录列表无效")
    return arr


def token(raw):
    if not isinstance(raw, str) or not IDENTIFIER.fullmatch(raw):
        raise ValueError("记录标识无效")
    return raw


def number(n, maximum=4102444800):
    if type(n) is not int or not 0 <= n <= maximum:
        raise ValueError("数值无效")
    return n


def reference(conn, raw, counter):
    url = valid_url(raw.get("url"))
    if not url:
        raise ValueError("缺少原文链接")
    source_id = identity(url)
    canonical = identity(references.normalize_url(url) or url)
    row = conn.execute(
        """SELECT id FROM personal WHERE id IN (?,?) AND seen>=0
                        ORDER BY (topic IS NOT NULL) DESC LIMIT 1""",
        (source_id, canonical),
    ).fetchone()
    if not row:
        row = conn.execute(
            "SELECT item_id FROM imported WHERE account=reader_id() AND canonical=?",
            (canonical,),
        ).fetchone()
    if row:
        return row[0]
    kind, track = raw.get("kind"), raw.get("track")
    if (
        not isinstance(kind, str)
        or kind not in KINDS
        or not isinstance(track, str)
        or (track not in TRACKS and track != "both")
    ):
        raise ValueError("未知的文献类型")
    record = references.normalize(
        {
            "title": raw.get("title"),
            "url": url,
            "year": raw.get("day") if raw.get("precision") == "year" else "",
            "summary": raw.get("summary"),
            "authors": raw.get("authors"),
            "venue": raw.get("source"),
            "track": track if track != "both" else "infra",
        }
    )
    key = references.store(conn, record, canonical)
    # Old sources may no longer be available on a different installation. Restore a
    # private copy, never allow a backup to inject a new item into the public feed.
    credit = valid_url(raw.get("credit"))
    if not credit.startswith("https://aisafetyhot.com/"):
        credit = ""
    conn.execute(
        "UPDATE items SET kind=?,track=?,original=?,credit=? WHERE id=? AND seen<0",
        (kind, track, clean(raw.get("original"), 700), credit, key),
    )
    counter["copies"] += 1
    return key


def read_folders(conn, obj, counts):
    known = {
        r["name"].casefold(): r["id"]
        for r in conn.execute("SELECT id,name FROM folders WHERE account=reader_id()")
    }
    mapping = {}
    for row in records(obj, "folders", 1000):
        source = token(row.get("id"))
        name = row.get("name")
        if not review.valid_text(name, 40) or source in mapping:
            raise ValueError("收藏夹无效")
        name = " ".join(name.split())
        existing = known.get(name.casefold())
        if not existing:
            existing = secrets.token_hex(10)
            conn.execute(
                "INSERT INTO folders VALUES(?,reader_id(),?,?)",
                (existing, name, int(time.time())),
            )
            known[name.casefold()] = existing
            counts["folders"] += 1
        mapping[source] = existing
    return mapping


def read_entries(conn, obj, counts):
    folders = read_folders(conn, obj, counts)
    mapping = {}
    for raw in records(obj, "records"):
        prior = token(raw.get("id"))
        if prior in mapping:
            raise ValueError("资料重复")
        key = reference(conn, raw, counts)
        mapping[prior] = key
        existing = conn.execute(
            "SELECT 1 FROM reading WHERE account=reader_id() AND item_id=?", (key,)
        ).fetchone()
        if existing:
            counts["kept"] += 1
            continue
        stamps = {key: number(raw.get(key, 0)) for key in TIMES}
        if (stamps["queued_at"] and stamps["read_at"]) or (
            stamps["archived_at"] and not stamps["read_at"]
        ):
            raise ValueError("阅读状态冲突")
        note = raw.get("note", "")
        if not isinstance(note, str) or len(note) > 6000 or "\x00" in note:
            raise ValueError("笔记长度无效")
        labels = shelf.clean_labels(raw.get("labels", []))
        assigned = raw.get("folders", [])
        if (
            not isinstance(assigned, list)
            or len(assigned) > 100
            or not all(token(s) in folders for s in assigned)
        ):
            raise ValueError("未知的收藏夹")
        conn.execute(
            """INSERT INTO reading(account,item_id,saved_at,read_at,hidden_at,note,opened_at,
                        queued_at,archived_at,changed_at) VALUES(reader_id(),:id,:saved_at,:read_at,
                        :hidden_at,:note,:opened_at,:queued_at,:archived_at,:changed_at)""",
            {**stamps, "id": key, "note": note},
        )
        conn.execute(
            "INSERT INTO annotations VALUES(reader_id(),?,?,?,?)",
            (
                key,
                json.dumps(labels, ensure_ascii=False),
                stamps["pinned_at"],
                int(bool(note)),
            ),
        )
        conn.executemany(
            "INSERT INTO membership VALUES(reader_id(),?,?)",
            [(folders[s], key) for s in dict.fromkeys(assigned)],
        )
        counts["records"] += 1
        counts["notes"] += int(bool(note))
    return mapping


def import_cards(conn, obj, mapping, counts):
    cards = {}
    for row in records(obj, "cards", 20000):
        original = token(row.get("id"))
        key = mapping.get(token(row.get("item_id")))
        front = row.get("front")
        back = row.get("back")
        if (
            not key
            or not review.valid_text(front, 420)
            or not review.valid_text(back, 3000)
            or original in cards
        ):
            raise ValueError("复习卡无效")
        if conn.execute(
            "SELECT 1 FROM cards WHERE account=reader_id() AND item_id=? AND front=?",
            (key, front),
        ).fetchone():
            counts["kept_cards"] += 1
            continue
        created, due = number(row.get("created")), number(row.get("due"))
        version = number(row.get("version", 1), 10**7)
        new = secrets.token_hex(10)
        cards[original] = (new, version)
        conn.execute(
            "INSERT INTO cards VALUES(?,reader_id(),?,?,?,?,?,?,?,?)",
            (
                new,
                key,
                front,
                back,
                created,
                due,
                number(row.get("days", 0), 365),
                number(row.get("paused", 0), 1),
                version,
            ),
        )
        counts["cards"] += 1
    for row in records(obj, "reviews", 80000):
        original = token(row.get("card_id"))
        if original not in cards:
            continue
        key, version = cards[original]
        rating = row.get("rating")
        if not isinstance(rating, str) or rating not in review.intervals(0):
            raise ValueError("复习评分无效")
        conn.execute(
            "INSERT INTO reviews VALUES(reader_id(),?,?,?,?,?,?)",
            (
                key,
                number(row.get("moment")),
                rating,
                number(row.get("prior_due")),
                number(row.get("prior_days"), 365),
                number(row.get("version"), version),
            ),
        )
        counts["reviews"] += 1


def import_preferences(conn, obj, mapping, counts):
    if "goal" in obj:
        counts["goal"] = conn.execute(
            "INSERT OR IGNORE INTO preferences VALUES(reader_id(),?)",
            (number(obj["goal"], 100),),
        ).rowcount
    for row in records(obj, "follows", 80):
        try:
            added = following.create(conn, row.get("filters"))["created"]
        except ValueError:
            counts["unavailable"] += 1
            continue
        counts["follows"] += int(added)
    prior = plans.listing(conn)
    names = {p["title"].casefold() for p in prior}
    active = any(p["active"] for p in prior)
    for row in records(obj, "plans", 80):
        try:
            template = row.get("template")
            if not isinstance(template, str) or template not in plans.BY_SLUG:
                template = ""
            proposal = plans.validate(
                conn,
                {
                    "title": row.get("title"),
                    "topics": row.get("topics"),
                    "depth": row.get("depth"),
                    "active": not active and row.get("active") == 1,
                    "template": template,
                },
            )
            if proposal["title"].casefold() in names:
                continue
            plans.save(conn, "POST", None, proposal)
            active |= proposal["active"]
            names.add(proposal["title"].casefold())
            counts["plans"] += 1
        except ValueError:
            counts["unavailable"] += 1
    compare = obj.get("comparison", [])
    if not isinstance(compare, list) or len(compare) > 4:
        raise ValueError("对比列表无效")
    if not study.comparison(conn):
        for previous in compare:
            key = mapping.get(token(previous))
            if (
                key
                and conn.execute(
                    "SELECT 1 FROM personal WHERE id=? AND kind='paper' AND hidden_at=0",
                    (key,),
                ).fetchone()
            ):
                study.compare(conn, key, True)
                counts["comparison"] += 1


def merge(conn, raw, *, preview):
    try:
        obj = json.loads(raw)
    except (ValueError, RecursionError, UnicodeError) as err:
        raise ValueError("请使用阅读站导出的 JSON 文件") from err
    if (
        not isinstance(obj, dict)
        or "records" not in obj
        or "folders" not in obj
        or obj.get("format") not in (None, "AIInfraSafety-2", "AIInfraSafety-3")
    ):
        raise ValueError("阅读备份格式无效")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    conn.execute("SAVEPOINT reading_transfer")
    try:
        counts = Counter()
        mapping = read_entries(conn, obj, counts)
        import_cards(conn, obj, mapping, counts)
        import_preferences(conn, obj, mapping, counts)
        if preview:
            conn.execute("ROLLBACK TO reading_transfer")
        return dict(counts)
    except Exception:
        conn.execute("ROLLBACK TO reading_transfer")
        raise
    finally:
        conn.execute("RELEASE reading_transfer")


class Transfers:
    """One bounded, sequential upload per signed-in reader in the local server."""

    def __init__(self):
        self.jobs = {}
        self.lock = threading.Lock()

    def call(self, conn, body):
        owner = conn.execute("SELECT reader_id()").fetchone()[0]
        action = body.get("action")
        with self.lock:
            now = time.monotonic()
            self.jobs = {k: v for k, v in self.jobs.items() if now - v["last"] < TIME_LIMIT}
            if action == "begin":
                size = number(body.get("size"), MAX_FILE)
                if not size:
                    raise ValueError("文件为空")
                key = secrets.token_hex(16)
                self.jobs[owner] = {
                    "id": key,
                    "size": size,
                    "last": now,
                    "file": bytearray(),
                    "preview": False,
                }
                return {"id": key}
            job = self.jobs.get(owner)
            if not job or job["id"] != body.get("id"):
                raise ValueError("传输已过期")
            if action == "cancel":
                del self.jobs[owner]
                return {"cancelled": True}
            data = job["file"]
            if action == "part":
                if (
                    job["preview"]
                    or number(body.get("offset"), MAX_FILE) != len(data)
                    or not isinstance(body.get("part"), str)
                ):
                    raise ValueError("文件片段顺序不正确")
                try:
                    piece = base64.b64decode(body["part"], validate=True)
                except (ValueError, binascii.Error) as err:
                    raise ValueError("文件片段无效") from err
                if not piece or len(data) + len(piece) > job["size"]:
                    raise ValueError("文件长度不符")
                data.extend(piece)
                job["last"] = now
                return {"received": len(data)}
            if (
                action not in ("preview", "merge")
                or len(data) != job["size"]
                or (action == "merge" and not job["preview"])
            ):
                raise ValueError("请先预览完整备份")
            job["last"] = now
            del self.jobs[owner]
        counts = merge(conn, data, preview=action == "preview")
        if action == "preview":
            with self.lock:
                if owner in self.jobs:
                    raise ValueError("另一次导入已经开始")
                job["preview"] = True
                self.jobs[owner] = job
        return {"counts": counts}

"""Read models shared by the site, daily notes and RSS."""

from __future__ import annotations

import json
import re
import time
from collections import Counter
from datetime import date, timedelta

from . import search, shelf
from .config import KINDS, TRACKS, localday

VIEW = """personal i LEFT JOIN translations t ON t.item_id=i.id AND t.source_title=i.title"""
FIELDS = "i.*, coalesce(t.zh_title,'') AS zh_title, coalesce(t.zh_summary,'') AS zh_summary"
PRIVATE = shelf.PRIVATE
SORTS = {
    "path": "topic,position,id",
    "old": "published,id",
    "changed": "changed_at DESC,id",
    "opened": "opened_at DESC,id",
    "archived": "archived_at DESC,id",
    "new": "published DESC,priority DESC,id",
    "mixed": """day DESC, row_number() OVER (
        PARTITION BY day,kind,track ORDER BY published DESC,priority DESC,id
    ),priority DESC,published DESC,id""",
    "seen": "seen DESC,published DESC,priority DESC,id",
    "saved": "saved_at DESC,id",
    "hidden": "hidden_at DESC,id",
    "finished": "read_at DESC,id",
    "queue": "pinned_at DESC,queued_at,position,id",
}


def day(value):
    parsed = date.fromisoformat(value)
    if parsed.isoformat() != value:
        raise ValueError("请使用 YYYY-MM-DD 日期")
    return value


def export(row, private=True, *, curated=False):
    r = dict(row)
    local = {k: r.pop("curated_" + k, None) for k in ("title", "original", "authors")}
    track = r.pop("route_track", None)
    if curated and local["title"]:
        r.update(local)
        r["track"] = track
        r["zh_title"] = ""
        if r.get("publication_title") == r["original"]:
            r["publication_title"] = ""
    r["tags"] = json.loads(r["tags"])
    names = " · ".join(json.loads(r.get("publication_authors", "[]")))
    r["publication_authors"] = names if names != r.get("authors") else ""
    if private:
        r["folders"] = json.loads(r.get("folders", "[]"))
        r["labels"] = json.loads(r.get("labels", "[]"))
    if not private:
        for key in PRIVATE:
            r.pop(key, None)
    return r


def where(args, private=True):
    filters = ["hidden_at>0" if private and args.get("hidden") == "1" else "hidden_at=0"]
    if not private:
        filters.append("i.seen>=0")
    values = []
    mode = args.get("catalog")
    if mode == "curated":
        filters.append("topic IS NOT NULL")
    elif mode == "live":
        filters.append("seen>0")
    elif mode != "all" and not (
        private
        and any(
            args.get(x)
            for x in ("shelf", "folder", "saved", "hidden", "q", "topic", "label", "finished")
        )
    ):
        filters.append("seen>0")
    if private:
        if name := args.get("shelf"):
            if name not in shelf.SHELVES:
                raise ValueError("阅读筛选无效")
            filters.append("(" + shelf.SHELVES[name] + ")")
        if folder := args.get("folder"):
            filters.append(
                "i.id IN (SELECT item_id FROM membership WHERE account=reader_id() AND folder=?)"
            )
            values.append(folder)
        if args.get("active") == "1":
            filters.append("archived_at=0")
        if label := args.get("label"):
            filters.append(
                "EXISTS(SELECT 1 FROM json_each(i.labels) WHERE value=? COLLATE NOCASE)"
            )
            values.append(label)
        if finished := args.get("finished"):
            filters.append("read_at>0 AND date(read_at,'unixepoch','+8 hours')=?")
            values.append(day(finished))
        if args.get("compare") == "1":
            filters.append("comparing=1")
    if topic := args.get("topic"):
        filters.append("topic=?")
        values.append(topic)
    if args.get("core") == "1":
        filters.append("stage=1")
    if stage := args.get("stage"):
        filters.append("stage=?")
        values.append(int(stage))
    if venue := args.get("venue"):
        if venue == "reviewed":
            filters.append("venue!='arXiv'")
        else:
            filters.append("venue=?")
            values.append(venue)
    if track := args.get("track"):
        if track not in TRACKS:
            raise ValueError("方向无效")
        filters.append("route_track=?" if mode == "curated" else "track IN (?, 'both')")
        values.append(track)
    if kind := args.get("kind"):
        if kind not in KINDS:
            raise ValueError("内容类型无效")
        filters.append("kind=?")
        values.append(kind)
    if tag := args.get("tag"):
        filters.append("instr(tags,?)>0")
        values.append(json.dumps(tag[:65], ensure_ascii=False))
    if source := args.get("source"):
        filters.append("source=?")
        values.append(source[:100])
    if channel := args.get("channel"):
        filters.append("i.id IN (SELECT item_id FROM channels WHERE source_id=?)")
        values.append(channel[:100])
    if when := args.get("day"):
        filters.append("day=?")
        values.append(day(when))
    if period := args.get("days"):
        n = int(period)
        if not 1 <= n <= 3650:
            raise ValueError("超出日期范围")
        filters.append("day>=?")
        values.append((date.fromisoformat(localday()) - timedelta(days=n - 1)).isoformat())
    if private:
        if cutoff := args.get("since"):
            filters.append("seen>?")
            values.append(max(0, min(10**11, int(cutoff))))
        if args.get("saved") == "1":
            filters.append("saved_at>0")
        if args.get("unread") == "1":
            filters.append("read_at=0")
        if args.get("noted") == "1":
            filters.append("note<>''")
    if q := args.get("q", "").strip():
        filters.append(search.expression(private) + ">0")
        values.append(q[:160])
    return " AND ".join(filters), values


def listing(conn, args, private=True, cap=80):
    sql, params = where(args, private)
    order = SORTS.get(args.get("sort", "new"), SORTS["new"]) if private else SORTS["new"]
    limit = max(1, min(cap, int(args.get("limit", "25"))))
    offset = min(10**8, max(0, int(args.get("offset", "0"))))
    count = conn.execute(f"SELECT count(*) FROM {VIEW} WHERE {sql}", params).fetchone()[0]
    if private and args.get("q", "").strip() and args.get("sort", "relevance") == "relevance":
        order = search.expression(private) + " DESC," + order
        params.append(args["q"].strip()[:160])
    elif (
        private
        and (args.get("folder") or args.get("shelf"))
        and args.get("sort") in (None, "saved", "changed")
    ):
        order = "pinned_at DESC," + order
    rows = conn.execute(
        f"SELECT {FIELDS} FROM {VIEW} WHERE {sql} ORDER BY {order} LIMIT ? OFFSET ?",
        [*params, limit, offset],
    )
    items = [
        export(
            r, private, curated=args.get("catalog") == "curated" or bool(args.get("topic"))
        )
        for r in rows
    ]
    if private and (query := args.get("q", "").strip()):
        for row in items:
            row["hits"] = search.highlights(row, query)
    return {"total": count, "items": items, "offset": offset}


def detail(conn, item_id):
    row = conn.execute(f"SELECT {FIELDS} FROM {VIEW} WHERE i.id=?", (item_id,)).fetchone()
    if not row:
        return None
    data = export(row, curated=bool(row["topic"]))
    data["history_size"] = conn.execute(
        "SELECT count(*) FROM revisions WHERE account=reader_id() AND item_id=?", (item_id,)
    ).fetchone()[0]
    data["cards"] = [
        dict(card)
        for card in conn.execute(
            "SELECT id,front,back,version,due,paused FROM cards WHERE account=reader_id() AND item_id=? ORDER BY created,id",
            (item_id,),
        )
    ]
    if row["topic"]:
        data["path"] = [
            dict(r)
            for r in conn.execute(
                """SELECT id,name,position,read_at FROM personal
                 WHERE topic=? AND hidden_at=0 ORDER BY position""",
                (row["topic"],),
            )
        ]
        data["path_size"] = len(data["path"])
    related = conn.execute(
        f"""SELECT {FIELDS} FROM {VIEW}
        WHERE i.id!=? AND hidden_at=0 AND ((?!='' AND story=?) OR
        ((track=? OR track='both' OR ?='both') AND
          EXISTS(SELECT 1 FROM json_each(i.tags) jt JOIN json_each(?) jt2 ON jt.value=jt2.value)))
        ORDER BY (story!='' AND story=?) DESC,
          (i.topic IS NOT NULL AND i.topic=?) DESC,
          (SELECT count(*) FROM json_each(i.tags) j JOIN json_each(?) j2 ON j.value=j2.value) DESC,
          published DESC,id LIMIT 5""",
        (
            item_id,
            row["story"],
            row["story"],
            row["track"],
            row["track"],
            row["tags"],
            row["story"],
            row["topic"],
            row["tags"],
        ),
    )
    data["related"] = [export(r, False) for r in related]
    data["channels"] = [
        r[0]
        for r in conn.execute("SELECT source_id FROM channels WHERE item_id=?", (item_id,))
    ]
    return data


def change(conn, item_id, payload):
    if not shelf.edit(conn, item_id, payload):
        return None
    row = conn.execute(f"SELECT {FIELDS} FROM {VIEW} WHERE i.id=?", (item_id,)).fetchone()
    return export(row, curated=bool(row["topic"]))


def hotspots(conn, args, private=True):
    """Rank recent stories by independent publishers, topical signals and age, never clicks."""
    sql, params = where(args, private)
    now = int(time.time())
    rows = conn.execute(
        f"SELECT {FIELDS} FROM {VIEW} WHERE {sql} AND published>=? ORDER BY published DESC, id",
        [*params, now - 72 * 3600],
    )
    groups = {}
    for r in rows:
        item = export(r, private)
        key = item["story"] or re.sub(r"[\W_]", "", item["title"].casefold()) or item["id"]
        groups.setdefault(key, []).append(item)

    def score(group):
        source_count = len({r["source"] for r in group})
        fresh = max(0, 1 - (now - group[0]["published"]) / (72 * 3600))
        return (
            min(4, source_count - 1) * 2.8
            + max(r["priority"] for r in group) * 0.8
            + 4 * fresh
        )

    ranked = []
    for group in sorted(groups.values(), key=score, reverse=True):
        entry = group[0].copy()
        entry["reports"] = len(group)
        entry["publishers"] = len({r["source"] for r in group})
        ranked.append(entry)
    # A project can publish dozens of bulletins together. Diversify the top five only.
    lead, delayed, publishers = [], [], set()
    for entry in ranked:
        if len(lead) < 5 and entry["source"] not in publishers:
            lead.append(entry)
            publishers.add(entry["source"])
        else:
            delayed.append(entry)
    return lead + delayed


def overview(conn, since=0):
    end = date.fromisoformat(localday())
    dates = [(end - timedelta(days=n)).isoformat() for n in range(6, -1, -1)]
    counts = conn.execute(
        """SELECT count(*) AS total,
        count(*) FILTER (WHERE day=?) AS today,
        coalesce(max(seen),0) AS last_seen,
        count(*) FILTER (WHERE seen>? AND ?>0) AS arrivals,
        (SELECT count(*) FROM personal WHERE hidden_at=0 AND saved_at>0) AS saved,
        count(*) FILTER (WHERE read_at=0) AS unread,
        count(*) FILTER (WHERE track!='infra') AS agent,
        count(*) FILTER (WHERE track!='agent') AS infra,
        count(*) FILTER (WHERE kind='news') AS news,
        count(*) FILTER (WHERE kind='paper') AS paper,
        count(*) FILTER (WHERE kind='advisory') AS advisory,
        count(DISTINCT source) AS publishers FROM personal WHERE hidden_at=0 AND seen>0""",
        (dates[-1], since, since),
    ).fetchone()
    weekly = {d: {"day": d, "agent": 0, "infra": 0, "total": 0} for d in dates}
    topics = Counter()
    tracks = {k: Counter() for k in TRACKS}
    nodes = []
    editions = {d: [] for d in dates}
    for r in conn.execute(
        f"""SELECT i.id,i.title,t.zh_title,day,track,tags,kind,published,precision,source,priority,
            substr(coalesce(nullif(t.zh_summary,''),i.summary),1,130) AS excerpt
            FROM {VIEW} WHERE hidden_at=0 AND seen>0 AND day BETWEEN ? AND ?
            ORDER BY published DESC,priority DESC,i.id""",
        (dates[0], dates[-1]),
    ):
        bucket = weekly[r["day"]]
        bucket["total"] += 1
        tags = json.loads(r["tags"])
        if len(editions[r["day"]]) < 5:
            editions[r["day"]].append({"id": r["id"], "summary": r["excerpt"]})
        nodes.append(
            {
                "id": r["id"],
                "title": r["zh_title"] or r["title"],
                "track": r["track"],
                "kind": r["kind"],
                "tags": tags,
                "day": r["day"],
                "published": r["published"],
                "source": r["source"],
                "precision": r["precision"],
            }
        )
        topics.update(tags)
        for k in tracks:
            if r["track"] in (k, "both"):
                bucket[k] += 1
                tracks[k].update(tags)
    all_tags = conn.execute("""SELECT j.value,count(*) AS count FROM personal i, json_each(i.tags) j
                 WHERE i.hidden_at=0 AND i.seen>0 GROUP BY j.value ORDER BY count DESC, j.value""").fetchall()
    channels = conn.execute("""SELECT source,count(*) n FROM personal WHERE hidden_at=0 AND seen>0
              GROUP BY source ORDER BY n DESC,source""").fetchall()
    return {
        "day": dates[-1],
        "nodes": nodes,
        "editions": editions,
        "paper_week": [
            dict(r)
            for r in conn.execute(
                """
            SELECT day,count(*) AS n, count(*) FILTER(WHERE track!='infra') AS agent,
              count(*) FILTER(WHERE track!='agent') AS infra
            FROM personal WHERE seen>0 AND kind='paper' AND hidden_at=0 AND day>=?
            GROUP BY day ORDER BY day""",
                ((end - timedelta(days=13)).isoformat(),),
            )
        ],
        "counts": dict(counts),
        "week": list(weekly.values()),
        "topics": [
            {
                "label": label,
                "count": n,
                "agent": tracks["agent"][label],
                "infra": tracks["infra"][label],
            }
            for label, n in topics.most_common()
        ],
        "tags": [{"label": r[0], "count": r[1]} for r in all_tags],
        "publishers": [r[0] for r in channels],
        "hot": hotspots(conn, {})[:5],
    }


def days(conn):
    return [
        dict(row)
        for row in conn.execute("""SELECT day, count(*) AS n FROM personal
        WHERE hidden_at=0 AND seen>0 GROUP BY day ORDER BY day DESC LIMIT 1096""")
    ]


def digest(conn, when, track="", private=True):
    sql, params = where({"day": day(when), "track": track}, private)
    rows = conn.execute(
        f"SELECT {FIELDS} FROM {VIEW} WHERE {sql} ORDER BY priority DESC,published DESC,id",
        params,
    )
    items = [export(r, private) for r in rows]
    tags = Counter(t for r in items for t in r["tags"])
    return {
        "day": when,
        "items": items,
        "topics": tags.most_common(5),
        "counts": Counter(r["kind"] for r in items),
    }

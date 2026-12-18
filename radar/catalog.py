"""Curated, reference-linked reading paths. Original editorial material is versioned."""

from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime
from pathlib import Path

from . import db
from .config import TZ
from .items import identity, valid_url

ROOT = Path(__file__).parent / "reading"


def overrides(conn):
    """Only site edits live in the reader database. The shipped files stay read-only."""
    return json.loads(
        db.get(conn, "catalog_overrides", '{"routes":{},"papers":{},"orders":{}}')
    )


def resolve(changes):
    """Merge the local edition with the shipped one, keeping each publication's stable ID."""
    routes, papers, orders = {}, {}, {}
    for file in sorted(ROOT.glob("*.json")):
        track = file.stem
        if track not in {"agent", "infra"}:
            raise ValueError("不支持的论文方向")
        for guide in json.loads(file.read_bytes()):
            slug = guide["slug"]
            batch = guide.pop("papers")
            routes[slug] = {**guide, "track": track}
            orders[slug] = []
            for no, p in enumerate(batch, 1):
                if not valid_url(p["url"]):
                    raise ValueError(f"论文链接错误 {slug} {no}")
                pid = identity(p["url"])
                if pid in papers:
                    raise ValueError(f"重复的论文链接 {slug} {no}")
                orders[slug].append(pid)
                stage = 1 if no <= 2 else 3 if no > len(batch) - 2 else 2
                papers[pid] = {**p, "id": pid, "topic": slug, "stage": stage}
    # A user-edited paper is a complete record. New upstream papers keep appearing
    # even on routes that the owner has reordered or supplemented.
    routes.update(changes["routes"])
    papers.update(changes["papers"])
    for slug, guide in routes.items():
        sequence = dict.fromkeys([*changes["orders"].get(slug, []), *orders.get(slug, [])])
        guide["papers"] = [
            pid
            for pid in sequence
            if pid in papers
            and papers[pid]["topic"] == slug
            and not papers[pid].get("removed")
        ]
    for pid, paper in papers.items():
        topic = paper["topic"]
        if (
            not paper.get("removed")
            and topic in routes
            and pid not in routes[topic]["papers"]
        ):
            routes[topic]["papers"].append(pid)
    return routes, papers


def install(conn, *, edition=None):
    changes = db.get(conn, "catalog_overrides")
    key = hashlib.sha256(
        b"v3"
        + b"".join(f.read_bytes() for f in sorted(ROOT.glob("*.json")))
        + changes.encode()
    ).hexdigest()
    if db.get(conn, "guide_version") == key:
        return
    routes, papers = edition or resolve(overrides(conn))
    conn.execute("DELETE FROM guides")
    edges = {}
    positions = {"agent": 0, "infra": 0}
    # Seen=0 distinguishes the reference library from the live inbox. If a live
    # source picks the same paper later, db.store promotes it, preserving its ID.
    for slug, guide in routes.items():
        track = guide["track"]
        edges[slug] = [t for t in guide.get("next_topics", []) if t in routes and t != slug]
        if not re.fullmatch(r"[a-z0-9-]{1,42}", slug):
            raise ValueError(f"方向名无效 {slug}")
        conn.execute(
            """INSERT INTO guides VALUES(?,?,?,?,?,?,?,?,?)""",
            (
                slug,
                track,
                guide["title"],
                guide["group"],
                guide["question"],
                guide["sequence"],
                guide["current"],
                guide["exercise"],
                positions[track],
            ),
        )
        positions[track] += 1
        for no, pid in enumerate(guide["papers"], 1):
            p = papers[pid]
            if not valid_url(p["url"]) or (
                p.get("publication") and not valid_url(p["publication"])
            ):
                raise ValueError(f"论文链接错误 {slug} {no}")
            stage = p["stage"]
            year = p["year"]
            if not 1900 <= year <= datetime.now(TZ).year:
                raise ValueError("年份错误")
            # Sorting only. The displayed precision is a year, not a date.
            stamp = int(datetime(year, 1, 1, tzinfo=TZ).timestamp())
            title = p["name"] + (" · " + p["zh"] if p.get("zh") else "")
            authors = " · ".join(p["authors"])
            # Private imports must never be recreated as public articles if the
            # original has since been deleted from the reader's shelf.
            if (
                p.get("private")
                and not conn.execute(
                    "SELECT 1 FROM imported WHERE item_id=?", (pid,)
                ).fetchone()
            ):
                raise ValueError("对应的个人导入文献已删除，请重新导入后再收录")
            conn.execute(
                """INSERT INTO items
                (id,title,original,summary,authors,url,credit,source,track,kind,
                 published,precision,day,story,severity,priority,tags,quality,seen,updated)
                VALUES(?,?,?,?,?,?, '',?,?,'paper',?,'year',?,'','',0,?,-1,0,0)
                ON CONFLICT(id) DO UPDATE SET title=excluded.title,original=excluded.original,
                summary=excluded.summary,authors=excluded.authors,source=excluded.source,track=excluded.track,
                url=excluded.url,published=excluded.published,day=excluded.day,tags=excluded.tags
                WHERE items.seen=0""",
                (
                    pid,
                    title,
                    p["title"],
                    p["guide"],
                    authors,
                    p["url"],
                    p["venue"],
                    track,
                    stamp,
                    str(year),
                    json.dumps([guide["title"], p["method"]], ensure_ascii=False),
                ),
            )
            conn.execute(
                """INSERT INTO picks VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    pid,
                    slug,
                    no,
                    stage,
                    p["name"],
                    p["method"],
                    p["guide"],
                    p["question"],
                    p["venue"],
                    year,
                    p.get("publication", ""),
                    p.get("publication_title", p["title"]),
                    json.dumps(
                        p.get("publication_authors", p["authors"]), ensure_ascii=False
                    ),
                ),
            )
            # Live and imported records retain their original sources. The curated
            # presentation is a separate layer and disappears when a pick is removed.
            conn.execute(
                "INSERT INTO catalog_text VALUES(?,?,?,?)", (pid, title, p["title"], authors)
            )
    conn.execute("""DELETE FROM items WHERE seen=0 AND id NOT IN (SELECT item_id FROM picks)
               AND id NOT IN (SELECT item_id FROM reading)
               AND id NOT IN (SELECT item_id FROM cards)
               AND id NOT IN (SELECT item_id FROM comparison)""")
    db.put(conn, "reading_edges", json.dumps(edges))
    terms = {
        slug: g.get("terms") or [g["title"]]
        for slug, g in routes.items()
        if g.get("terms") or slug.startswith("custom-")
    }
    db.put(conn, "reading_terms", json.dumps(terms, ensure_ascii=False))
    db.put(conn, "guide_version", key)


def index(conn):
    rows = conn.execute("""SELECT g.*, count(p.id) n, sum(p.read_at>0) done, sum(p.queued_at>0) queued,
           sum(p.venue!='arXiv') published, min(p.year) first_year, max(p.year) last_year,
           max(p.changed_at) last_change
           FROM guides g JOIN personal p ON p.topic=g.slug AND p.hidden_at=0
           GROUP BY g.slug ORDER BY (g.track='infra') DESC,g.position""")
    guides = [dict(row) for row in rows]
    edges = json.loads(db.get(conn, "reading_edges", "{}"))
    pills = {}
    for r in conn.execute(
        "SELECT topic,id,name,method,position,read_at,opened_at,queued_at FROM personal WHERE topic IS NOT NULL AND hidden_at=0 ORDER BY position"
    ):
        pills.setdefault(r["topic"], []).append(dict(r))
    for g in guides:
        choices = pills[g["slug"]]
        g["anchors"] = [x["name"] for x in choices[:3]]
        g["states"] = [
            "done"
            if x["read_at"]
            else "reading"
            if x["opened_at"]
            else "later"
            if x["queued_at"]
            else "unread"
            for x in choices
        ]
        g["keywords"] = [x["name"] + " " + x["method"] for x in choices]
        g["next_topics"] = edges.get(g["slug"], [])
        g["next"] = next((x for x in choices if not x["read_at"]), None)
    return guides


JOURNALS = {
    "TACL",
    "JMLR",
    "TMLR",
    "Proceedings of the IEEE",
    "Communications of the ACM",
    "ACM SIGOPS OSR",
    "ACM TOCS",
    "ACM TISSEC",
    "IEEE JSAC",
    "IEEE SMC-A",
    "IEEE TNNLS",
    "IEEE TPAMI",
    "IEEE TBD",
    "Computer",
    "Washington Law Review",
    "IEEE Access",
    "Frontiers of Computer Science",
    "IEEE Data Engineering Bulletin",
    "PVLDB",
    "Nature Machine Intelligence",
    "FnT ML",
    "Nature",
    "ACM Computing Surveys",
    "PACMMOD",
    "PACM HCI",
    "JAIR",
    "IEEE JSSC",
    "JRSS C",
    "Human Factors",
}


def cite(entry):
    """Export a conservative BibTeX record. No fabricated issue, DOI or page range."""

    def clean(s):
        return re.sub(
            r"([%&#_$])", r"\\\1", s.replace("{", "").replace("}", "").replace("\\", "")
        )

    pub = entry["publication"] or entry["url"]
    venue = entry["venue"]
    kind, field = (
        ("misc", "howpublished")
        if venue == "arXiv"
        else (("article", "journal") if venue in JOURNALS else ("inproceedings", "booktitle"))
    )
    fields = [
        ("title", "{" + clean(entry["citation"]) + "}"),
        ("author", " and ".join(clean(a) for a in json.loads(entry["author_list"]))),
        ("year", str(entry["year"])),
        (field, clean(venue)),
        ("url", pub),
    ]
    if pub.startswith("https://doi.org/"):
        fields.append(("doi", pub[16:]))
    if match := re.search(r"arxiv\.org/abs/(\d{4}\.\d+)", entry["url"]):
        fields.extend([("eprint", match[1]), ("archivePrefix", "arXiv")])
    uid = (
        re.sub(r"[^a-zA-Z0-9]", "", entry["name"])[:23]
        + str(entry["year"])
        + entry["item_id"][:6]
    )
    return (
        "@"
        + kind
        + "{"
        + uid
        + ",\n"
        + ",\n".join("  " + k + " = {" + v + "}" for k, v in fields)
        + "\n}\n"
    )

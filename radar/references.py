"""Store explicit user-supplied bibliography metadata, without fetching user URLs."""

from __future__ import annotations

import json
import re
import secrets
import time
from datetime import datetime
from urllib.parse import quote

from . import library, plans, shelf
from .config import TRACKS, TZ, localday
from .items import clean, identity, valid_url

ARXIV = re.compile(
    r"(?:(?:https?://(?:www\.|export\.)?arxiv\.org/(?:abs|pdf|html)/)|arxiv:\s*)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/?",
    re.I,
)
DOI = re.compile(
    r"(?:(?:https?://(?:dx\.)?doi\.org/)|doi:\s*)?(10\.\d{4,9}/[^\s<>\\\"{}]+)", re.I
)


def normalize_url(value):
    if not isinstance(value, str):
        return ""
    value = value.strip()
    if match := ARXIV.fullmatch(value):
        return "https://arxiv.org/abs/" + match[1]
    if match := DOI.fullmatch(value):
        return valid_url("https://doi.org/" + match[1].lower())
    return valid_url(value)


def normalize(raw):
    if not isinstance(raw, dict):
        raise ValueError("题录格式有误")
    title = clean(raw.get("title"), 700)
    if not title:
        raise ValueError("缺少题名")
    link = normalize_url(raw.get("url"))
    if not link:
        raise ValueError("缺少有效的原文链接、DOI 或 arXiv 编号")
    track = raw.get("track", "infra")
    if not isinstance(track, str) or track not in TRACKS:
        raise ValueError("请选择研究方向")
    year = raw.get("year")
    if year not in (None, "") and (
        not re.fullmatch(r"[0-9]{4}", str(year))
        or not 1800 <= int(year) <= int(localday()[:4])
    ):
        raise ValueError("请检查论文年份")
    return {
        "url": link,
        "title": title,
        "track": track,
        "year": str(year) if year else "",
        "authors": clean(raw.get("authors"), 3000),
        "venue": clean(raw.get("venue"), 120),
        "summary": clean(raw.get("summary"), 5000),
    }


def title_id(name):
    return re.sub(r"[\W_]+", "", name.casefold())


def index(conn):
    by_link, by_title = {}, {}
    for row in conn.execute("""SELECT id,url,publication,title,original,hidden_at,saved_at
             FROM personal WHERE kind='paper' ORDER BY (topic IS NOT NULL) DESC,seen DESC"""):
        for link in (row["url"], row["publication"]):
            if link:
                by_link.setdefault(identity(normalize_url(link) or link), row)
        for text in (row["title"], row["original"]):
            token = title_id(text)
            if len(token) >= 18:
                by_title.setdefault(token, row)
    return by_link, by_title


def store(conn, record, canonical):
    now = int(time.time())
    key = secrets.token_hex(12)
    stamp = (
        int(datetime(int(record["year"]), 1, 1, tzinfo=TZ).timestamp())
        if record["year"]
        else now
    )
    conn.execute(
        """INSERT INTO items
        (id,title,original,summary,authors,url,credit,source,track,kind,published,precision,day,story,severity,priority,tags,quality,seen,updated)
        VALUES(?,?,'',?,?,?,'',?,?,'paper',?,?,?,'','',0,'[]',0,-1,?)""",
        (
            key,
            record["title"],
            record["summary"],
            record["authors"],
            record["url"],
            record["venue"] or "个人导入",
            record["track"],
            stamp,
            "year" if record["year"] else "added",
            record["year"] or localday(),
            now,
        ),
    )
    conn.execute("INSERT INTO imported VALUES(reader_id(),?,?,?)", (key, canonical, now))
    return key


def batch(conn, payload):
    entries = payload.get("entries")
    commit = payload.get("commit", False)
    folder = payload.get("folder", "")
    if (
        not isinstance(entries, list)
        or not 1 <= len(entries) <= 80
        or type(commit) is not bool
        or not isinstance(folder, str)
    ):
        raise ValueError("题录列表有误")
    if commit and not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    if (
        folder
        and not conn.execute(
            "SELECT 1 FROM folders WHERE id=? AND account=reader_id()", (folder,)
        ).fetchone()
    ):
        raise ValueError("请选择一个存在的收藏夹")
    by_link, by_title = index(conn)
    added, seen_titles = set(), set()
    results = []
    for raw in entries:
        try:
            record = normalize(raw)
        except ValueError as err:
            results.append({"status": "invalid", "error": str(err)})
            continue
        canonical = identity(record["url"])
        token = title_id(record["title"])
        if canonical in added or (len(token) >= 18 and token in seen_titles):
            results.append({"status": "duplicate"})
            continue
        added.add(canonical)
        seen_titles.add(token)
        known = by_link.get(canonical) or by_title.get(token)
        key = known["id"] if known else ""
        status = (
            ("hidden" if known["hidden_at"] else "saved" if known["saved_at"] else "exists")
            if known
            else "new"
        )
        if commit and status != "hidden":
            if not key:
                key = store(conn, record, canonical)
            if folder:
                folders = json.loads(
                    conn.execute(
                        "SELECT folders FROM personal WHERE id=?", (key,)
                    ).fetchone()[0]
                )
                if folder not in folders:
                    shelf.edit(conn, key, {"folders": [*folders, folder]})
            elif status != "saved":
                shelf.edit(conn, key, {"saved": True})
        results.append(
            {
                "status": status,
                "id": key,
                "title": known["title"] if known else record["title"],
            }
        )
    return {"entries": results}


def remove(conn, key):
    if conn.execute(
        """SELECT 1 FROM picks JOIN imported USING(item_id)
        WHERE item_id=? AND account=reader_id()""",
        (key,),
    ).fetchone():
        raise ValueError("此文献仍在精选中，请先从路线移出")
    return bool(
        conn.execute(
            """DELETE FROM items WHERE seen<0 AND id=? AND EXISTS
        (SELECT 1 FROM imported WHERE item_id=? AND account=reader_id())""",
            (key, key),
        ).rowcount
    )


def citations(conn, args):
    # Curated records use the checked title, author list and venue in catalog.cite.
    # For everything else export only the actual supplied bibliographic fields.
    from . import catalog

    if plan_id := args.get("plan"):
        plan = plans.find(conn, plan_id)
        rows = conn.execute(
            """SELECT p.*,i.url FROM picks p JOIN personal i ON p.item_id=i.id
         JOIN json_each(?) j ON p.topic=j.value
         WHERE (? OR p.position<=?) AND i.hidden_at=0 ORDER BY j.key,p.position""",
            (json.dumps(plan["topics"]), plan["depth"] == plans.FULL, plan["depth"]),
        )
        return "\n".join(catalog.cite(r) for r in rows)

    conditions = {
        **args,
        "catalog": "all"
        if args.get("scope") == "papers" or args.get("id") or args.get("compare")
        else "curated",
        "kind": "paper",
    }
    sql, parameters = library.where(conditions)
    if key := args.get("id"):
        sql += " AND i.id=?"
        parameters.append(key)
    if selection := args.get("ids"):
        ids = selection.split(",")
        if len(ids) > 200 or not all(re.fullmatch(r"[a-f0-9]{24}", s) for s in ids):
            raise ValueError("文献选择无效")
        sql += " AND i.id IN (SELECT value FROM json_each(?))"
        parameters.append(json.dumps(ids))
    rows = conn.execute(
        f"""SELECT i.id,i.title,i.original,i.authors,i.source,i.url,i.precision,i.seen,i.day,
            b.item_id,b.name,b.venue,b.year,b.citation,b.publication,b.author_list
            FROM (SELECT i.* FROM {library.VIEW} WHERE {sql}) i LEFT JOIN picks b ON b.item_id=i.id
            ORDER BY i.topic,i.position,i.day,i.id""",
        parameters,
    )
    return "\n".join(catalog.cite(r) if r["item_id"] else simple_citation(r) for r in rows)


def simple_citation(row):
    def tex(val):
        return re.sub(
            r"([%&#_$])", r"\\\1", val.replace("\\", "").replace("{", "").replace("}", "")
        )

    out = [
        "@misc{AIS" + row["id"][:12] + ",",
        "  title = {{" + tex(row["original"] or row["title"]) + "}}",
    ]
    if row["authors"]:
        authors = tex(row["authors"]).replace(" · ", " and ")
        out.append("  author = {" + authors + "}")
    if row["precision"] == "year":
        out.append("  year = {" + row["day"] + "}")
    if row["source"] != "个人导入":
        out.append("  howpublished = {" + tex(row["source"]) + "}")
    out.append("  url = {" + quote(row["url"], safe=":/?=&%#@!()-._~") + "}")
    if match := DOI.fullmatch(row["url"]):
        out.append("  doi = {" + match[1] + "}")
    if match := ARXIV.fullmatch(row["url"]):
        out.extend(["  eprint = {" + match[1] + "}", "  archivePrefix = {arXiv}"])
    return out[0] + "\n" + ",\n".join(out[1:]) + "\n}\n"

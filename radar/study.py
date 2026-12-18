"""Personal study view and private portable documents."""

from __future__ import annotations

import time
from datetime import date, timedelta

from . import catalog, following, library, plans, review
from .config import localday
from .exports import md, title


def goal(conn):
    row = conn.execute("SELECT goal FROM preferences WHERE account=reader_id()").fetchone()
    return row[0] if row else 3


def set_goal(conn, value):
    if type(value) is not int or not 0 <= value <= 100:
        raise ValueError("每周目标须为 0 至 100 篇")
    conn.execute(
        """INSERT INTO preferences(account,goal) VALUES(reader_id(),?)
                ON CONFLICT(account) DO UPDATE SET goal=excluded.goal""",
        (value,),
    )
    return {"goal": value}


def comparison(conn):
    return [
        library.export(r)
        for r in conn.execute(f"""SELECT {library.FIELDS}
        FROM {library.VIEW} JOIN comparison b ON b.account=reader_id() AND b.item_id=i.id
        WHERE i.hidden_at=0 ORDER BY b.added,b.rowid""")
    ]


def compare(conn, key, selected):
    if type(selected) is not bool or not isinstance(key, str):
        raise ValueError("请选择论文")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    if selected:
        if not conn.execute(
            "SELECT 1 FROM personal WHERE id=? AND kind='paper' AND hidden_at=0", (key,)
        ).fetchone():
            raise ValueError("请选择可见论文")
        if (
            conn.execute(
                "SELECT count(*) FROM comparison WHERE account=reader_id() AND item_id<>?",
                (key,),
            ).fetchone()[0]
            >= 4
        ):
            raise ValueError("最多同时对比四篇论文")
        conn.execute(
            "INSERT OR IGNORE INTO comparison VALUES(reader_id(),?,?)",
            (key, int(time.time())),
        )
    else:
        conn.execute("DELETE FROM comparison WHERE account=reader_id() AND item_id=?", (key,))
    return {"items": comparison(conn)}


def badges(conn):
    notices = following.inbox(conn, count_only=True)
    cards = review.counts(conn)
    compared = [
        row[0]
        for row in conn.execute(
            "SELECT item_id FROM comparison WHERE account=reader_id() ORDER BY added,rowid"
        )
    ]
    return {
        "due": cards["due"],
        "next": cards["next"],
        "new": notices["new"],
        "follows": notices["follows"],
        "compared": compared,
    }


def calendar(conn, weeks=13):
    today = date.fromisoformat(localday())
    first = today - timedelta(days=(weeks - 1) * 7 + today.weekday())
    daily = {
        str(first + timedelta(days=i)): {"papers": 0, "reviews": 0}
        for i in range((today - first).days + 1)
    }
    for row in conn.execute("""SELECT date(read_at,'unixepoch','+8 hours') d, count(*) n
             FROM personal WHERE read_at>0 AND hidden_at=0 AND kind='paper' GROUP BY d"""):
        if row["d"] in daily:
            daily[row["d"]]["papers"] = row["n"]
    for row in conn.execute("""SELECT date(moment,'unixepoch','+8 hours') d,count(*) n
             FROM reviews r JOIN cards c ON c.id=r.card_id JOIN personal i ON c.item_id=i.id
             WHERE r.account=reader_id() AND i.hidden_at=0 GROUP BY d"""):
        if row["d"] in daily:
            daily[row["d"]]["reviews"] = row["n"]
    return [{"day": d, **f} for d, f in daily.items()]


def progress(conn):
    days = calendar(conn)
    week = days[(len(days) - 1) // 7 * 7 :]
    stat = dict(
        conn.execute("""SELECT
          count(*) FILTER(WHERE kind='paper' AND read_at>0) papers,
          count(*) FILTER(WHERE queued_at>0) queued,
          count(*) FILTER(WHERE opened_at>0 AND read_at=0) reading,
          count(*) FILTER(WHERE note!='') notes,
          count(*) FILTER(WHERE topic IS NOT NULL AND read_at>0) curated
          FROM personal WHERE hidden_at=0""").fetchone()
    )
    stat.update(
        goal=goal(conn),
        week=sum(d["papers"] for d in week),
        reviews=sum(d["reviews"] for d in week),
        first=week[0]["day"],
    )
    return {"days": days, "progress": stat}


def desk(conn):
    inbox = following.inbox(conn, {"limit": 5})
    followed = {r["filters"].get("topic") for r in inbox["follows"]}
    guides = catalog.index(conn)
    progress_paths = [
        g for g in guides if g["next"] and (g["last_change"] or g["slug"] in followed)
    ]
    progress_paths.sort(key=lambda x: (x["slug"] in followed, x["last_change"]), reverse=True)
    for path in progress_paths:
        path["following"] = path["slug"] in followed
    queue = [
        library.export(r)
        for r in conn.execute(f"""SELECT {library.FIELDS} FROM {library.VIEW}
            WHERE hidden_at=0 AND read_at=0 AND (queued_at>0 OR opened_at>0 OR pinned_at>0)
            ORDER BY pinned_at DESC,(kind='paper') DESC,opened_at DESC,queued_at,topic,position,id LIMIT 6""")
    ]
    recent = library.listing(conn, {"shelf": "notes", "limit": "3", "sort": "changed"})[
        "items"
    ]
    ready = review.counts(conn)
    recommended = [
        g
        for slug in ("serving", "injection", "resilience", "tooluse")
        for g in guides
        if g["slug"] == slug and g["next"] and g not in progress_paths
    ]
    return {
        **progress(conn),
        "queue": queue,
        "inbox": inbox,
        "paths": progress_paths,
        "notes": recent,
        "review": ready,
        "suggestions": recommended,
        "active_plan": plans.active(conn),
        "completed": sum(g["done"] == g["n"] for g in guides),
        "path_total": len(guides),
    }


def document(items, heading, *, intro=""):
    out = ["# " + md(heading), "", intro, ""] if intro else ["# " + md(heading), ""]
    for item in items:
        url = item["url"].replace("(", "%28").replace(")", "%29")
        out.extend([f"## [{md(title(item))}]({url})", ""])
        if original := item["title"] if item["zh_title"] else item["original"]:
            out.extend([md(original), ""])
        out.extend(
            [
                " · ".join(
                    md(str(x))
                    for x in (
                        item["authors"],
                        item["venue"] or item["source"],
                        item["year"] or item["day"],
                    )
                    if x
                ),
                "",
            ]
        )
        if item["topic"]:
            out.extend(
                [
                    f"**{md(item['route_title'])}** · {md(item['method'])}",
                    "",
                    md(item["guide"]),
                    "",
                    "**带着问题读**　" + md(item["question"]),
                    "",
                ]
            )
        if item["labels"]:
            out.extend(["标签　" + " · ".join(md(s) for s in item["labels"]), ""])
        if item["note"]:
            # Keep the reader's own Markdown and line breaks.
            out.extend(["### 我的笔记", "", item["note"], ""])
        if item["credit"]:
            out.extend(
                [
                    "[AI Safety HOT 收录页]("
                    + item["credit"]
                    + ") · [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)",
                    "",
                ]
            )
    out.extend(
        [
            "---",
            "",
            f"由 AIInfraSafety 于 {localday()} 导出。含个人阅读资料，分享前请检查笔记和标签。",
            "",
        ]
    )
    return "\n".join(out)


def export_view(conn, args):
    if plan_id := args.get("plan"):
        plan, rows = plans.plan_items(conn, plan_id)
        outline = [f"已读 {sum(bool(r['read_at']) for r in rows)} / {len(rows)} 篇", ""]
        for r in rows:
            outline.append(
                f"- [{'x' if r['read_at'] else ' '}] {md(r['route_title'])} · {md(r['name'])}"
            )
        return document(rows, plan["title"], intro="\n".join(outline))
    if args.get("compare") == "1":
        return document(comparison(conn), "论文对比")
    if week := args.get("week"):
        start = date.fromisoformat(library.day(week))
        end = start + timedelta(days=6)
        rows = conn.execute(
            f"""SELECT {library.FIELDS} FROM {library.VIEW}
            WHERE hidden_at=0 AND read_at>0 AND kind='paper' AND
            date(read_at,'unixepoch','+8 hours') BETWEEN ? AND ? ORDER BY read_at DESC,id""",
            (str(start), str(end)),
        )
        data = [library.export(r) for r in rows]
        n = conn.execute(
            """SELECT count(*) FROM reviews r JOIN cards c ON c.id=r.card_id
                        JOIN personal i ON c.item_id=i.id WHERE r.account=reader_id() AND i.hidden_at=0
                        AND date(moment,'unixepoch','+8 hours') BETWEEN ? AND ?""",
            (str(start), str(end)),
        ).fetchone()[0]
        return document(
            data,
            f"阅读周报 · {start} 至 {end}",
            intro=f"读完 {len(data)} 篇论文，其中精选 {sum(bool(i['topic']) for i in data)} 篇。复习 {n} 次。",
        )
    filters = (
        {"shelf": "notes", **args}
        if not any(
            args.get(k) for k in ("folder", "shelf", "topic", "id", "label", "finished")
        )
        else args
    )
    sql, values = library.where({**filters, "catalog": "all"})
    if key := args.get("id"):
        sql += " AND i.id=?"
        values.append(key)
    rows = conn.execute(
        f"SELECT {library.FIELDS} FROM {library.VIEW} WHERE {sql} ORDER BY pinned_at DESC,changed_at DESC,topic,position,id",
        values,
    )
    return document((library.export(r) for r in rows), "我的阅读手记")


def portable(conn):
    return {
        "format": "AIInfraSafety-2",
        "goal": goal(conn),
        "follows": following.rules(conn),
        "plans": plans.listing(conn),
        "cards": [
            dict(r)
            for r in conn.execute("""SELECT id,item_id,front,back,created,due,days,paused,version
                         FROM cards WHERE account=reader_id() ORDER BY created,id""")
        ],
        "reviews": [
            dict(r)
            for r in conn.execute("""SELECT card_id,moment,rating,prior_due,prior_days,version
                         FROM reviews WHERE account=reader_id() ORDER BY moment""")
        ],
        "comparison": [
            r[0]
            for r in conn.execute(
                "SELECT item_id FROM comparison WHERE account=reader_id() ORDER BY added,rowid"
            )
        ],
    }

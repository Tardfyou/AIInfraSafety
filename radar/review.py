"""Opt-in recall cards. A review is a deliberate action, never a side effect of opening a paper."""

from __future__ import annotations

import json
import re
import secrets
import time
from datetime import datetime, timedelta
from html import escape

from .config import TZ, localday


class CardConflict(Exception):
    pass


def intervals(days):
    return {
        "again": 0,
        "hard": min(365, max(1, round(days * 1.2))),
        "good": min(365, days * 2 if days else 3),
        "easy": min(365, days * 3 if days else 7),
    }


def valid_text(value, length):
    return isinstance(value, str) and 0 < len(value.strip()) <= length and "\x00" not in value


def card(conn, key):
    row = conn.execute(
        """SELECT id,item_id,front,back,created,due,days,paused,version FROM cards
              WHERE account=reader_id() AND id=?""",
        (key,),
    ).fetchone()
    if not row:
        raise ValueError("卡片不存在")
    return dict(row)


def change(conn, key, payload, method):
    if not isinstance(payload, dict):
        raise ValueError("参数无效")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    now = int(time.time())
    if key:
        existing = card(conn, key)
        if (
            type(payload.get("version")) is not int
            or payload["version"] != existing["version"]
        ):
            raise CardConflict()
    if method == "DELETE":
        conn.execute("DELETE FROM cards WHERE id=? AND account=reader_id()", (key,))
        return {"deleted": True}
    if method == "PATCH" and "paused" in payload:
        if type(payload["paused"]) is not bool:
            raise ValueError("复习状态无效")
        conn.execute(
            "UPDATE cards SET paused=?,version=version+1 WHERE account=reader_id() AND id=?",
            (payload["paused"], key),
        )
        return card(conn, key)
    front, back = payload.get("front"), payload.get("back")
    if not valid_text(front, 420) or not valid_text(back, 3000):
        raise ValueError("请填写问题与答案")
    front, back = front.strip(), back.strip()
    if method == "POST":
        item_id = payload.get("item")
        if (
            not isinstance(item_id, str)
            or not conn.execute(
                "SELECT 1 FROM personal WHERE id=? AND hidden_at=0", (item_id,)
            ).fetchone()
        ):
            raise ValueError("请选择资料")
        same = conn.execute(
            "SELECT id FROM cards WHERE account=reader_id() AND item_id=? AND front=? AND back=?",
            (item_id, front, back),
        ).fetchone()
        if same:
            return card(conn, same[0])
        key = secrets.token_hex(10)
        conn.execute(
            """INSERT INTO cards(id,account,item_id,front,back,created,due)
                    VALUES(?,reader_id(),?,?,?,?,?)""",
            (key, item_id, front, back, now, now),
        )
    elif method == "PATCH":
        conn.execute(
            "UPDATE cards SET version=version+1,front=?,back=? WHERE id=? AND account=reader_id()",
            (front, back, key),
        )
    else:
        raise ValueError("操作无效")
    return card(conn, key)


def grade(conn, key, payload):
    if not isinstance(payload, dict) or not isinstance(payload.get("rating"), str):
        raise ValueError("请评价本次记忆")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    existing = card(conn, key)
    version = existing["version"]
    if type(payload.get("version")) is not int or payload["version"] != version:
        raise CardConflict()
    now = int(time.time())
    rating = payload["rating"]
    if rating == "undo":
        row = conn.execute(
            """SELECT prior_due,prior_days FROM reviews
                   WHERE account=reader_id() AND card_id=? AND version=?""",
            (key, version),
        ).fetchone()
        if not row:
            raise CardConflict()
        due, days = row
        conn.execute(
            "DELETE FROM reviews WHERE account=reader_id() AND card_id=? AND version=?",
            (key, version),
        )
    else:
        if (
            existing["paused"]
            or existing["due"] > now
            or not conn.execute(
                "SELECT 1 FROM personal WHERE id=? AND hidden_at=0", (existing["item_id"],)
            ).fetchone()
        ):
            raise CardConflict()
        times = intervals(existing["days"])
        if rating not in times:
            raise ValueError("评级无效")
        days = times[rating]
        midnight = datetime.fromtimestamp(now, TZ).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        due = int((midnight + timedelta(days=days)).timestamp()) if days else now + 600
        conn.execute(
            """INSERT INTO reviews VALUES(reader_id(),?,?,?,?,?,?)""",
            (key, now, rating, existing["due"], existing["days"], version + 1),
        )
    conn.execute(
        """UPDATE cards SET version=version+1,days=?,due=? WHERE account=reader_id() AND id=?""",
        (days, due, key),
    )
    return card(conn, key)


VISIBLE = """cards c JOIN personal i ON c.item_id=i.id
    WHERE c.account=reader_id() AND i.hidden_at=0"""


def counts(conn):
    now = int(time.time())
    totals = dict(
        conn.execute(
            f"""SELECT count(*) total,coalesce(sum(c.paused),0) paused,
                    count(*) FILTER (WHERE NOT c.paused AND c.due<=?) due,
                    min(c.due) FILTER (WHERE NOT c.paused AND c.due>?) next
                    FROM {VISIBLE}""",
            (now, now),
        ).fetchone()
    )
    totals["today"] = conn.execute(
        """SELECT count(*) FROM reviews r JOIN cards c ON c.id=r.card_id
                JOIN personal i ON c.item_id=i.id WHERE r.account=reader_id() AND i.hidden_at=0
                AND date(moment,'unixepoch','+8 hours')=?""",
        (localday(now),),
    ).fetchone()[0]
    return totals


def flashcards(conn):
    """Anki-compatible UTF-8 text. Escape all user text before adding trusted formatting."""

    def field(text):
        return escape(
            text.replace("\t", " ").replace("\r\n", "\n").replace("\r", "\n")
        ).replace("\n", "<br>")

    rows = conn.execute(f"""SELECT c.front,c.back,i.title,i.name,i.track,i.topic,i.url,i.labels
                  FROM {VISIBLE} AND c.paused=0 ORDER BY c.created,c.id""")
    lines = ["#separator:Tab", "#html:true", "#tags column:3", "#columns:Front\tBack\tTags"]
    for row in rows:
        taglist = [
            "AIInfraSafety",
            row["track"],
            row["topic"] or "",
            *json.loads(row["labels"]),
        ]
        tags = " ".join(
            filter(None, (re.sub(r"[^\w-]+", "_", s).strip("_") for s in taglist))
        )
        front = "<div>" + field(row["front"]) + "</div>"
        link = (
            '<a href="'
            + escape(row["url"], quote=True)
            + '">'
            + field(row["name"] or row["title"])
            + "</a>"
        )
        back = "<div>" + field(row["back"]) + "</div><br>" + link
        # TSV uses standard double-quote escaping, including quotes in href attributes.
        lines.append(front + '\t"' + back.replace('"', '""') + '"\t' + tags)
    return "\n".join(lines) + "\n"


def page(conn, args):
    now = int(time.time())
    mode = args.get("mode", "due")
    extra = {
        "due": "AND NOT c.paused AND c.due<=?",
        "all": "",
        "paused": "AND c.paused=1",
    }.get(mode)
    if extra is None:
        raise ValueError("卡片分类无效")
    params = [now] if mode == "due" else []
    if q := args.get("q", "").strip():
        extra += " AND instr(lower(c.front||' '||c.back||' '||i.title||' '||i.original),?)>0"
        params.append(q[:160].lower())
    if topic := args.get("topic"):
        extra += " AND i.topic=?"
        params.append(topic)
    if item := args.get("item"):
        extra += " AND c.item_id=?"
        params.append(item)
    size = 40
    start = max(0, min(int(args.get("offset", 0)), 10**7))
    total = conn.execute(f"SELECT count(*) FROM {VISIBLE} {extra}", params).fetchone()[0]
    rows = conn.execute(
        f"""SELECT c.id,c.item_id,c.front,c.back,c.due,c.days,c.paused,c.version,
                   i.title,i.track,i.name,i.url,i.route_title,i.topic
                   FROM {VISIBLE} {extra}
                   ORDER BY c.paused,c.due,c.created,c.id LIMIT ? OFFSET ?""",
        [*params, size, start],
    )
    data = [{**dict(row), "intervals": intervals(row["days"])} for row in rows]
    return {
        "cards": data,
        "total": total,
        "offset": start,
        "counts": counts(conn),
        "now": now,
    }

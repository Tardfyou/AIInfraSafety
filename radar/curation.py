"""Site-owner edits on top of the versioned reading catalog.

Every write rematerializes the edition and its history in a single transaction.
A change never replaces the reader's saved state, notes, cards or source records.
"""

from __future__ import annotations

import json
import secrets
import time
from copy import deepcopy

from flask import Blueprint, current_app, g, jsonify, request

from . import catalog, db, references
from .config import localday
from .items import CONTROL, identity

api = Blueprint("curation", __name__, url_prefix="/api/curation")
HISTORY = 80
STAGES = (1, 2, 3)
PAPER_LIMITS = {
    "name": 100,
    "title": 700,
    "zh": 260,
    "method": 120,
    "guide": 2400,
    "question": 600,
    "venue": 140,
    "publication_title": 700,
}
ROUTE_LIMITS = {
    "title": 60,
    "question": 500,
    "sequence": 2000,
    "current": 2000,
    "exercise": 1000,
}


class Conflict(Exception):
    pass


class Duplicate(Exception):
    def __init__(self, message, pid, topic, removed=False):
        super().__init__(message)
        self.details = {"id": pid, "topic": topic, "removed": removed}


def allowed():
    # Login only sets g.device after matching the configured numeric owner.
    return "accounts" in current_app.extensions and bool(g.get("device"))


@api.before_request
def owner_only():
    if not allowed():
        return jsonify(error="只有已登录的站点所有者可以管理精选"), 403


def text(raw, label, limit, optional=False):
    if not isinstance(raw, str) or CONTROL.search(raw):
        raise ValueError(f"{label}格式无效")
    value = " ".join(raw.split())
    if not optional and not value:
        raise ValueError(f"请填写{label}")
    if len(value) > limit:
        raise ValueError(f"{label}最多 {limit} 字")
    return value


def names(value):
    if not isinstance(value, list) or not 1 <= len(value) <= 250:
        raise ValueError("请核对作者列表，最多 250 人")
    result = [text(v, "作者姓名", 200) for v in value]
    if sum(map(len, result)) > 6000:
        raise ValueError("作者列表过长")
    return result


def link(raw):
    url = references.normalize_url(raw)
    if not url or "{" in url or "}" in url:
        raise ValueError("请填写有效的原文网址、DOI 或 arXiv 编号")
    return url


def canonical(url):
    return identity(references.normalize_url(url) or url)


def links(p):
    return {canonical(p[k]) for k in ("url", "publication") if p.get(k)}


def paper_fields(raw):
    if not isinstance(raw, dict) or set(raw) - PAPER_LIMITS.keys() - {
        "year",
        "authors",
        "url",
        "publication",
        "publication_authors",
    }:
        raise ValueError("论文参数有误")
    labels = [
        "简称",
        "原始题名",
        "中文标题",
        "研究方法",
        "推荐理由",
        "阅读问题",
        "发表来源",
        "正式题名",
    ]
    p = {
        k: text(raw.get(k, ""), label, limit, k in {"zh", "publication_title"})
        for (k, limit), label in zip(PAPER_LIMITS.items(), labels, strict=True)
    }
    year = raw.get("year")
    if type(year) is not int or not 1900 <= year <= int(localday()[:4]):
        raise ValueError("请填写 1900 年至今年之间的发表年份")
    p.update(year=year, url=link(raw.get("url")), authors=names(raw.get("authors")))
    if raw.get("publication"):
        p["publication"] = link(raw["publication"])
    if not p["publication_title"]:
        del p["publication_title"]
    if raw.get("publication_authors"):
        p["publication_authors"] = names(raw["publication_authors"])
    return p


def route(routes, key):
    if not isinstance(key, str) or key not in routes:
        raise ValueError("找不到这条路线")
    return routes[key]


def slot(body, limit, default):
    place = body.get("position", default)
    if type(place) is not int or place < 1 or place > limit + 1:
        raise ValueError(f"请选择 1 到 {limit + 1} 之间的位置")
    return place


def paper_at(papers, key, *, removed=False):
    if (
        not isinstance(key, str)
        or key not in papers
        or bool(papers[key].get("removed")) != removed
    ):
        raise ValueError("论文状态已变化，请刷新后再操作")
    return papers[key]


def check_unique(papers, paper, skip=None):
    candidates = links(paper)
    tit = references.title_id(paper["title"])
    for pid, existing in papers.items():
        if pid == skip:
            continue
        same_title = len(tit) >= 18 and tit == references.title_id(existing["title"])
        if candidates.intersection(links(existing)) or same_title:
            removed = bool(existing.get("removed"))
            message = (
                "这篇论文已移出，可在回收站恢复"
                if removed
                else "这篇论文已收录，可直接编辑或移动到其他路线"
            )
            raise Duplicate(message, pid, existing["topic"], removed)


def match_source(conn, paper):
    """Reuse the exact live or imported item and keep all of its reading state."""
    by_link, _ = references.index(conn)
    key = by_link.get(canonical(paper["url"]))
    if not key and paper.get("publication"):
        key = by_link.get(canonical(paper["publication"]))
    pid = key["id"] if key else identity(paper["url"])
    saved = conn.execute(
        "SELECT kind,url,seen,hidden_at FROM personal WHERE id=?", (pid,)
    ).fetchone()
    if saved:
        if saved["kind"] != "paper":
            raise ValueError("此链接对应非论文条目，请核对原文地址")
        if saved["hidden_at"]:
            raise ValueError("该论文已隐藏，请先从已隐藏列表恢复")
        if canonical(saved["url"]) != canonical(paper["url"]):
            raise ValueError("正式链接已对应另一条题录，请从资料库选取并核对原文")
        if saved["seen"] < 0:
            paper["private"] = True
    return pid


def remove_from_route(changes, guide, ids):
    changes["orders"][guide["slug"]] = [i for i in guide["papers"] if i not in ids]


def save_paper(conn, changes, routes, papers, body):
    page = route(routes, body.get("topic"))
    topic = page["slug"]
    stage = body.get("stage")
    if type(stage) is not int or stage not in STAGES:
        raise ValueError("请选择学习阶段")
    p = paper_fields(body.get("paper"))
    pid = body.get("id")
    old = None
    if pid is not None:
        old = paper_at(papers, pid)
        if canonical(old["url"]) != canonical(p["url"]):
            raise ValueError("不能把已有阅读记录的原文改为另一篇，请另行添加")
        # Keep the canonical form used in the shipped catalog, including DOI case.
        p["url"] = old["url"]
        if old.get("private"):
            p["private"] = True
    check_unique(papers, p, pid)
    if not old:
        pid = match_source(conn, p)
        if pid in papers:
            raise ValueError("这篇论文已经收录")
    target = [i for i in page["papers"] if i != pid]
    position = page["papers"].index(pid) + 1 if pid in page["papers"] else len(target) + 1
    place = slot(body, len(target), position)
    if old and old["topic"] != topic:
        remove_from_route(changes, route(routes, old["topic"]), {pid})
    target.insert(place - 1, pid)
    changes["orders"][topic] = target
    changes["papers"][pid] = {**p, "id": pid, "topic": topic, "stage": stage}
    what = "添加" if not old else "移动" if old["topic"] != topic else "更新"
    return topic, what + "论文 · " + p["name"], pid


def remove(changes, routes, papers, body):
    ids = body.get("ids")
    if (
        not isinstance(ids, list)
        or not ids
        or not all(isinstance(i, str) for i in ids)
        or len(ids) != len(set(ids))
    ):
        raise ValueError("请选择要移出的论文")
    page = route(routes, body.get("topic"))
    if not set(ids) <= set(page["papers"]):
        raise ValueError("请选择当前路线中的论文")
    for pid in ids:
        changes["papers"][pid] = {
            **paper_at(papers, pid),
            "removed": int(time.time()),
            "last_position": page["papers"].index(pid) + 1,
        }
    remove_from_route(changes, page, set(ids))
    label = papers[ids[0]]["name"] if len(ids) == 1 else f"{page['title']} · {len(ids)} 篇"
    return page["slug"], "移出精选 · " + label, ""


def restore(conn, changes, routes, papers, body):
    pid = body.get("id")
    p = paper_at(papers, pid, removed=True).copy()
    check_unique(papers, p, pid)
    page = route(routes, body.get("topic", p["topic"]))
    if p.get("private"):
        imported = conn.execute(
            "SELECT item_id FROM imported WHERE account=reader_id() AND canonical=?",
            (canonical(p["url"]),),
        ).fetchone()
        if not imported:
            raise ValueError("对应的个人导入文献已删除，请先用原文链接重新导入")
        if imported["item_id"] != pid:
            changes["papers"].pop(pid)
            p["id"] = pid = imported["item_id"]
    p.pop("removed")
    order = page["papers"].copy()
    original = p.pop("last_position")
    place = slot(body, len(order), min(len(order) + 1, original))
    order.insert(place - 1, pid)
    p["topic"] = page["slug"]
    changes["orders"][page["slug"]] = order
    changes["papers"][pid] = p
    return page["slug"], "恢复论文 · " + p["name"], pid


def reorder(changes, routes, body):
    page = route(routes, body.get("topic"))
    ids = body.get("ids")
    if (
        not isinstance(ids, list)
        or not all(isinstance(i, str) for i in ids)
        or sorted(ids) != sorted(page["papers"])
    ):
        raise ValueError("顺序必须包含这条路线的全部论文，每篇仅一次")
    changes["orders"][page["slug"]] = ids
    return page["slug"], "调整顺序 · " + page["title"], ""


def save_route(changes, routes, body):
    raw = body.get("route")
    if not isinstance(raw, dict) or set(raw) - ROUTE_LIMITS.keys() - {
        "track",
        "group",
        "next_topics",
        "terms",
    }:
        raise ValueError("路线参数有误")
    existing = route(routes, body["topic"]) if "topic" in body else None
    slug = existing["slug"] if existing else "custom-" + secrets.token_hex(6)
    labels = ["路线名称", "研究问题", "学习顺序", "研究进展", "读后检验"]
    g = {
        k: text(raw.get(k, ""), label, limit)
        for (k, limit), label in zip(ROUTE_LIMITS.items(), labels, strict=True)
    }
    group = raw.get("group")
    track = raw.get("track")
    if not any(r["group"] == group and r["track"] == track for r in routes.values()):
        raise ValueError("请选择所属方向的有效分组")
    if any(r["title"] == g["title"] and r["slug"] != slug for r in routes.values()):
        raise ValueError("该路线名称已在使用")
    targets = raw.get("next_topics", [])
    terms = raw.get("terms", [])
    if not isinstance(terms, list) or len(terms) > 20:
        raise ValueError("最多填写 20 个匹配词")
    g["terms"] = list(dict.fromkeys(text(t, "匹配词", 80) for t in terms))
    if (
        not isinstance(targets, list)
        or len(targets) > 6
        or not all(isinstance(t, str) and t in routes and t != slug for t in targets)
        or len(set(targets)) != len(targets)
    ):
        raise ValueError("最多选择 6 条不重复的其他路线")
    changes["routes"][slug] = {
        **g,
        "track": track,
        "slug": slug,
        "group": group,
        "next_topics": targets,
    }
    return slug, ("编辑路线" if existing else "新建路线") + " · " + g["title"], ""


def version(conn):
    return conn.execute("SELECT coalesce(max(version),0) FROM catalog_history").fetchone()[0]


def inverse(before, after):
    return {
        k: {
            key: values.get(key)
            for key in values.keys() | after[k].keys()
            if values.get(key) != after[k].get(key)
        }
        for k, values in before.items()
    }


def undo(conn, changes, body, routes):
    target = body.get("before")
    if type(target) is not int or not 1 <= target <= version(conn):
        raise ValueError("请选择可撤销的版本")
    rows = conn.execute(
        """SELECT version,topic,label,previous FROM catalog_history
               WHERE version>=? ORDER BY version DESC""",
        (target,),
    ).fetchall()
    if not rows or rows[-1]["version"] != target:
        raise ValueError("该版本已超出可撤销范围")
    for row in rows:
        for kind, patch in json.loads(row["previous"]).items():
            for key, old in patch.items():
                if old is None:
                    changes[kind].pop(key, None)
                else:
                    changes[kind][key] = old
    # Keep references intact even when undoing the creation of a custom route.
    after, _ = catalog.resolve(changes)
    for slug in routes.keys() - after.keys():
        if conn.execute(
            """SELECT 1 FROM plans,json_each(plans.topics)
        WHERE value=? UNION ALL SELECT 1 FROM follows
        WHERE json_extract(filters,'$.topic')=? LIMIT 1""",
            (slug, slug),
        ).fetchone():
            raise ValueError("这条路线已用于计划或关注。请先解除关联，或只撤销最近的改动")
    label = f"撤销第 {target} 版起的 {len(rows)} 次修改"
    return rows[-1]["topic"], label, ""


def change(conn, body):
    if not isinstance(body, dict):
        raise ValueError("参数格式有误")
    if not conn.in_transaction:
        conn.execute("BEGIN IMMEDIATE")
    current = version(conn)
    if type(body.get("version")) is not int or body["version"] != current:
        raise Conflict()
    before = catalog.overrides(conn)
    changes = deepcopy(before)
    routes, papers = catalog.resolve(changes)
    action = body.get("action")
    if action == "paper":
        result = save_paper(conn, changes, routes, papers, body)
    elif action == "route":
        result = save_route(changes, routes, body)
    elif action == "order":
        result = reorder(changes, routes, body)
    elif action == "remove":
        result = remove(changes, routes, papers, body)
    elif action == "restore":
        result = restore(conn, changes, routes, papers, body)
    elif action == "undo":
        result = undo(conn, changes, body, routes)
    else:
        raise ValueError("不支持的管理操作")
    topic, label, pid = result
    if before == changes:
        return {"version": current, "topic": topic, "id": pid, "label": "内容没有变化"}
    edition = catalog.resolve(changes)
    db.put(
        conn,
        "catalog_overrides",
        json.dumps(changes, ensure_ascii=False, separators=(",", ":")),
    )
    catalog.install(conn, edition=edition)
    cursor = conn.execute(
        """INSERT INTO catalog_history(moment,action,label,topic,previous)
           VALUES(?,?,?,?,?)""",
        (
            int(time.time()),
            action,
            label,
            topic,
            json.dumps(inverse(before, changes), ensure_ascii=False),
        ),
    )
    new = cursor.lastrowid
    conn.execute("DELETE FROM catalog_history WHERE version<=?", (new - HISTORY,))
    return {
        "version": new,
        "topic": topic if topic in edition[0] else "",
        "id": pid,
        "label": label,
    }


def describe(conn, topic=""):
    if not conn.in_transaction:
        conn.execute("BEGIN")
    changes = catalog.overrides(conn)
    routes, papers = catalog.resolve(changes)
    live = {
        r["id"]: dict(r)
        for r in conn.execute("""SELECT id,read_at>0 done,hidden_at>0 hidden, seen>0 live,
            seen<0 imported FROM personal WHERE topic IS NOT NULL""")
    }
    ordered = sorted(routes.values(), key=lambda g: g["track"] != "infra")
    groups = [
        {
            "slug": g["slug"],
            "title": g["title"],
            "track": g["track"],
            "group": g["group"],
            "n": len(g["papers"]),
            "edited": g["slug"] in changes["routes"] or g["slug"] in changes["orders"],
        }
        for g in ordered
    ]
    selected = routes.get(topic) or routes.get("serving") or ordered[0]
    visible = [
        {
            **papers[pid],
            **live.get(pid, {}),
            "edited": pid in changes["papers"],
            "position": i,
        }
        for i, pid in enumerate(selected["papers"], 1)
    ]
    removed = sorted(
        (
            {
                k: p[k]
                for k in (
                    "id",
                    "topic",
                    "name",
                    "title",
                    "year",
                    "venue",
                    "removed",
                    "last_position",
                    "stage",
                    "url",
                )
            }
            for p in papers.values()
            if p.get("removed")
        ),
        key=lambda p: -p["removed"],
    )
    history = [
        dict(r)
        for r in conn.execute(
            "SELECT version,moment,action,label,topic FROM catalog_history ORDER BY version DESC"
        )
    ]
    return {
        "version": version(conn),
        "routes": groups,
        "current": {**selected, "papers": visible},
        "removed": removed,
        "history": history,
        "today": localday(),
    }


def candidates(conn, query, scope):
    if scope not in ("any", "live", "saved", "curated", "imported"):
        raise ValueError("不支持的题录范围")
    where = {
        "any": "1",
        "live": "i.seen>0",
        "saved": "i.saved_at>0",
        "curated": "i.topic IS NOT NULL",
        "imported": "i.seen<0",
    }[scope]
    key = references.normalize_url(query)
    wanted = canonical(key) if key else None
    terms = query.strip().casefold().split()
    rows = conn.execute(f"""SELECT i.id,i.title,i.original,i.authors,i.url,i.source,i.day,i.precision,i.track,
             i.name,i.method,i.venue,i.year,i.topic,i.route_title,i.publication,i.curated_original,i.curated_title,
             i.seen,i.saved_at>0 saved, coalesce(t.zh_title,'') zh
        FROM personal i LEFT JOIN translations t ON t.item_id=i.id AND t.source_title=i.title
        WHERE i.kind='paper' AND i.hidden_at=0 AND ({where})
        ORDER BY (i.topic IS NULL) DESC, i.saved_at DESC, i.published DESC,i.id""")
    found = []
    for r in rows:
        if wanted:
            if wanted not in links(dict(r)):
                continue
        elif terms:
            words = " ".join(str(s) for s in r if s).casefold()
            if not all(t in words for t in terms):
                continue
        year = (
            int(r["day"][:4])
            if r["precision"] != "added" and r["day"][:4].isdigit()
            else None
        )
        found.append(
            {
                "id": r["id"],
                "title": r["curated_original"] or r["original"] or r["title"],
                "zh": r["curated_title"] or r["zh"] or (r["title"] if r["original"] else ""),
                "url": r["url"],
                "name": r["name"],
                "topic": r["topic"],
                "route_title": r["route_title"],
                "track": r["track"],
                "year": r["year"] or year,
                "venue": r["venue"] or ("arXiv" if "arxiv.org/" in r["url"] else r["source"]),
                "authors": r["authors"],
                "saved": bool(r["saved"]),
                "private": r["seen"] < 0,
            }
        )
        if len(found) == 30:
            break
    return found


@api.get("")
def page():
    with db.session() as conn:
        return jsonify(describe(conn, request.args.get("topic", "")))


@api.get("/search")
def search():
    with db.session() as conn:
        return jsonify(
            items=candidates(
                conn, request.args.get("q", "")[:1000], request.args.get("scope", "any")
            )
        )


@api.post("")
def publish():
    try:
        with db.session() as conn:
            return jsonify(change(conn, request.get_json()))
    except Conflict:
        return jsonify(
            error="另一台设备已更新精选，请载入最新版本后核对并重试", code="edition_conflict"
        ), 409
    except Duplicate as exc:
        return jsonify(error=str(exc), code="duplicate_paper", duplicate=exc.details), 409

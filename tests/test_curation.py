"""Local editing, persistence and changes to the reading experience."""

import json
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import (
    catalog,
    curation,
    db,
    following,
    library,
    plans,
    references,
    review,
    shelf,
    study,
    subjects,
    web,
)
from radar.config import localday
from radar.items import Item, identity

EXAMPLE = {
    "title": "An illustrative reading example for the catalog",
    "zh": "示例题录",
    "name": "Sample",
    "url": "https://example.org/fictional-work",
    "authors": ["A. Reader", "B. Reader"],
    "venue": "Example",
    "year": 2024,
    "method": "测量",
    "guide": "阅读实验设计和评测指标。",
    "question": "评价指标与资源预算有何关系？",
}


class Editions(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        data = patch.object(db, "DATA", Path(root.name))
        data.start()
        self.addCleanup(data.stop)
        db.init(include_guides=True)
        self.v = 0

    def send(self, action, **kwargs):
        with db.session() as c:
            result = curation.change(c, dict(version=self.v, action=action, **kwargs))
        self.v = result["version"]
        return result

    def add(self, paper=None, **kw):
        return self.send(
            "paper", **{"paper": paper or EXAMPLE, "stage": 2, "topic": "kv", **kw}
        )["id"]

    def page(self, slug="kv"):
        with db.session() as c:
            return curation.describe(c, slug)

    def ids(self, slug="kv"):
        return [p["id"] for p in self.page(slug)["current"]["papers"]]

    def test_permission_when_identity_not_configured(self):
        client = web.create_app().test_client()
        self.assertFalse(client.get("/api/status").json["can_curate"])
        self.assertEqual(client.get("/api/curation").status_code, 403)
        self.assertEqual(client.get("/api/curation/search?q=infra").status_code, 403)
        self.assertEqual(
            client.post(
                "/api/curation",
                headers={"X-Reader": "local"},
                json={"action": "order", "version": 0},
            ).status_code,
            403,
        )

    def test_full_plan_and_citations_follow_ninth_paper(self):
        with db.session() as c:
            key = plans.save(
                c, "POST", None, {"title": "示例", "depth": 8, "topics": ["kv"]}
            )["id"]
        pid = self.add()
        self.assertEqual(self.ids()[-1], pid)
        with db.session() as c:
            self.assertEqual(plans.active(c)["n"], 9)
            self.assertEqual(len(plans.plan_items(c, key)[1]), 9)
            self.assertEqual(references.citations(c, {"plan": key}).count("  author = "), 9)
            self.assertEqual(references.citations(c, {}).count("  title = "), 641)
            self.assertEqual(library.detail(c, pid)["position"], 9)
            self.assertEqual(library.overview(c)["counts"]["total"], 0)
            self.assertEqual(
                library.listing(c, {"catalog": "curated", "q": "示例题录"})["total"], 1
            )
        self.send("remove", topic="kv", ids=[pid])
        with db.session() as c:
            self.assertEqual(plans.active(c)["n"], 8)
            self.assertEqual(references.citations(c, {"plan": key}).count("  author = "), 8)
        self.send("restore", id=pid)
        self.assertEqual(self.ids()[-1], pid)

    def test_edit_move_and_preserve_reader_state(self):
        pid = self.add(position=1)
        with db.session() as c:
            folder = shelf.folder(c, "POST", {"name": "reading"})["id"]
            shelf.edit(
                c,
                pid,
                {
                    "folders": [folder],
                    "archived": True,
                    "note": "reader only",
                    "labels": ["重点"],
                },
            )
            review.change(c, None, {"item": pid, "front": "提示", "back": "卡片"}, "POST")
            study.compare(c, pid, True)
        self.add(
            {**EXAMPLE, "zh": "新标题", "question": "新问题？"},
            topic="agency",
            id=pid,
            stage=3,
            position=3,
        )
        self.assertEqual(self.ids("agency")[2], pid)
        self.assertEqual(len(self.ids()), 8)
        other = self.ids("agency")[1]
        self.send("remove", topic="agency", ids=[other, pid])
        db.init(include_guides=True)
        self.assertEqual(len(self.ids("agency")), 7)
        with db.session() as c:
            d = library.detail(c, pid)
            self.assertIsNone(d["topic"])
            self.assertTrue(d["saved_at"] and d["read_at"] and d["archived_at"])
            self.assertEqual(d["labels"], ["重点"])
            self.assertEqual(d["note"], "reader only")
            self.assertEqual(d["folders"], [folder])
            self.assertTrue(d["comparing"] and d["cards"])
            self.assertFalse(c.execute("PRAGMA foreign_key_check").fetchall())
        self.send("restore", id=other)
        self.send("restore", id=pid)
        with db.session() as c:
            d = library.detail(c, pid)
            self.assertEqual(d["track"], "agent")
            self.assertEqual(d["question"], "新问题？")
            self.assertEqual(d["stage"], 3)
            self.assertTrue(d["read_at"] and d["folders"])
        self.assertNotIn("reader only", json.dumps(self.page("agency")))

    def test_order_history_undo_and_update_from_builtin(self):
        ordered = self.ids()
        self.send("order", topic="kv", ids=ordered[::-1])
        self.send("remove", topic="kv", ids=[ordered[1]])
        with db.session() as c:
            db.put(c, "guide_version", "outdated")
        db.init(include_guides=True)
        self.assertEqual(self.ids(), [i for i in ordered[::-1] if i != ordered[1]])
        self.send("undo", before=2)
        self.assertEqual(self.ids(), ordered[::-1])
        self.send("undo", before=1)
        self.assertEqual(self.ids(), ordered)
        self.send("undo", before=4)
        self.assertEqual(self.ids(), ordered[::-1])
        self.assertEqual(self.page()["history"][0]["version"], 5)

    def test_validation_conflict_and_rollback(self):
        for changes in [
            {"url": "no link"},
            {"title": 1},
            {"authors": []},
            {"method": " "},
            {"year": 999999},
            {"publication": "invalid"},
        ]:
            with self.assertRaises(ValueError):
                self.add({**EXAMPLE, **changes})
        with self.assertRaises(ValueError):
            self.send("order", topic="kv", ids=self.ids()[:-1])
        original = self.ids()
        with (
            patch.object(catalog, "install", side_effect=ValueError("interrupted")),
            self.assertRaises(ValueError),
        ):
            self.add()
        self.assertEqual(self.ids(), original)
        self.assertEqual(self.page()["version"], 0)
        self.add()
        with db.session() as c, self.assertRaises(curation.Conflict):
            curation.change(
                c, {"action": "remove", "version": 0, "topic": "kv", "ids": original[:1]}
            )
        self.assertEqual(len(self.ids()), 9)
        self.assertEqual(self.page()["version"], 1)

    def test_duplicate_ids_and_versions(self):
        pid = self.add(
            {**EXAMPLE, "url": "arXiv:0000.12345v2", "publication": "10.1234/sample"}
        )
        for url in ("https://arxiv.org/pdf/0000.12345.pdf", "doi:10.1234/SAMPLE"):
            with self.assertRaises(curation.Duplicate) as err:
                self.add({**EXAMPLE, "title": "核对地址", "url": url})
            self.assertEqual(err.exception.details["id"], pid)
        self.send("remove", topic="kv", ids=[pid])
        with self.assertRaises(curation.Duplicate) as err:
            self.add()
        self.assertTrue(err.exception.details["removed"])

    def test_live_paper_curated_text_never_replaces_source(self):
        item = Item(
            "Source title", EXAMPLE["url"], "Source", localday(), kind="paper", track="infra"
        )
        self.assertTrue(item.normalize())
        with db.session() as c:
            db.store(c, item, "example", int(time.time()))
            shelf.edit(c, item.id, {"note": "not part of the guide"})
            self.assertEqual(curation.candidates(c, "source title", "live")[0]["id"], item.id)
        pid = self.add()
        self.assertEqual(pid, item.id)
        with db.session() as c:
            self.assertEqual(
                library.listing(c, {"catalog": "live"})["items"][0]["title"], item.title
            )
            self.assertIn("示例题录", library.detail(c, pid)["title"])
            self.assertEqual(library.detail(c, pid)["note"], "not part of the guide")
            self.assertEqual(
                library.listing(c, {"catalog": "curated", "q": "示例题录"})["total"], 1
            )
        self.send("remove", topic="kv", ids=[pid])
        with db.session() as c:
            self.assertEqual(library.detail(c, pid)["title"], item.title)

    def test_import_remains_private(self):
        with db.session() as c:
            row = references.batch(
                c, {"entries": [{**EXAMPLE, "authors": "A. Reader"}], "commit": True}
            )["entries"][0]
        self.assertEqual(row["id"], self.add())
        with db.session("other-reader") as c:
            self.assertIsNone(library.detail(c, row["id"]))
        with db.session() as c:
            self.assertEqual(library.listing(c, {"catalog": "curated"}, False)["total"], 640)
            with self.assertRaises(ValueError):
                references.remove(c, row["id"])
        self.send("remove", topic="kv", ids=[row["id"]])
        with db.session() as c:
            self.assertTrue(references.remove(c, row["id"]))
        with self.assertRaises(ValueError):
            self.send("restore", id=row["id"])
        self.assertEqual(self.page()["version"], 2)
        with db.session() as c:
            new = references.batch(
                c, {"entries": [{**EXAMPLE, "authors": "A. Reader"}], "commit": True}
            )["entries"][0]
        self.send("restore", id=row["id"])
        self.assertIn(new["id"], self.ids())
        self.assertNotIn(row["id"], self.ids())

    def test_new_route_matches_recent_and_followed_papers_by_literal_keyword(self):
        prototype = self.page()["current"]
        raw = {k: prototype[k] for k in [*curation.ROUTE_LIMITS, "track", "group"]}
        raw.update(title="新建方向", terms=["ZZ+AI", "CJK 示例"])
        slug = self.send("route", route=raw)["topic"]
        self.add(topic=slug)
        with db.session() as c:
            following.create(c, {"topic": slug})
            for idx, title in enumerate(
                ("zz+ai study", "ZZZai study", "CJK 示例文献", " unrelated ")
            ):
                item = Item(
                    title,
                    "https://example.org/follow-" + str(idx),
                    "Source",
                    localday(),
                    kind="paper",
                    track="infra",
                )
                self.assertTrue(item.normalize())
                db.store(c, item, "example", int(time.time()))
            self.assertEqual(len(subjects.recent(c, slug, "infra")), 2)
            self.assertEqual(following.inbox(c)["total"], 2)
        self.send("route", topic=slug, route={**raw, "title": "新名称"})
        with db.session() as c:
            self.assertEqual(following.rules(c)[0]["label"], "新名称")
        with self.assertRaises(ValueError):
            self.send("route", topic=slug, route={**raw, "terms": [""]})

    def test_route_and_links(self):
        prototype = self.page()["current"]
        raw = {
            k: prototype[k] for k in [*curation.ROUTE_LIMITS, "track", "group", "next_topics"]
        }
        raw.update(title="新路线", next_topics=["kv", "serving"])
        slug = self.send("route", route=raw)["topic"]
        self.assertFalse(self.ids(slug))
        self.add(topic=slug)
        self.send("route", topic=slug, route={**raw, "title": "新名称"})
        with db.session() as c:
            selected = next(g for g in catalog.index(c) if g["slug"] == slug)
            self.assertEqual(selected["title"], "新名称")
            self.assertEqual(selected["next_topics"], ["kv", "serving"])
            self.assertEqual(selected["next"]["id"], identity(EXAMPLE["url"]))
            plans.save(c, "POST", None, {"title": "阅读", "topics": [slug], "depth": 8})
        with self.assertRaises(ValueError):
            self.send("route", topic=slug, route={**raw, "next_topics": [slug]})
        with self.assertRaises(ValueError):
            self.send("undo", before=1)

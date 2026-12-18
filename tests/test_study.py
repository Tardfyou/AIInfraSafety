"""Research desk tests use disposable catalogs and synthetic reader IDs."""

import csv
import io
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import db, following, library, references, review, shelf, study, translate
from radar.config import localday
from radar.items import Item
from radar.web import create_app

HEADERS = {"Origin": "http://localhost", "X-Reader": "local"}


class Workspace(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        p = patch.object(db, "DATA", Path(folder.name))
        p.start()
        self.addCleanup(p.stop)
        db.init(include_guides=True)
        self.client = create_app().test_client()
        self.papers = self.client.get("/api/items?topic=kv&sort=path").json["items"]
        self.key = self.papers[0]["id"]
        self.link = "/api/items/" + self.key
        self.card = {"item": self.key, "front": "复习题甲", "back": "答案甲"}
        self.entry = {
            "title": "Private Study Paper with a Memorable Title",
            "url": "arXiv:2601.99999v2",
            "authors": "First Author · Second Author",
            "year": 2025,
            "track": "agent",
        }

    def submit(self, path, body, code=200, method="POST"):
        resp = self.client.open("/api/" + path, method=method, headers=HEADERS, json=body)
        self.assertEqual(resp.status_code, code, (path, resp.get_data(as_text=True)[:300]))
        return resp.json

    def edit(self, code=200, **kw):
        return self.submit("items/" + self.key, kw, code, "PATCH")

    def add(self, num, when, title="Shared KV Cache across tenants"):
        data = Item(
            title,
            "https://example.org/" + str(num),
            "Test",
            localday(),
            track="infra",
            kind="paper",
            authors="Ada Test",
        )
        self.assertTrue(data.normalize())
        with db.session() as c:
            db.store(c, data, "synthetic", when)
        return data.id

    def test_tracking_and_recap(self):
        self.submit("goal", {"goal": -1}, 400, "PATCH")
        self.submit("goal", {"goal": 4}, method="PATCH")
        first = self.edit(read=True, note="读后感", pinned=True, labels=["必读", "Z", "z"])
        self.assertEqual(first["labels"], ["必读", "Z"])
        self.assertEqual(self.client.get("/api/items?label=z").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?shelf=pinned").json["total"], 1)
        self.assertEqual(self.client.get("/api/shelf").json["labels"][0]["n"], 1)
        self.edit(archived=True)
        desk = self.client.get("/api/desk").json
        self.assertEqual(desk["progress"]["goal"], 4)
        self.assertEqual(desk["progress"]["week"], 1)
        self.assertEqual(desk["days"][-1]["papers"], 1)
        self.assertEqual(desk["paths"][0]["next"]["id"], self.papers[1]["id"])
        self.assertIn(
            "读后感",
            self.client.get("/api/notebook.md?week=" + desk["progress"]["first"]).text,
        )
        self.assertIn("必读", self.client.get("/api/notebook.md?shelf=archive").text)
        self.assertEqual(
            self.client.get("/api/items?finished=" + localday()).json["total"], 1
        )
        self.edit(read=False)
        self.assertEqual(self.client.get("/api/desk").json["progress"]["week"], 0)
        self.edit(400, labels=["a", "x" * 30])
        self.edit(400, pinned=1)

    def test_note_concurrency_and_restore(self):
        item = self.edit(note="第一版", revision=0)
        self.assertEqual(item["revision"], 1)
        again = self.edit(note="第一版", revision=0)
        self.assertEqual(again["revision"], 1)
        self.edit(note="第二版", revision=1)
        self.assertEqual(
            self.edit(409, note="冲突", saved=True, revision=1)["code"], "note_conflict"
        )
        item = self.client.get(self.link).json
        self.assertEqual(item["note"], "第二版")
        self.assertFalse(item["saved_at"])
        for i in range(20):
            self.edit(note=f"第 {i} 版")
        path = "history/" + self.key
        rows = self.client.get("/api/" + path).json["history"]
        self.assertEqual(len(rows), 12)
        self.assertEqual(rows[0]["note"], "第 18 版")
        self.assertEqual(self.submit(path, {}, method="DELETE")["history"], [])
        self.assertEqual(self.client.get(self.link).json["note"], "第 19 版")

    def test_search(self):
        self.add(1, int(time.time()))
        for q, expected in [
            ('kvcache author:"Ada Test"', 1),
            ("KV缓存 -author:Ada", 0),
            ('标题:"Shared KV" -year:1999', 1),
            ('"Shared KV Cache" -tenants', 0),
            ("“Shared KV”", 1),
            ("source:random", 0),
        ]:
            r = self.client.get("/api/items", query_string={"q": q, "catalog": "live"})
            self.assertEqual(r.json["total"], expected, q)
        self.edit(note="SynthNote", labels=["我的标记甲"])
        self.assertEqual(self.client.get("/api/items?q=note:SynthNote").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?q=tag:我的标记甲").json["total"], 1)
        q = self.papers[0]["url"]
        self.assertEqual(
            self.client.get("/api/items", query_string={"q": q}).json["items"][0]["id"],
            self.key,
        )
        self.assertIn("GQA", self.client.get("/api/items?q=GQA").json["items"][0]["title"])

    def test_search_highlights_and_private_sharing(self):
        self.add(2, int(time.time()), "Storage and average latency in shared models")
        self.add(3, int(time.time()), "Secure RAG storage")
        found = self.client.get("/api/items?q=rag&catalog=live").json
        self.assertEqual(found["total"], 1)
        self.assertEqual(found["items"][0]["hits"][0]["match"], "RAG")
        before = self.client.get("/api/status").json["reader_revision"]
        self.edit(note="笔记内容用于测试搜索片段")
        after = self.client.get("/api/status").json["reader_revision"]
        self.assertNotEqual(before, after)
        hit = self.client.get("/api/items?q=note:测试搜索").json["items"][0]["hits"][0]
        self.assertEqual((hit["label"], hit["match"]), ("笔记", "测试搜索"))
        with db.session() as c:
            rows = library.listing(c, {"q": "RAG"}, private=False)["items"]
            self.assertTrue(rows)
            self.assertTrue(all("hits" not in r for r in rows))
        self.assertNotIn("笔记内容", self.client.get("/feed.xml?q=RAG").text)

    def test_conference_version_and_preprint_both_find_the_same_record(self):
        def first(q):
            return self.client.get("/api/items", query_string={"q": q}).json["items"][0]

        preprint = first('title:"A Compiler Infrastructure for the End of Moore"')
        published = first(
            'title:"Scaling Compiler Infrastructure for Domain Specific Computation"'
        )
        self.assertEqual(preprint["id"], published["id"])
        self.assertEqual(published["hits"][0]["label"], "出版题名")
        citation = self.client.get("/api/citations.bib?id=" + preprint["id"]).text
        self.assertIn(published["publication_title"], citation)
        tool = first('author:"Eric Hambro" title:Toolformer')
        self.assertIn("Eric Hambro", tool["publication_authors"])
        self.assertNotIn("Eric Hambro", tool["authors"])
        self.assertIn(
            "Eric Hambro", self.client.get("/api/citations.bib?id=" + tool["id"]).text
        )

    def test_follow_separate_from_read_and_race(self):
        now = int(time.time()) - 360
        self.add(1, now)
        follow = self.submit("following", {"topic": "kv"})["id"]
        self.assertEqual(follow, self.submit("following", {"topic": "kv"})["id"])
        author = self.submit("following", {"q": "author:Ada", "kind": "paper"})["id"]
        self.submit("following", {"topic": "xyz"}, 400)
        self.submit("following", {"q": "note:secret"}, 400)
        self.submit("following", {"account": "something"}, 400)
        path = "/api/following"
        self.assertEqual(self.client.get(path).json["new"], 0)
        new = self.add(2, now + 10)
        data = self.client.get(path).json
        self.assertEqual(data["new"], 1)
        self.assertEqual(data["total"], 2)
        self.assertEqual(set(data["items"][0]["matches"]), {author, follow})
        self.assertEqual(self.client.get("/api/overview").json["workspace"]["new"], 1)
        self.add(3, now + 20)
        self.submit("following/ack", {"ids": [follow, author], "until": data["until"]})
        self.assertEqual(self.client.get(path + "?new=1").json["total"], 1)
        self.assertEqual(self.client.get("/api/items/" + new).json["read_at"], 0)
        self.submit("following/" + author, {}, method="DELETE")
        self.submit("items/" + new, {"hidden": True}, method="PATCH")
        self.assertEqual(self.client.get(path).json["total"], 2)
        self.assertEqual(len(self.client.get(path).json["follows"]), 1)

    def test_reviews(self):
        self.submit("cards", {**self.card, "front": ""}, 400)
        created = self.submit("cards", self.card)
        self.assertEqual(created, self.submit("cards", self.card))
        self.assertEqual(self.client.get("/api/overview").json["workspace"]["due"], 1)
        self.assertFalse(self.client.get(self.link).json["read_at"])
        path = "cards/" + created["id"]
        answer = path + "/review"
        data = self.submit(answer, {"version": 1, "rating": "good"})
        self.assertEqual(data["days"], 3)
        self.submit(answer, {"version": 1, "rating": "again"}, 409)
        self.assertEqual(self.client.get("/api/review").json["total"], 0)
        self.assertEqual(self.client.get("/api/desk").json["progress"]["reviews"], 1)
        self.submit(answer, {"version": 2, "rating": "undo"})
        self.assertEqual(self.client.get("/api/review").json["counts"]["today"], 0)
        again = self.submit(answer, {"version": 3, "rating": "again"})
        self.assertAlmostEqual(again["due"] - int(time.time()), 600, delta=2)
        self.submit(path, {"version": 4, "paused": True}, method="PATCH")
        self.assertEqual(self.client.get("/api/review?mode=paused").json["total"], 1)
        self.submit(path, {"version": 5, "front": "新版", "back": "新答案"}, method="PATCH")
        self.assertEqual(self.client.get(self.link).json["cards"][0]["front"], "新版")
        self.submit(path, {"version": 6}, method="DELETE")
        self.assertEqual(self.client.get("/api/review?mode=all").json["total"], 0)

    def test_channel_specific_follow(self):
        now = int(time.time()) - 50
        key = self.add(1, now)
        self.submit("following", {"channel": "not-a-source"}, 400)
        fid = self.submit("following", {"channel": "arxiv-se"})["id"]
        path = "/api/following?follow=" + fid
        self.assertEqual(self.client.get(path).json["total"], 0)
        with db.session() as c:
            c.execute("INSERT INTO channels VALUES(?,?)", (key, "arxiv-se"))
            c.execute("INSERT INTO channels VALUES(?,?)", (key, "arxiv-cl"))
        self.submit("following", {"channel": "arxiv-cl"})
        self.assertEqual(self.client.get(path).json["total"], 1)
        data = self.client.get("/api/following").json
        self.assertEqual(data["total"], 1)
        self.assertEqual(len(data["items"][0]["matches"]), 2)
        self.assertEqual(data["new"], 0)

    def test_export_review_to_anki(self):
        self.edit(note="笔记原文不导出", labels=["实验 1"])
        item = self.submit(
            "cards", {**self.card, "front": "选择\t候选", "back": '换行\n<特殊字符> "确认"'}
        )
        result = self.client.get("/api/cards.tsv")
        self.assertIn("attachment", result.headers["Content-Disposition"])
        self.assertNotIn("笔记原文不导出", result.text)
        self.assertNotIn("<特殊字符>", result.text)
        data = list(csv.reader(io.StringIO(result.text), delimiter="\t"))
        self.assertEqual(len(data), 5)
        self.assertEqual(len(data[-1]), 3)
        self.assertIn("&lt;特殊字符&gt;", data[-1][1])
        self.assertIn("实验_1", data[-1][2])
        self.assertIn(self.papers[0]["url"], data[-1][1])
        self.submit("cards/" + item["id"], {"version": 1, "paused": True}, method="PATCH")
        self.assertNotIn("候选", self.client.get("/api/cards.tsv").text)

    def test_compare_and_exports(self):
        for i, item in enumerate(self.papers[:5]):
            self.submit(
                "comparison",
                {"id": item["id"], "selected": True},
                400 if i == 4 else 200,
                "PATCH",
            )
        self.assertEqual(len(self.client.get("/api/comparison").json["items"]), 4)
        self.edit(note="我的比较")
        self.assertIn("我的比较", self.client.get("/api/notebook.md?compare=1").text)
        bib = self.client.get("/api/citations.bib?compare=1").text
        self.assertEqual(bib.count("  title = "), 4)
        self.assertNotIn("我的比较", bib)
        self.edit(hidden=True)
        self.assertEqual(len(self.client.get("/api/comparison").json["items"]), 3)
        self.assertEqual(len(self.client.get("/api/reading.json").json["comparison"]), 3)

    def test_bulk_undo_avoids_clobbering_changes(self):
        ids = [paper["id"] for paper in self.papers[:3]]
        folder = self.submit("folders", {"name": "测试"})["id"]
        prior = self.edit(queued=True, note="保留", folders=[folder], labels=["读书会"])
        result = self.submit("bulk", {"ids": ids, "action": "archived"})
        self.submit("items/" + ids[1], {"note": "后续编辑"}, method="PATCH")
        undo = {"action": "undo", "undo": result["undo"]}
        self.assertEqual(self.submit("bulk", undo), {"restored": 2, "skipped": 1})
        item = self.client.get(self.link).json
        for k in (
            "note",
            "queued_at",
            "read_at",
            "archived_at",
            "folders",
            "labels",
            "changed_at",
        ):
            self.assertEqual(item[k], prior[k], k)
        self.assertEqual(self.client.get("/api/items/" + ids[1]).json["note"], "后续编辑")
        self.assertTrue(self.submit("bulk", undo)["expired"])
        result = self.submit("bulk", {"ids": ids, "action": "label", "label": "第二个"})
        self.assertEqual(self.client.get(self.link).json["labels"], ["读书会", "第二个"])
        self.submit("bulk", {"action": "undo", "undo": result["undo"]})
        self.assertEqual(self.client.get(self.link).json["labels"], ["读书会"])

    def test_selection_to_new_folder_and_citations(self):
        selected = [p["id"] for p in self.papers[:4]]
        result = self.submit(
            "bulk", {"ids": selected, "action": "new-folder", "label": "快速精选"}
        )
        folder = result["folders"][0]
        self.assertEqual(folder["n"], 4)
        self.assertEqual(folder["name"], "快速精选")
        out = self.client.get(
            "/api/citations.bib",
            query_string={"ids": ",".join(selected[1:]), "scope": "papers"},
        )
        self.assertEqual(out.text.count("  title = "), 3)
        self.submit("bulk", {"action": "undo", "undo": result["undo"]})
        self.assertEqual(self.client.get("/api/shelf").json["folders"], [])
        self.assertFalse(self.client.get(self.link).json["saved_at"])

    def test_personal_reference_preview(self):
        entry = self.entry
        folder = self.submit("folders", {"name": "课程项目"})["id"]
        other = {"title": "paper", "url": self.papers[0]["url"]}
        rows = [
            entry,
            entry,
            other,
            {"title": "Bad link", "url": "invalid"},
            {"url": "10.1000/test", "title": "DOI paper"},
        ]
        batch = {"entries": rows, "folder": folder}
        result = self.submit("imports", batch)["entries"]
        self.assertEqual(
            [r["status"] for r in result], ["new", "duplicate", "exists", "invalid", "new"]
        )
        self.assertEqual(self.client.get("/api/items?shelf=imported").json["total"], 0)
        saved = self.submit("imports", {**batch, "commit": True})["entries"]
        key = saved[0]["id"]
        self.assertEqual(saved[2]["id"], self.key)
        self.assertEqual(self.client.get("/api/items?folder=" + folder).json["total"], 3)
        self.assertEqual(self.client.get("/api/items").json["total"], 0)
        self.assertEqual(self.client.get("/api/items?shelf=imported").json["total"], 2)
        self.assertEqual(
            self.client.get("/api/items/" + key).json["url"],
            "https://arxiv.org/abs/2601.99999",
        )
        self.assertIn(
            "eprint = {2601.99999}", self.client.get("/api/citations.bib?id=" + key).text
        )
        self.assertIn(
            "doi = {10.1000/test}",
            self.client.get("/api/citations.bib?shelf=imported&scope=papers").text,
        )
        self.assertEqual(self.submit("imports", batch)["entries"][0]["status"], "saved")
        self.assertNotIn(entry["title"], self.client.get("/feed.xml").text)
        self.assertIsNone(translate.next_item())
        self.assertFalse(self.submit("imports/" + self.key, {}, method="DELETE")["deleted"])
        self.assertTrue(self.submit("imports/" + key, {}, method="DELETE")["deleted"])
        self.assertEqual(self.client.get("/api/items/" + key).status_code, 404)

    def test_private_metadata_boundaries(self):
        with db.session("A") as c:
            shelf.edit(
                c, self.key, {"note": "自定义笔记", "labels": ["小组"], "pinned": True}
            )
            following.create(c, {"q": "private follow"})
            study.compare(c, self.key, True)
            card = review.change(c, None, self.card, "POST")
            imported = references.batch(c, {"entries": [self.entry], "commit": True})[
                "entries"
            ][0]["id"]
            rows = library.listing(c, {"catalog": "all", "q": "memorable"}, private=False)
            self.assertEqual(rows["items"], [])
            pub = library.listing(c, {"topic": "kv"}, private=False)
            self.assertTrue(all(not set(r).intersection(shelf.PRIVATE) for r in pub["items"]))
        with db.session("B") as c:
            self.assertEqual(library.detail(c, self.key)["labels"], [])
            self.assertIsNone(library.detail(c, imported))
            self.assertFalse(shelf.edit(c, imported, {"note": "b"}))
            self.assertFalse(references.remove(c, imported))
            self.assertEqual(review.counts(c)["total"], 0)
            self.assertEqual(following.rules(c), [])
            self.assertEqual(study.comparison(c), [])
            with self.assertRaises(ValueError):
                review.change(c, card["id"], {"version": 1}, "DELETE")

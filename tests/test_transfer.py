"""Merge a portable JSON file into a second, independently initialized library."""

import base64
import json
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import db, following, library, plans, references, review, shelf, study, transfer
from radar.config import localday
from radar.items import Item
from radar.web import create_app

URL = "/api/reading/transfer"
HEADERS = {"X-Reader": "local", "Origin": "http://localhost"}


class Transfer(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.client = create_app().test_client()
        with patch.object(db, "DATA", root / "earlier"):
            db.init(include_guides=True)
            with db.session() as c:
                self.pid = library.listing(c, {"topic": "kv", "sort": "path"})["items"][0][
                    "id"
                ]
                folder = shelf.folder(c, "POST", {"name": "会议收藏"})["id"]
                shelf.edit(
                    c,
                    self.pid,
                    {
                        "folders": [folder],
                        "note": "我的长备注" * 950,
                        "labels": ["精读"],
                        "archived": True,
                        "pinned": True,
                    },
                )
                row = review.change(
                    c, None, {"front": "复习", "back": "答案", "item": self.pid}, "POST"
                )
                review.grade(c, row["id"], {"version": 1, "rating": "good"})
                study.compare(c, self.pid, True)
                study.set_goal(c, 8)
                plans.save(
                    c,
                    "POST",
                    None,
                    {"topics": ["kv", "tooluse"], "title": "组会", "depth": 2},
                )
                following.create(c, {"topic": "kv"})
                article = Item(
                    "历史技术记录",
                    "https://example.org/missing",
                    "示例来源",
                    localday(),
                    kind="news",
                    track="agent",
                )
                assert article.normalize()
                db.store(c, article, "test", int(time.time()))
                shelf.edit(c, article.id, {"saved": True, "note": "一条动态"})
                references.batch(
                    c,
                    {
                        "entries": [
                            {
                                "url": "10.1000/example",
                                "title": "Synthetic Reference",
                                "authors": "A · B",
                                "year": 2023,
                            }
                        ],
                        "commit": True,
                    },
                )
            self.blob = self.client.get("/api/reading.json").data
        switch = patch.object(db, "DATA", root / "new")
        switch.start()
        self.addCleanup(switch.stop)
        db.init(include_guides=True)

    def post(self, action, code=200, **payload):
        r = self.client.post(URL, headers=HEADERS, json={"action": action, **payload})
        self.assertEqual(r.status_code, code, (r.text[:150], action))
        return r.json

    def upload(self, blob):
        key = self.post("begin", size=len(blob))["id"]
        for start in range(0, len(blob), 4000):
            self.post(
                "part",
                id=key,
                offset=start,
                part=base64.b64encode(blob[start : start + 4000]).decode(),
            )
        return key

    def test_merge_and_repeat(self):
        key = self.upload(self.blob)
        self.post("merge", 400, id=key)
        report = self.post("preview", id=key)["counts"]
        self.assertEqual(report["records"], 3)
        self.assertEqual(report["copies"], 2)
        self.assertEqual(report["notes"], 2)
        self.assertEqual(report["reviews"], 1)
        self.assertEqual(len(self.client.get("/api/reading.json").json["records"]), 0)
        self.assertEqual(report, self.post("merge", id=key)["counts"])
        self.post("merge", 400, id=key)
        with db.session() as c:
            item = library.detail(c, self.pid)
            self.assertEqual(item["labels"], ["精读"])
            self.assertTrue(item["pinned_at"] and item["archived_at"])
            self.assertEqual(len(item["folders"]), 1)
            self.assertEqual(len(item["note"]), 5 * 950)
            self.assertEqual(review.counts(c)["today"], 1)
            self.assertEqual(len(study.comparison(c)), 1)
            self.assertEqual(plans.active(c)["done"], 1)
            self.assertEqual(study.goal(c), 8)
            self.assertEqual(len(following.rules(c)), 1)
            self.assertEqual(library.listing(c, {"shelf": "imported"})["total"], 2)
            self.assertFalse(c.execute("PRAGMA foreign_key_check").fetchone())
        self.assertEqual(self.client.get("/api/items").json["total"], 0)
        self.assertNotIn("历史技术记录", self.client.get("/feed.xml").text)
        again = self.upload(self.blob)
        self.assertEqual(self.post("preview", id=again)["counts"]["kept"], 3)
        result = self.post("merge", id=again)["counts"]
        self.assertEqual(result.get("cards", 0), 0)
        self.assertEqual(len(self.client.get("/api/reading.json").json["reviews"]), 1)

    def test_concurrent_note_wins_and_invalid_rolls_back(self):
        bad = json.loads(self.blob)
        bad["records"][-1]["folders"] = ["a" * 20]
        key = self.upload(json.dumps(bad).encode())
        self.post("preview", 400, id=key)
        with db.session() as c:
            self.assertEqual(shelf.info(c)["folders"], [])
            self.assertEqual(shelf.info(c)["counts"]["imported"], 0)
        key = self.upload(self.blob)
        self.post("preview", id=key)
        with db.session() as c:
            shelf.edit(c, self.pid, {"note": "本站的新版本"})
            study.set_goal(c, 2)
        self.assertEqual(self.post("merge", id=key)["counts"]["kept"], 1)
        with db.session() as c:
            self.assertEqual(library.detail(c, self.pid)["note"], "本站的新版本")
            self.assertEqual(study.goal(c), 2)

    def test_chunks_bounds_and_reader(self):
        self.assertEqual(self.client.post(URL, json={}).status_code, 403)
        self.post("begin", 400, size=transfer.MAX_FILE + 1)
        key = self.post("begin", size=120)["id"]
        self.post("part", 400, id=key, offset=20, part="YWJj")
        self.post("part", 400, id=key, offset=0, part="???")
        self.post("preview", 400, id=key)
        self.post("cancel", id=key)
        self.post("part", 400, id=key, offset=0, part="YWJj")
        engine = transfer.Transfers()
        with db.session("first") as a:
            key = engine.call(a, {"action": "begin", "size": 200})["id"]
        with db.session("second") as b:
            with self.assertRaises(ValueError):
                engine.call(b, {"action": "part", "offset": 0, "part": "YWJj", "id": key})
        with (
            patch("radar.transfer.time.monotonic", return_value=time.monotonic() + 700),
            db.session("first") as c,
        ):
            with self.assertRaises(ValueError):
                engine.call(c, {"action": "part", "offset": 0, "part": "YWJj", "id": key})

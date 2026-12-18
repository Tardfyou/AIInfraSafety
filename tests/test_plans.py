"""Plans only store a sequence. Reading and folder state never get copied or reset."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import db, plans, shelf
from radar.web import create_app

HEADERS = {"Origin": "http://localhost", "X-Reader": "local"}


class StudyPlans(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        store = patch.object(db, "DATA", Path(tmp.name))
        store.start()
        self.addCleanup(store.stop)
        db.init(include_guides=True)
        self.client = create_app().test_client()
        self.sample = {"title": "验证推理服务", "topics": ["serving", "kv"], "depth": 2}

    def save(self, data, key="", method=None, code=200):
        path = "/api/plans" + ("/" + key if key else "")
        res = self.client.open(
            path, method=method or ("PATCH" if key else "POST"), headers=HEADERS, json=data
        )
        self.assertEqual(res.status_code, code, res.text)
        return res.json

    def test_templates_cover_catalog(self):
        data = self.client.get("/api/plans").json
        self.assertEqual(len(data["examples"]), 20)
        self.assertEqual(len(plans.BY_SLUG), len(data["examples"]))
        used = set()
        for p in data["examples"]:
            self.assertTrue(p["question"] and p["title"] and p["outcome"])
            self.assertEqual(len(p["topics"]) * 2, p["n"])
            self.assertEqual(len(set(p["topics"])), len(p["topics"]))
            used.update(p["topics"])
            detail = self.client.get("/api/plans?program=" + p["slug"] + "&depth=8").json[
                "detail"
            ]
            self.assertEqual(detail["n"], len(p["topics"]) * 8)
            self.assertEqual(detail["next"]["topic"], p["topics"][0])
        self.assertEqual(used, {p["slug"] for p in data["guides"]})
        self.assertEqual(self.client.get("/api/plans?depth=4").status_code, 400)

    def test_edit_reuse_and_portability(self):
        detail = self.client.get("/api/plans?program=serving").json["detail"]
        item = detail["next"]["id"]
        self.client.patch(
            "/api/items/" + item,
            json={"read": True, "note": "笔记随文献保存"},
            headers=HEADERS,
        )
        plan = self.save(self.sample)
        key = plan["id"]
        self.assertEqual(self.client.get("/api/desk").json["active_plan"]["done"], 1)
        active = self.client.get("/api/library").json["plan"]
        self.assertEqual(active["next"]["position"], 2)
        self.assertEqual(active["n"], 4)
        self.assertEqual(
            self.client.get("/api/plans").json["plans"][0]["topics"], ["serving", "kv"]
        )
        updated = self.save({"version": 1, "topics": ["kv", "serving"], "depth": 6}, key)
        current = self.client.get("/api/plans?plan=" + key).json["detail"]
        self.assertEqual(current["next"]["topic"], "kv")
        self.assertEqual(current["n"], 12)
        self.assertEqual(current["done"], 1)
        bib = self.client.get("/api/citations.bib?plan=" + key).text
        self.assertEqual(bib.count("  title = "), 12)
        self.assertNotIn("笔记随文献保存", bib)
        notes = self.client.get("/api/notebook.md?plan=" + key).text
        self.assertIn("笔记随文献保存", notes)
        self.assertIn("- [x]", notes)
        self.assertLess(notes.index("Multi-Query Attention"), notes.index("Clockwork"))
        backup = json.loads(self.client.get("/api/reading.json").text)
        self.assertEqual(backup["plans"][0]["topics"], ["kv", "serving"])
        self.save({"version": updated["version"]}, key, "DELETE")
        self.assertIsNone(self.client.get("/api/desk").json["active_plan"])
        paper = self.client.get("/api/items/" + item).json
        self.assertTrue(paper["read_at"])
        self.assertEqual(paper["note"], "笔记随文献保存")

    def test_activation_and_validation(self):
        for invalid in [
            {"depth": 4},
            {"depth": True},
            {"topics": []},
            {"topics": ["kv", "kv"]},
            {"topics": ["unknown"]},
            {"title": " "},
            {"account": "foreign"},
        ]:
            self.save({**self.sample, **invalid}, code=400)
        p1 = self.save(self.sample)
        p2 = self.save({**self.sample, "title": "第二个计划", "topics": ["runtime"]})
        rows = self.client.get("/api/plans").json["plans"]
        self.assertEqual([p["active"] for p in rows], [1, 0])
        self.assertEqual(rows[0]["id"], p2["id"])
        self.save({"version": p1["version"], "title": "旧页面"}, p1["id"], code=409)
        self.save({"version": 1, "active": False}, p2["id"])
        self.assertIsNone(self.client.get("/api/desk").json["active_plan"])
        self.save({"version": rows[1]["version"], "active": True}, p1["id"])
        self.assertEqual(self.client.get("/api/desk").json["active_plan"]["id"], p1["id"])

    def test_user_and_hidden_boundaries(self):
        with db.session("reader1") as c:
            p = plans.save(c, "POST", None, self.sample)
            card = plans.active(c)["next"]
            shelf.edit(c, card["id"], {"hidden": True})
            self.assertEqual(plans.active(c)["n"], 3)
            self.assertNotEqual(plans.active(c)["next"]["id"], card["id"])
        with db.session("reader2") as c:
            self.assertEqual(plans.listing(c), [])
            self.assertIsNone(plans.active(c))
            self.assertIsNone(plans.page(c, {"plan": p["id"]})["detail"])
            with self.assertRaises(ValueError):
                plans.save(c, "DELETE", p["id"], {"version": 1})
            with self.assertRaises(ValueError):
                plans.plan_items(c, p["id"])
        with db.session("reader1") as c:
            self.assertEqual(plans.active(c)["version"], 1)

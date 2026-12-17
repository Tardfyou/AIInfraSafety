"""Catalog, reader boundaries, migration and reversible organization operations."""

import os
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import db, library, mcp, shelf, subjects
from radar.config import localday
from radar.items import Item, identity
from radar.web import create_app

HEADERS = {"X-Reader": "local", "Origin": "http://localhost"}


class PersonalLibrary(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        p = patch.object(db, "DATA", Path(tmp.name))
        p.start()
        self.addCleanup(p.stop)
        db.init(include_guides=True)
        self.client = create_app().test_client()
        self.paths = self.client.get("/api/library").json["paths"]
        self.key = self.paths[0]["next"]["id"]
        self.resource = "/api/items/" + self.key

    def item(self):
        return self.client.get(self.resource).json

    def edit(self, **body):
        return self.client.patch(self.resource, headers=HEADERS, json=body)

    def test_catalog(self):
        self.assertEqual({g["slug"] for g in self.paths}, set(subjects.RULES))
        self.assertEqual(len(self.paths), 50)
        for p in self.paths:
            self.assertEqual(p["n"], 8)
            self.assertEqual(len(set(p["next_topics"])), 2)
            self.assertNotIn(p["slug"], p["next_topics"])
            group = self.client.get(
                "/api/items?catalog=curated&topic=" + p["slug"] + "&sort=path"
            ).json["items"]
            self.assertEqual(p["n"], len(group))
            self.assertEqual({r["stage"] for r in group}, {1, 2, 3})
            for r in group:
                self.assertEqual(identity(r["url"]), r["id"])
                self.assertTrue(r["authors"] and r["guide"] and r["question"])
                self.assertTrue(r["original"] and r["method"])
                self.assertTrue(r["year"] <= int(localday()[:4]))
        self.assertEqual(self.client.get("/api/items").json["total"], 0)
        self.assertEqual(self.client.get("/api/overview").json["counts"]["total"], 0)
        self.assertEqual(self.client.get("/api/daily").json["items"], [])
        self.assertEqual(self.client.get("/api/hot").json["items"], [])
        self.assertNotIn(b"<item>", self.client.get("/feed.xml").data)
        self.assertGreater(self.client.get("/api/items?q=PagedAttention").json["total"], 0)

    def test_relevant_live_research_is_separate(self):
        article = Item(
            "Multi-tenant LLM serving isolation",
            "https://example.org/live",
            "Source",
            localday(),
            track="infra",
            kind="paper",
        )
        article.normalize()
        with db.session() as conn:
            db.store(conn, article, "sample", int(time.time()))
        data = self.client.get("/api/library?topic=serving").json
        serving = next(g for g in data["paths"] if g["slug"] == "serving")
        self.assertEqual(serving["n"], 8)
        self.assertEqual([e["id"] for e in serving["recent"]], [article.id])
        self.assertTrue(
            all("recent" not in g for g in data["paths"] if g["slug"] != "serving")
        )
        self.assertEqual(self.client.get("/api/items?catalog=curated").json["total"], 400)
        self.assertEqual(self.client.get("/api/items").json["total"], 1)

    def test_read_only_paper_tools_and_citations(self):
        self.edit(note="private topic note", read=True, archived=True)
        with patch.object(mcp, "DATA", db.DATA):
            self.assertEqual(len(mcp.read("safety_papers", {})["paths"]), 50)
            rows = mcp.read("safety_papers", {"topic": "kv", "limit": 2})["items"]
            self.assertEqual([r["position"] for r in rows], [1, 2])
            self.assertTrue(all(not set(row).intersection(shelf.PRIVATE) for row in rows))
            self.assertEqual(
                mcp.read("safety_papers", {"q": "private topic note"})["items"], []
            )
        refs = self.client.get("/api/citations.bib").text
        self.assertEqual(refs.count("  author = {"), 400)
        self.assertNotIn("private topic note", refs)
        self.assertIn("@article{", refs)
        self.assertIn("@inproceedings{", refs)
        self.assertIn("@misc{", refs)

    def test_queue_archive_and_restore(self):
        self.edit(queued=True)
        row = self.edit(opened=True).json
        self.assertFalse(row["read_at"])
        self.assertTrue(row["queued_at"])
        self.assertEqual(self.client.get("/api/shelf").json["counts"]["reading"], 1)
        row = self.edit(archived=True, note="own note", saved=True).json
        self.assertTrue(row["read_at"] and row["archived_at"] and row["saved_at"])
        self.assertFalse(row["queued_at"])
        self.assertEqual(self.client.get("/api/library").json["paths"][0]["done"], 1)
        self.assertEqual(self.client.get("/api/items?shelf=archive").json["total"], 1)
        restored = self.edit(archived=False).json
        self.assertTrue(restored["read_at"])
        self.assertEqual(restored["note"], "own note")
        self.assertEqual(self.client.get("/api/shelf").json["counts"]["done"], 1)
        self.assertEqual(self.edit(archived=True, read=False).status_code, 400)
        self.edit(read=False)
        self.assertFalse(self.item()["read_at"])

    def test_folders_and_batches(self):
        def add(name):
            return self.client.post("/api/folders", headers=HEADERS, json={"name": name})

        a, b = add("读书会").json["id"], add("笔记本").json["id"]
        self.assertEqual(add(" 读书会 ").status_code, 400)
        self.assertEqual(self.edit(folders=[a, b], note="本地备注").status_code, 200)
        self.assertEqual(set(self.item()["folders"]), {a, b})
        self.assertTrue(self.item()["saved_at"])
        self.assertEqual(
            self.client.patch(
                "/api/folders/" + a, headers=HEADERS, json={"name": "研讨会"}
            ).status_code,
            200,
        )
        self.assertEqual(self.client.get("/api/items?folder=" + a).json["total"], 1)
        self.assertIn("本地备注", self.client.get("/api/reading.json").text)
        self.assertNotIn("本地备注", self.client.get("/api/citations.bib?folder=" + a).text)
        self.assertIn("  author = {", self.client.get("/api/citations.bib?folder=" + b).text)
        self.client.delete("/api/folders/" + a, headers=HEADERS, json={})
        self.assertEqual(self.item()["folders"], [b])
        self.assertEqual(self.item()["note"], "本地备注")
        self.assertEqual(self.edit(folders=[a]).status_code, 400)
        self.assertEqual(self.item()["folders"], [b])
        batch = "/api/bulk"
        bad = self.client.post(
            batch, json={"action": "archived", "ids": [self.key, "absent"]}, headers=HEADERS
        )
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(self.item()["archived_at"], 0)
        ids = [p["next"]["id"] for p in self.paths[:4]]
        res = self.client.post(
            batch, json={"action": "folder", "folder": b, "ids": ids}, headers=HEADERS
        )
        self.assertEqual(res.json["folders"][0]["n"], 4)
        self.edit(saved=False)
        self.assertFalse(self.item()["folders"])
        self.assertEqual(self.item()["note"], "本地备注")

    def test_two_accounts(self):
        with db.session("111") as a:
            name = shelf.folder(a, "POST", {"name": "a"})["id"]
            library.change(
                a, self.key, {"note": "owner notes", "folders": [name], "archived": True}
            )
        with db.session("222") as b:
            self.assertEqual(shelf.info(b)["folders"], [])
            self.assertFalse(library.detail(b, self.key)["read_at"])
            self.assertEqual(library.listing(b, {"q": "owner notes"})["total"], 0)
            with self.assertRaises(ValueError):
                library.change(b, self.key, {"folders": [name]})
            library.change(b, self.key, {"queued": True})
            self.assertEqual(library.detail(b, self.key)["note"], "")
        with db.session("111") as a:
            self.assertEqual(library.detail(a, self.key)["note"], "owner notes")
            self.assertFalse(library.detail(a, self.key)["queued_at"])
            self.assertEqual(
                library.listing(a, {"q": "owner notes"}, private=False)["total"], 0
            )

    def test_promote_and_preserve_changes(self):
        self.edit(note="持久测试", archived=True)
        r = self.item()
        item = Item(
            r["title"], r["url"], "新推荐", localday(), kind="paper", track=r["track"]
        )
        item.normalize()
        with db.session() as c:
            db.store(c, item, "curated-feed", int(time.time()))
            db.put(c, "guide_version", "old")
        db.init(include_guides=True)
        self.assertEqual(self.item()["note"], "持久测试")
        self.assertEqual(self.client.get("/api/items").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?kind=paper&active=1").json["total"], 0)
        self.assertEqual(self.client.get("/api/library").json["paths"][0]["done"], 1)

    def test_legacy_personal_upgrade(self):
        with db.session() as c:
            c.execute(
                "UPDATE items SET saved_at=11,read_at=12,note='legacy' WHERE id=?",
                (self.key,),
            )
            c.execute("DELETE FROM meta WHERE key in ('activity_migrated','bound_account')")
        db.init(include_guides=True)
        with patch.dict(os.environ, {"RADAR_GITHUB_OWNER_ID": "333"}):
            db.init(include_guides=True)
            db.init(include_guides=True)
            self.assertEqual(self.item()["note"], "legacy")
            self.assertEqual(self.item()["read_at"], 12)
        with db.session("not-owner") as c:
            self.assertEqual(library.detail(c, self.key)["note"], "")

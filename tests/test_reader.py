import base64
import gzip
import hashlib
import re
import sqlite3
import tempfile
import time
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch

from radar import db, library, sync
from radar.config import Source, localday
from radar.items import Item
from radar.network import RemoteError, Response
from radar.topics import route
from radar.web import create_app

NOW = int(time.time()) - 120
HEADERS = {"X-Reader": "local", "Origin": "http://localhost"}


class Database(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        for module in (db, sync):
            mocked = patch.object(module, "DATA", Path(self.tmp.name))
            mocked.start()
            self.addCleanup(mocked.stop)
        db.init()
        self.agent = self.add(
            "智能体的最小权限",
            "a",
            "示例来源",
            story="test",
            summary="权限边界与审批记录",
        )
        self.other = self.add("工具调用授权与审计", "b", "另一来源", story="test")
        self.paper = self.add(
            "LLM serving isolation",
            "c",
            "论文库",
            kind="paper",
            summary="Shared cache design",
        )
        self.app = create_app()
        self.app.testing = True
        self.client = self.app.test_client()

    def add(self, title, suffix, source="example", **opts):
        item = Item(title, "https://example.org/" + suffix, source, localday(), **opts)
        self.assertTrue(item.normalize() and route(item))
        item.published = NOW
        item.day = localday(NOW)
        with db.session() as conn:
            db.store(conn, item, "test", NOW)
        return item

    def patch(self, id, **payload):
        return self.client.patch("/api/items/" + id, json=payload, headers=HEADERS)

    def test_public_script_compression_and_caching(self):
        plain = {"Accept-Encoding": "gzip;q=0, identity"}
        compressed = {"Accept-Encoding": "gzip, deflate"}
        for path in ("/assets/app.js", "/assets/visual.css"):
            with self.client.get(path, headers=plain) as source:
                original = source.data
                self.assertNotIn("Content-Encoding", source.headers)
                self.assertIn("Accept-Encoding", source.vary)
            with self.client.get(path, headers=compressed) as res:
                self.assertEqual(res.headers["Content-Encoding"], "gzip")
                self.assertLess(len(res.data), len(original))
                self.assertEqual(gzip.decompress(res.data), original)
                tag = res.headers["ETag"]
                size = len(res.data)
            with self.client.head(path, headers=compressed) as head:
                self.assertEqual(head.content_length, size)
            with self.client.get(
                path, headers={**compressed, "If-None-Match": tag}
            ) as cached:
                self.assertEqual(cached.status_code, 304)
                self.assertIn("Accept-Encoding", cached.vary)
            with self.client.get(
                path, headers={**compressed, "Range": "bytes=0-10"}
            ) as partial:
                self.assertEqual(partial.status_code, 206)
                self.assertEqual(partial.data, original[:11])
                self.assertNotIn("Content-Encoding", partial.headers)
        for path in ("/", "/api/reading.json", "/assets/fonts/geist.woff2"):
            with self.client.get(path, headers=compressed) as resp:
                self.assertNotIn("Content-Encoding", resp.headers)

    def test_asset_types_without_a_system_mime_database(self):
        with patch("mimetypes.guess_type", return_value=(None, None)):
            for path, mime in (
                ("/assets/fonts/geist.woff2", "font/woff2"),
                ("/assets/scenery/fuji.webp", "image/webp"),
            ):
                with self.client.head(path) as head:
                    self.assertEqual(head.mimetype, mime)
                with self.client.get(path, headers={"Range": "bytes=0-11"}) as data:
                    self.assertEqual(data.status_code, 206)
                    self.assertEqual(data.mimetype, mime)
                    self.assertEqual(len(data.data), 12)
            with self.client.get("/assets/scenery/unknown.webp") as missing:
                self.assertEqual(missing.status_code, 404)
                self.assertNotEqual(missing.mimetype, "image/webp")

    def test_bootstrap_is_pinned_and_self_contained(self):
        with self.client.get("/") as page:
            inline = re.findall(rb"<script>(.*?)</script>", page.data, re.S)
            self.assertEqual(len(inline), 1)
            self.assertIn(b"infra-boot-retry", inline[0])
            digest = base64.b64encode(hashlib.sha256(inline[0]).digest()).decode()
            policy = page.headers["Content-Security-Policy"]
            self.assertIn("script-src 'self' 'sha256-" + digest + "'", policy)
            self.assertNotIn("'unsafe-inline'", policy)

    def test_reads_and_search(self):
        self.assertEqual(self.client.get("/api/items?q=授权").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?q=LLM%20Serving").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?track=infra").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?unread=1").json["total"], 3)
        self.assertEqual(self.client.get("/api/items?tag=身份与权限").json["total"], 2)
        self.assertEqual(self.client.get("/api/items?limit=1&offset=1").json["total"], 3)
        self.assertEqual(
            {
                r["kind"]
                for r in self.client.get("/api/items?sort=mixed&limit=2").json["items"]
            },
            {"news", "paper"},
        )
        self.assertEqual(self.client.get("/api/items?limit=a").status_code, 400)
        self.assertEqual(self.client.get("/api/items?days=0").status_code, 400)
        self.assertEqual(self.client.get("/api/daily?day=2020-02-30").status_code, 400)
        self.assertEqual(self.client.get("/api/items?track=other").status_code, 400)

    def test_duplicate_preserves_reader_state(self):
        key = self.agent.id
        self.assertEqual(self.patch(key, saved=True, read=True, note="笔记").status_code, 200)
        updated = self.add("智能体的最小权限与身份隔离", "a?utm_source=test", quality=5)
        self.assertEqual(key, updated.id)
        db.init()
        res = self.client.get("/api/items/" + key).json
        self.assertEqual(res["note"], "笔记")
        self.assertEqual(res["title"], updated.title)
        self.assertGreater(res["read_at"], 0)
        self.assertGreater(res["saved_at"], 0)
        self.assertEqual(self.client.get("/api/items?saved=1").json["total"], 1)
        self.assertEqual(self.client.get("/api/items?unread=1").json["total"], 2)
        self.assertEqual(self.client.get("/api/items?q=笔记").json["total"], 1)
        self.patch(key, hidden=True)
        self.assertEqual(self.client.get("/api/overview").json["counts"]["total"], 2)
        self.assertEqual(self.client.get("/api/items?hidden=1").json["total"], 1)
        self.patch(key, hidden=False, read=False, saved=False, note="")
        self.assertEqual(self.client.get("/api/items?unread=1").json["total"], 3)
        self.assertEqual(self.client.get("/api/overview").json["counts"]["saved"], 0)

    def test_hot_and_related(self):
        groups = self.client.get("/api/hot").json["items"]
        self.assertEqual(len(groups), 2)
        self.assertEqual(groups[0]["reports"], 2)
        self.assertEqual(groups[0]["publishers"], 2)
        self.assertEqual(
            self.client.get("/api/items/" + self.agent.id).json["related"][0]["id"],
            self.other.id,
        )

    def test_new_arrivals_are_distinct_from_publication_time(self):
        with db.session() as conn:
            conn.execute("UPDATE items SET seen=? WHERE id=?", (NOW + 1, self.paper.id))
        counts = self.client.get(f"/api/overview?since={NOW}").json["counts"]
        self.assertEqual(counts["arrivals"], 1)
        self.assertEqual(counts["last_seen"], NOW + 1)
        result = self.client.get(f"/api/items?since={NOW}").json
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["items"][0]["id"], self.paper.id)
        self.assertEqual(self.client.get("/api/overview").json["counts"]["arrivals"], 0)

    def test_publishers_and_topic_data(self):
        self.add("AI agent sandbox safety", "p1", "arXiv · cs.AI", kind="paper")
        self.add("AI agent identity security", "p2", "arXiv 2610.12345", kind="paper")
        overview = self.client.get("/api/overview").json
        self.assertEqual(overview["counts"]["publishers"], 4)
        self.assertEqual(len(overview["nodes"]), 5)
        self.assertEqual(sum(d["total"] for d in overview["week"]), 5)
        self.assertEqual(sum(d["n"] for d in overview["paper_week"]), 3)
        self.assertTrue(all("note" not in n for n in overview["nodes"]))

    def test_hot_diversity_retains_all_items(self):
        for i in range(6):
            self.add(f"智能体授权示例 {i}", f"item{i}", "同一个作者")
        groups = self.client.get("/api/hot").json["items"]
        self.assertEqual(len(groups), 8)
        self.assertEqual(len({g["source"] for g in groups[:3]}), 3)

    def test_replay_matches_visible_timeline_and_limits_previews(self):
        self.patch(self.agent.id, note="private rehearsal notes", saved=True)
        self.patch(self.other.id, hidden=True)
        for i in range(9):
            self.add(f"智能体权限与审批示例 {i}", f"replay-{i}", summary="公开内容" * 60)
        stats = self.client.get("/api/overview").json
        self.assertEqual(sorted(stats["editions"]), [row["day"] for row in stats["week"]])
        for date, previews in stats["editions"].items():
            same_day = [n["id"] for n in stats["nodes"] if n["day"] == date]
            self.assertEqual([p["id"] for p in previews], same_day[:5])
            self.assertNotIn(self.other.id, same_day)
            for p in previews:
                self.assertEqual(set(p), {"id", "summary"})
                self.assertLessEqual(len(p["summary"]), 130)
                self.assertNotIn("private rehearsal notes", p["summary"])

    def test_machine_translation_provenance(self):
        with db.session() as conn:
            conn.execute(
                "INSERT INTO translations VALUES(?,?,?,?,?,?)",
                (self.paper.id, self.paper.title, "推理隔离", "摘要", "demo", 0),
            )
        self.assertEqual(self.client.get("/api/items?q=推理隔离").json["total"], 1)
        self.add("推理服务权限隔离", "c", kind="paper", quality=5)
        self.assertEqual(self.client.get("/api/items/" + self.paper.id).json["zh_title"], "")

    def test_public_exports(self):
        self.patch(self.agent.id, note="reader-private", saved=True)
        self.patch(self.other.id, hidden=True)
        self.add(
            "Secure LLM serving & data isolation",
            "extra?x=2&y=3",
            summary="&lt;em&gt; text",
        )
        rss = self.client.get("/feed.xml?track=agent")
        self.assertEqual(rss.status_code, 200)
        rows = ET.fromstring(rss.data).findall("channel/item")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0].findtext("link"), self.agent.url)
        output = self.client.get("/daily/" + self.agent.day + ".md")
        self.assertIn("attachment", output.headers["Content-Disposition"])
        for r in (rss, output):
            self.assertNotIn(b"reader-private", r.data)
            self.assertNotIn(self.other.title, r.text)
        with db.session() as conn:
            self.assertEqual(
                library.listing(conn, {"q": "reader-private"}, private=False)["total"],
                0,
            )
            self.assertNotIn("note", library.listing(conn, {}, private=False)["items"][0])
        self.assertEqual(
            self.client.get("/api/daily?day=" + self.agent.day).json["counts"]["news"],
            2,
        )

    def test_writes_require_local_context(self):
        path = "/api/items/" + self.agent.id
        self.assertEqual(self.client.patch(path, json={"read": True}).status_code, 403)
        self.assertEqual(
            self.client.patch(
                path,
                json={"saved": True},
                headers={**HEADERS, "Origin": "https://elsewhere.invalid"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.get("/api/status", headers={"Host": "example.org"}).status_code,
            400,
        )
        self.assertEqual(self.patch(self.agent.id, read=123).status_code, 400)
        self.assertEqual(self.patch(self.agent.id, note="x" * 6001).status_code, 400)
        self.assertEqual(self.patch(self.agent.id, priority=12).status_code, 400)
        self.assertEqual(self.patch("unknown", saved=True).status_code, 404)
        self.assertEqual(self.client.get("/healthz").json, {"ok": True})

    def test_backup_and_integrity(self):
        self.patch(self.agent.id, note="local", saved=True)
        target = db.backup()
        with sqlite3.connect(target) as conn:
            self.assertEqual(conn.execute("PRAGMA quick_check").fetchone()[0], "ok")
            self.assertEqual(
                conn.execute(
                    "select note from reading where item_id=?", (self.agent.id,)
                ).fetchone()[0],
                "local",
            )
        self.assertEqual(db.backup(), target)
        self.assertEqual(target.stat().st_mode & 0o077, 0)

    def test_separate_failures_backoff_cached_retry_and_dedup(self):
        class Fake:
            def fetch(self, url, state):
                if "fail" in url:
                    raise RemoteError("HTTP 429", 3600)
                if state.get("etag"):
                    return Response(b"", unchanged=True)
                text = f"""<rss><channel><item><title>MCP 权限审计</title><link>https://example.org/d</link>
                <pubDate>{localday()}</pubDate></item></channel></rss>"""
                return Response(text.encode(), etag="fixture")

        sources = {k: Source(k, k, "https://" + k + ".invalid", 30) for k in ["ok", "fail"]}
        poller = sync.Sync(Fake(), sources)
        self.assertEqual(poller.run("initial"), {"processed": 2, "failed": 1, "added": 1})
        self.assertEqual(poller.run("timer")["processed"], 0)
        self.assertEqual(poller.request(), "recent")
        with db.session() as conn:
            self.assertGreater(db.state(conn, "fail")["next_at"], time.time() + 3500)
            self.assertEqual(db.state(conn, "ok")["etag"], "fixture")
            conn.execute("update sync set next_at=0 where id='ok'")
        self.assertEqual(poller.run("timer"), {"processed": 1, "failed": 0, "added": 0})
        self.assertEqual(self.client.get("/api/items").json["total"], 4)
        with db.session() as conn:
            self.assertEqual(db.state(conn, "ok")["matched"], 1)
            self.assertEqual(db.state(conn, "ok")["etag"], "fixture")

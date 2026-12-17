import json
import sqlite3
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from radar import db, library, mcp
from radar.config import localday
from radar.items import Item
from radar.topics import route
from scripts import restore


class LocalIntegrations(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        for mod, attr, value in [
            (db, "DATA", self.folder),
            (mcp, "DATA", self.folder),
            (restore, "ROOT", self.folder),
            (restore, "TARGET", self.folder / "reader.sqlite3"),
        ]:
            p = patch.object(mod, attr, value)
            p.start()
            self.addCleanup(p.stop)
        db.init()
        with db.session() as conn:
            item = Item("智能体权限审批", "https://example.org/read", "示例", localday())
            self.assertTrue(item.normalize() and route(item))
            self.key = item.id
            db.store(conn, item, "example", int(time.time()))
            library.change(conn, self.key, {"note": "本机隐私示例", "saved": True})

    def test_restore_and_preserve_snapshot(self):
        snapshot = db.backup()
        with db.session() as conn:
            library.change(conn, self.key, {"note": "最新笔记"})
        restore.restore(snapshot)
        with db.session() as conn:
            self.assertEqual(library.detail(conn, self.key)["note"], "本机隐私示例")
        (previous,) = self.folder.glob("before-restore-*.sqlite3")
        with sqlite3.connect(previous) as conn:
            self.assertEqual(
                conn.execute("SELECT note FROM reading").fetchone()[0], "最新笔记"
            )
        with self.assertRaises(ValueError):
            restore.verify(restore.TARGET)

    def test_invalid_backup_does_not_replace_data(self):
        bad = self.folder / "bad.db"
        bad.write_bytes(b"invalid backup")
        with self.assertRaises(sqlite3.DatabaseError):
            restore.restore(bad)
        with db.session() as conn:
            self.assertEqual(library.detail(conn, self.key)["note"], "本机隐私示例")

    def test_mcp(self):
        def call(method, **params):
            return mcp.respond(
                {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
            )["result"]

        self.assertIn(mcp.PROTOCOL, call("server/discover")["supportedVersions"])
        self.assertEqual(
            call("initialize", protocolVersion=mcp.LEGACY[0])["protocolVersion"],
            mcp.LEGACY[0],
        )
        self.assertIsNone(
            mcp.respond({"jsonrpc": "2.0", "method": "notifications/initialized"})
        )
        self.assertEqual(len(call("tools/list")["tools"]), 4)
        self.assertTrue(
            call("tools/call", name="safety_search", arguments={"saved": True})["isError"]
        )
        self.assertTrue(
            call("tools/call", name="safety_search", arguments={"limit": 3000})["isError"]
        )
        search = mcp.read("safety_search", {"q": "本机隐私示例"})
        self.assertEqual(search["items"], [])
        for name in ("safety_search", "safety_hot", "safety_daily"):
            payload = json.loads(
                call("tools/call", name=name, arguments={})["content"][0]["text"]
            )
            self.assertEqual(len(payload["items"]), 1)
            self.assertFalse(set(payload["items"][0]) & library.PRIVATE)
            self.assertNotIn("本机隐私示例", str(payload))
        with db.session() as conn:
            library.change(conn, self.key, {"hidden": True})
        self.assertEqual(mcp.read("safety_search", {})["items"], [])

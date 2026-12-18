import html
import json
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from radar import db, identity, web

SITE = "https://reader.example.org:8765"
HEADERS = {"Origin": SITE, "X-Reader": "local"}
OWNER = 1001


class Provider:
    """Offline provider fixture. No GitHub secrets, network calls or personal accounts."""

    wrong = False
    challenge = None

    def registration(self, code):
        return {
            "owner": {"id": OWNER if not self.wrong else 2002, "type": "User"},
            "client_id": "mock-client",
            "client_secret": "mock-client-secret",
        }

    def identity(self, client, callback, code, verifier):
        assert client[0] == "mock-client" and callback == SITE + "/auth/github/callback"
        assert self.challenge == identity.pkce(verifier)
        return {"id": OWNER if not self.wrong else 2002, "login": "example"}


class LoginTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        data = patch.object(db, "DATA", Path(tmp.name))
        data.start()
        self.addCleanup(data.stop)
        db.init()
        self.config = identity.Settings(SITE, OWNER)
        self.provider = Provider()
        self.app = web.create_app(auth_settings=self.config, provider=self.provider)
        self.app.testing = True
        self.one = self.app.test_client()
        self.vault = self.app.extensions["accounts"]

    def get(self, url, client=None):
        return (client or self.one).get(url, base_url=SITE)

    def post(self, url, payload=None):
        return self.one.post(url, json=payload or {}, base_url=SITE, headers=HEADERS)

    def setup(self):
        res = self.get("/auth/github/setup")
        self.assertEqual(res.status_code, 200)
        manifest = json.loads(
            html.unescape(re.search('name="manifest" value="([^"]+)"', res.text).group(1))
        )
        self.assertEqual(manifest["callback_urls"], [self.config.callback])
        self.assertEqual(manifest["default_permissions"], {})
        self.assertFalse(manifest["public"])
        state = re.search(r"new\?state=([\w-]+)", res.text)[1]
        return self.get("/auth/github/registered?state=" + state + "&code=test-registration")

    def signin(self, redirect_response=None, client=None):
        response = redirect_response or self.get("/auth/github", client)
        url = urlsplit(response.location)
        self.assertEqual(url.hostname, "github.com")
        args = parse_qs(url.query)
        self.assertEqual(args["code_challenge_method"], ["S256"])
        self.assertNotIn("scope", args)
        self.assertNotIn("client_secret", args)
        self.provider.challenge = args["code_challenge"][0]
        path = "/auth/github/callback?code=login-code&state=" + args["state"][0]
        return self.get(path, client), path

    def test_pre_auth_and_owner(self):
        self.assertEqual(self.get("/").location, "/auth/login")
        for route in [
            "/api/curation",
            "/api/curation/search",
            "/api/items",
            "/api/status",
            "/api/hot",
            "/api/overview",
            "/api/account/devices",
            "/api/desk",
            "/api/plans",
            "/api/history/none",
            "/api/review",
            "/api/cards.tsv",
            "/api/following",
            "/api/comparison",
            "/api/notebook.md",
            "/api/reading.json",
        ]:
            self.assertEqual(self.get(route).status_code, 401)
        self.assertEqual(self.get("/feed.xml").location, "/auth/login")
        self.assertEqual(self.one.get("/api/items").status_code, 403)
        self.assertEqual(self.one.get("/healthz").status_code, 200)
        self.assertEqual(self.post("/api/sync").status_code, 401)
        self.assertEqual(self.post("/api/curation", {"version": 0}).status_code, 401)
        result, _ = self.signin(self.setup())
        self.assertEqual(result.location, "/")
        cookie = result.headers.get("Set-Cookie")
        for flag in ["HttpOnly", "SameSite=Lax", "Secure", "Path=/", "Max-Age=31536000"]:
            self.assertIn(flag, cookie)
        self.assertNotIn("mock-client", cookie)
        self.assertEqual(
            self.get("/api/status").json["account"], {"role": "owner", "login": "example"}
        )
        self.assertEqual(self.get("/auth/github/setup").location, "/auth/login")
        with self.get("/") as homepage:
            self.assertEqual(homepage.status_code, 200)
        self.assertEqual(self.vault.path.stat().st_mode & 0o077, 0)

    def test_catalog_management_uses_owner_auth_and_revision(self):
        db.init(include_guides=True)
        self.signin(self.setup())
        self.assertTrue(self.get("/api/status").json["can_curate"])
        data = self.get("/api/curation?topic=kv").json
        p = data["current"]["papers"][0]
        body = {
            "version": data["version"],
            "action": "remove",
            "topic": "kv",
            "ids": [p["id"]],
        }
        result = self.post("/api/curation", body)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.post("/api/curation", body).json["code"], "edition_conflict")
        self.assertEqual(self.get("/api/items?topic=kv").json["total"], 7)
        self.assertEqual(
            self.post(
                "/api/curation", {"action": "restore", "version": 1, "id": p["id"]}
            ).status_code,
            200,
        )
        self.assertEqual(self.get("/api/items?topic=kv").json["total"], 8)
        self.post("/api/account/logout")
        self.assertEqual(self.get("/api/curation").status_code, 401)

    def test_owner_required_on_both_steps(self):
        self.provider.wrong = True
        self.assertIn("wrong_owner", self.setup().location)
        self.assertFalse(self.vault.client())
        self.provider.wrong = False
        response = self.setup()
        self.provider.wrong = True
        result, _ = self.signin(response)
        self.assertIn("denied", result.location)
        self.assertEqual(self.get("/api/items").status_code, 401)

    def test_state_and_device_binding(self):
        response = self.setup()
        other = self.app.test_client()
        wrong, _ = self.signin(response, other)
        self.assertIn("expired", wrong.location)
        _, path = self.signin(response)
        self.assertIn("expired", self.get(path).location)
        self.assertEqual(self.get("/api/items", other).status_code, 401)
        self.signin(client=other)
        current = self.get("/api/account/devices").json
        self.assertEqual(len(current["devices"]), 2)
        self.assertNotIn("token", json.dumps(current))
        self.assertEqual(
            self.post("/api/account/revoke", {"id": "others"}).json["removed"], 1
        )
        self.assertEqual(self.get("/api/items", other).status_code, 401)
        self.assertEqual(self.get("/api/items").status_code, 200)
        self.assertEqual(self.post("/api/account/logout").status_code, 200)
        self.assertEqual(self.get("/api/items").status_code, 401)

    def test_renew_expire(self):
        self.signin(self.setup())
        with self.vault.connect() as c:
            c.execute("UPDATE devices SET last_seen=last_seen-7200")
        self.assertIn("Max-Age=31536000", self.get("/api/items").headers["Set-Cookie"])
        with self.vault.connect() as c:
            c.execute("UPDATE devices SET expires=0")
        self.assertEqual(self.get("/api/items").status_code, 401)

    def test_wrong_origin_denied_and_bad_state_no_provider_contact(self):
        self.signin(self.setup())
        r = self.one.post(
            "/api/account/logout",
            json={},
            headers={"X-Reader": "local", "Origin": "https://fake.invalid"},
            base_url=SITE,
        )
        self.assertEqual(r.status_code, 403)
        with patch.object(self.provider, "identity", side_effect=AssertionError()):
            self.assertIn(
                "expired", self.get("/auth/github/callback?state=bad&code=fake-code").location
            )

    def test_auth_storage_excluded_from_reader_snapshot(self):
        self.signin(self.setup())
        snapshot = db.backup(force=True)
        self.assertNotIn(b"mock-client-secret", snapshot.read_bytes())
        self.assertFalse(
            self.app.test_client().get("/api/status", base_url=SITE).status_code == 200
        )

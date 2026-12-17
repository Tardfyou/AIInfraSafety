"""GitHub identity, single-use sign-in flows and revocable device sessions.

Keep authentication state out of the content DB and its rolling snapshots. OAuth
access tokens live only for the GitHub /user request, never in a browser cookie.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from dataclasses import dataclass
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from . import db

DAY = 86400
COOKIE = "__Host-ais-device"
FLOW_COOKIE = "__Host-ais-flow"
STATE_RE = re.compile(r"[A-Za-z0-9_-]{43,100}")
CODE_RE = re.compile(r"[a-zA-Z0-9_.-]{5,180}")

SCHEMA = """
CREATE TABLE IF NOT EXISTS app (
    slot INTEGER PRIMARY KEY CHECK (slot=1), owner INTEGER NOT NULL,
    client_id TEXT NOT NULL, client_secret TEXT NOT NULL, registered_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS flows (
    state_hash TEXT PRIMARY KEY, browser_hash TEXT NOT NULL,
    kind TEXT NOT NULL, verifier TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL,
    owner INTEGER NOT NULL, login TEXT NOT NULL, label TEXT NOT NULL,
    created INTEGER NOT NULL, last_seen INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_expiry ON devices(expires);
"""


class AuthError(Exception):
    """Only fixed local error codes are shown to the client."""

    def __init__(self, code):
        self.code = code
        super().__init__(code)


@dataclass(frozen=True)
class Settings:
    origin: str
    owner: int
    days: int = 365

    @classmethod
    def load(cls):
        url = os.environ.get("RADAR_GITHUB_ORIGIN", "").rstrip("/")
        user_id = os.environ.get("RADAR_GITHUB_OWNER_ID", "")
        if not url and not user_id:
            return None
        parsed = urlsplit(url)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.path
            or parsed.fragment
            or parsed.query
            or not user_id.isdigit()
            or int(user_id) <= 0
            or not 0 < (parsed.port or 443) <= 65535
        ):
            raise ValueError("GitHub 登录需要 HTTPS 站点根地址和账号数字 ID")
        days = int(os.environ.get("RADAR_DEVICE_DAYS", "365"))
        if not 1 <= days <= 400:
            raise ValueError("登录有效期需在 1 至 400 天之间")
        return cls(url, int(user_id), days)

    @property
    def callback(self):
        return self.origin + "/auth/github/callback"

    def manifest(self):
        return {
            "name": "AIInfraSafety-" + secrets.token_hex(4),
            "description": "Private sign-in for AIInfraSafety. No repository access requested.",
            "url": self.origin + "/",
            "hook_attributes": {
                "active": False,
                "url": self.origin + "/auth/github/disabled-hook",
            },
            "redirect_url": self.origin + "/auth/github/registered",
            "callback_urls": [self.callback],
            "public": False,
            "default_permissions": {},
            "default_events": [],
            "request_oauth_on_install": False,
        }


def digest(value: str):
    return hashlib.sha256(value.encode()).hexdigest()


def pkce(verifier):
    raw = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def device_label(ua):
    browser = next(
        (
            name
            for k, name in (
                ("Edg/", "Edge"),
                ("OPR/", "Opera"),
                ("Firefox/", "Firefox"),
                ("FxiOS/", "Firefox"),
                ("Chrome/", "Chrome"),
                ("CriOS/", "Chrome"),
                ("Safari/", "Safari"),
            )
            if k in ua
        ),
        "浏览器",
    )
    platform = next(
        (
            name
            for k, name in (
                ("Android", "Android"),
                ("iPhone", "iPhone"),
                ("iPad", "iPad"),
                ("Macintosh", "macOS"),
                ("Windows", "Windows"),
                ("Linux", "Linux"),
            )
            if k in ua
        ),
        "",
    )
    return " · ".join(x for x in (browser, platform) if x)


class Accounts:
    def __init__(self, settings: Settings, directory: Path | None = None):
        self.cfg = settings
        root = directory or db.DATA / "auth"
        root.mkdir(mode=0o700, parents=True, exist_ok=True)
        root.chmod(0o700)
        self.path = root / "login.sqlite3"
        with self.connect() as conn:
            conn.execute("PRAGMA secure_delete=ON")
            conn.executescript(SCHEMA)
            conn.execute("DELETE FROM flows WHERE expires<=?", (int(time.time()),))
            conn.execute(
                "DELETE FROM devices WHERE expires<=? OR owner!=?",
                (int(time.time()), settings.owner),
            )
            if conn.execute("SELECT 1 FROM app WHERE owner!=?", (settings.owner,)).fetchone():
                raise ValueError("登录应用已绑定其他账号，请先检查站点配置")
        self.path.chmod(0o600)

    @contextmanager
    def connect(self):
        with closing(sqlite3.connect(self.path, timeout=8)) as conn:
            conn.row_factory = sqlite3.Row
            with conn:
                yield conn

    def client(self):
        with self.connect() as c:
            row = c.execute(
                "SELECT client_id,client_secret FROM app WHERE owner=?", (self.cfg.owner,)
            ).fetchone()
        return tuple(row) if row else None

    def register(self, data):
        owner = data.get("owner") or {}
        if owner.get("id") != self.cfg.owner or owner.get("type", "User") != "User":
            raise AuthError("wrong_owner")
        cid, secret = data.get("client_id"), data.get("client_secret")
        if not isinstance(cid, str) or not isinstance(secret, str) or not cid or not secret:
            raise AuthError("registration_failed")
        with self.connect() as conn:
            created = conn.execute(
                "INSERT OR IGNORE INTO app VALUES(1,?,?,?,?)",
                (self.cfg.owner, cid, secret, int(time.time())),
            )
            if created.rowcount != 1:
                raise AuthError("already_registered")
            conn.execute("DELETE FROM flows WHERE kind='setup'")

    def begin(self, kind):
        now = int(time.time())
        ttl = 3600 if kind == "setup" else 600
        browser = secrets.token_urlsafe(32)
        state = secrets.token_urlsafe(32)
        verifier = secrets.token_urlsafe(48) if kind == "oauth" else ""
        with self.connect() as c:
            c.execute("DELETE FROM flows WHERE expires<=?", (now,))
            c.execute(
                "DELETE FROM flows WHERE rowid IN (SELECT rowid FROM flows ORDER BY rowid DESC LIMIT -1 OFFSET 2047)"
            )
            c.execute(
                "INSERT INTO flows VALUES(?,?,?,?,?)",
                (digest(state), digest(browser), kind, verifier, now + ttl),
            )
        return state, browser, verifier, ttl

    def finish(self, kind, browser, state):
        if not STATE_RE.fullmatch(state) or not STATE_RE.fullmatch(browser):
            raise AuthError("expired")
        with self.connect() as c:
            c.execute("BEGIN IMMEDIATE")
            condition = "state_hash=? AND browser_hash=? AND kind=? AND expires>?"
            args = (digest(state), digest(browser), kind, int(time.time()))
            row = c.execute(f"SELECT verifier FROM flows WHERE {condition}", args).fetchone()
            if not row:
                raise AuthError("expired")
            c.execute("DELETE FROM flows WHERE state_hash=?", (digest(state),))
        return row[0]

    def create(self, profile, agent, current=""):
        login = profile.get("login")
        if (
            profile.get("id") != self.cfg.owner
            or not isinstance(login, str)
            or not re.fullmatch(r"[a-zA-Z0-9-]{1,39}", login)
        ):
            raise AuthError("denied")
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        with self.connect() as c:
            c.execute(
                "DELETE FROM devices WHERE expires<=? OR token_hash=?", (now, digest(current))
            )
            c.execute(
                "INSERT INTO devices VALUES(?,?,?,?,?,?,?,?)",
                (
                    secrets.token_hex(12),
                    digest(token),
                    self.cfg.owner,
                    login,
                    device_label(agent),
                    now,
                    now,
                    now + self.cfg.days * DAY,
                ),
            )
        return token

    def current(self, token):
        if not STATE_RE.fullmatch(token):
            return None, False
        now = int(time.time())
        with self.connect() as c:
            item = c.execute(
                """SELECT id,login,label,created,last_seen,expires FROM devices
                WHERE token_hash=? AND owner=? AND expires>?""",
                (digest(token), self.cfg.owner, now),
            ).fetchone()
            if not item:
                return None, False
            device = dict(item)
            renewal = now - device["last_seen"] >= min(3600, self.cfg.days * DAY // 2)
            if renewal:
                device.update(last_seen=now, expires=now + self.cfg.days * DAY)
                c.execute(
                    "UPDATE devices SET last_seen=?,expires=? WHERE id=?",
                    (now, device["expires"], device["id"]),
                )
        return device, renewal

    def devices(self):
        with self.connect() as c:
            rows = c.execute(
                """SELECT id,label,created,last_seen,expires FROM devices
                           WHERE owner=? AND expires>? ORDER BY last_seen DESC,created DESC""",
                (self.cfg.owner, int(time.time())),
            )
            return [dict(r) for r in rows]

    def revoke(self, device_id, others=False):
        op = "!=" if others else "="
        with self.connect() as c:
            return c.execute(
                f"DELETE FROM devices WHERE owner=? AND id{op}?", (self.cfg.owner, device_id)
            ).rowcount


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class GitHub:
    @staticmethod
    def _call(url, *, payload=None, token=None):
        headers = {"User-Agent": "AIInfraSafety-Login", "Accept": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        if payload is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        req = Request(
            url,
            headers=headers,
            data=urlencode(payload).encode() if payload is not None else None,
        )
        try:
            with build_opener(NoRedirect).open(req, timeout=15) as response:
                result = json.loads(response.read(512 * 1024))
            if not isinstance(result, dict) or "error" in result:
                raise AuthError("provider")
            return result
        except (HTTPError, URLError, OSError, ValueError, TimeoutError) as exc:
            if isinstance(exc, HTTPError):
                exc.close()
            raise AuthError("provider") from None

    def registration(self, code):
        if not CODE_RE.fullmatch(code):
            raise AuthError("invalid_code")
        data = self._call(
            f"https://api.github.com/app-manifests/{code}/conversions", payload={}
        )
        # No installation, signing key, webhook secret or repository grants are needed.
        return {k: data.get(k) for k in ("owner", "client_id", "client_secret")}

    def identity(self, client, callback, code, verifier):
        if not CODE_RE.fullmatch(code):
            raise AuthError("invalid_code")
        result = self._call(
            "https://github.com/login/oauth/access_token",
            payload={
                "client_id": client[0],
                "client_secret": client[1],
                "code": code,
                "redirect_uri": callback,
                "code_verifier": verifier,
            },
        )
        token = result.get("access_token")
        if not isinstance(token, str) or not token:
            raise AuthError("provider")
        user = self._call("https://api.github.com/user", token=token)
        return {k: user.get(k) for k in ("id", "login")}

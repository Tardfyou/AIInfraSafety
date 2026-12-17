"""Untrusted input becomes plain text, provenance and an HTTP(S) link only."""

from __future__ import annotations

import hashlib
import html
import re
import time
from dataclasses import dataclass, field
from datetime import datetime
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from .config import TZ, localday

CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u200b\u202a-\u202e\u2066-\u2069]")
TRACKING = re.compile(
    r"^(utm_.*|fbclid|gclid|mc_cid|mc_eid|ref_src|_hsenc|_hsmi|igshid)$", re.I
)
ARXIV = re.compile(r"^/(?:abs|pdf|html)/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/?$", re.I)


class Plaintext(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "svg", "noscript"):
            self.skip += 1
        if tag in ("br", "hr", "div", "p", "li", "h2", "h3", "blockquote"):
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "svg", "noscript"):
            self.skip = max(self.skip - 1, 0)
        if tag in ("div", "p", "li", "h2", "h3", "blockquote"):
            self.parts.append(" ")

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def clean(value, limit=500, markup=False):
    if not isinstance(value, str):
        return ""
    text = value[:40000]
    if markup:
        p = Plaintext()
        p.feed(text)
        p.close()
        text = "".join(p.parts)
    else:
        text = html.unescape(text)
    text = " ".join(CONTROL.sub("", text).split())
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "…"
    return text


def valid_url(value):
    if not isinstance(value, str) or not value or len(value) > 3000:
        return ""
    value = value.strip()
    if CONTROL.search(value) or re.search(r'[\s\\<>"\x00-\x1f]', value):
        return ""
    try:
        u = urlsplit(value)
        if (
            u.scheme not in ("https", "http")
            or not u.hostname
            or u.username is not None
            or u.port not in (None, 80, 443)
        ):
            return ""
    except (UnicodeError, ValueError):
        return ""
    return value


def identity(url):
    u = urlsplit(url)
    host = u.hostname.lower().removeprefix("www.")
    if host in {"arxiv.org", "export.arxiv.org"} and (m := ARXIV.match(u.path)):
        key = "arxiv:" + m[1]
    elif host == "github.com" and (
        advisory := re.search(r"/advisories/(GHSA-[a-z0-9-]+)/?$", u.path, re.I)
    ):
        key = "github:" + advisory[1].lower()
    else:
        pairs = [
            (k, v)
            for k, v in parse_qsl(u.query, keep_blank_values=True)
            if not TRACKING.match(k)
        ]
        key = urlunsplit(("", host, u.path.rstrip("/"), urlencode(sorted(pairs)), ""))
    return hashlib.sha256(key.encode()).hexdigest()[:24]


def parse_date(value):
    """Return sortable time and original precision. Never invent a publication time."""
    if not value or not isinstance(value, str):
        return None
    try:
        dt = datetime.fromisoformat(value.strip())
    except ValueError:
        try:
            dt = parsedate_to_datetime(value)
        except (ValueError, TypeError, OverflowError, IndexError):
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=TZ)
    ts = int(dt.timestamp())
    if ts < 631152000 or ts > time.time() + 3600:
        return None
    return ts, "day" if len(value.strip()) == 10 else "time"


@dataclass
class Item:
    title: str
    url: str
    source: str
    date: str
    summary: str = ""
    original: str = ""
    authors: str = ""
    credit: str = ""
    kind: str = "news"
    precision: str = ""
    story: str = ""
    severity: str = ""
    quality: int = 1
    priority: int = 0
    track: str = ""
    tags: list[str] = field(default_factory=list)
    id: str = ""
    published: int = 0
    day: str = ""

    def normalize(self):
        self.title = clean(self.title, 300)
        self.url = valid_url(self.url)
        self.credit = valid_url(self.credit)
        parsed = parse_date(self.date)
        if not parsed or not self.title or not self.url:
            return False
        self.id = identity(self.url)
        self.published = parsed[0]
        self.day = localday(self.published)
        self.precision = self.precision or parsed[1]
        self.summary = clean(self.summary, 1100 if self.kind == "paper" else 480)
        self.original = clean(self.original, 320)
        self.authors = clean(self.authors, 420)
        self.source = clean(self.source, 95) or urlsplit(self.url).hostname
        if self.kind == "paper" and self.source.lower().startswith("arxiv"):
            self.source = "arXiv"
        self.story = clean(self.story, 100)
        if self.original == self.title:
            self.original = ""
        return True

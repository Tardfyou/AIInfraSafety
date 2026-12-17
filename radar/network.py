"""Fetch configured HTTPS endpoints with bounded responses and conditional reads."""

from __future__ import annotations

import gzip
import io
import json
import threading
import time
from dataclasses import dataclass
from email.utils import parsedate_to_datetime
from http.client import IncompleteRead, RemoteDisconnected
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

MAX_BYTES = 7 * 1024 * 1024


class RemoteError(RuntimeError):
    def __init__(self, message, retry=0):
        self.retry = retry
        super().__init__(message)


class RedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme != "https":
            raise RemoteError("拒绝非 HTTPS 跳转")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


@dataclass
class Response:
    body: bytes
    etag: str = ""
    modified: str = ""
    unchanged: bool = False


def retry_seconds(headers):
    value = headers.get("Retry-After", "")
    try:
        if value.isdecimal():
            return int(value)
        if value:
            return max(0, int(parsedate_to_datetime(value).timestamp() - time.time()))
        if headers.get("X-RateLimit-Remaining") == "0":
            return max(0, int(headers.get("X-RateLimit-Reset", "0")) - int(time.time()) + 10)
    except (ValueError, TypeError, OverflowError):
        pass
    return 0


class Http:
    def __init__(self):
        self.lock = threading.Lock()
        self.last = {}
        self.pause_until = {}

    def fetch(self, url, *, payload=None, state=None):
        # One short retry for interrupted reads, never for explicit HTTP refusals.
        for attempt in range(2):
            try:
                return self._once(url, payload, state)
            except (
                URLError,
                TimeoutError,
                IncompleteRead,
                RemoteDisconnected,
                ConnectionError,
            ) as exc:
                if attempt or payload:
                    raise RemoteError("网络中断或超时") from exc
                time.sleep(1.5)

    def _once(self, url, payload, state):
        parts = urlsplit(url)
        if parts.scheme != "https" or not parts.hostname or parts.username:
            raise ValueError("仅支持 HTTPS 信源")
        host = parts.hostname
        # Space out requests to each provider, even at startup.
        gap = {
            "rss.arxiv.org": 3.2,
            "api.github.com": 1.1,
            "raw.githubusercontent.com": 0.32,
            "aisafetyhot.com": 1.1,
        }.get(host, 0)
        if gap:
            with self.lock:
                due = max(time.monotonic(), self.last.get(host, 0) + gap)
                self.last[host] = due
            time.sleep(max(0, due - time.monotonic()))
        wait = int(self.pause_until.get(host, 0) - time.time())
        if wait > 0:
            raise RemoteError("信源要求稍后重试", wait)
        headers = {
            "User-Agent": "InfraSafetyLocal/1.0 (personal RSS reader)",
            "Accept-Encoding": "gzip",
            "Accept": "application/rss+xml, application/atom+xml, application/xml, application/json, text/plain, */*;q=0.1",
        }
        post = None
        if payload:
            post = json.dumps(payload).encode()
            headers.update(
                {
                    "Content-Type": "application/json",
                    "Accept": "application/json, text/event-stream",
                }
            )
        if host == "api.github.com":
            headers["Accept"] = "application/vnd.github+json"
        if state and state.get("etag"):
            headers["If-None-Match"] = state["etag"]
        if state and state.get("modified"):
            headers["If-Modified-Since"] = state["modified"]
        req = Request(url, data=post, headers=headers)
        try:
            with build_opener(RedirectHandler).open(req, timeout=18) as resp:
                buf = resp.read(MAX_BYTES + 1)
                if len(buf) > MAX_BYTES:
                    raise RemoteError("响应过大")
                if resp.headers.get("Content-Encoding", "").lower() == "gzip":
                    with gzip.GzipFile(fileobj=io.BytesIO(buf)) as f:
                        buf = f.read(MAX_BYTES + 1)
                if len(buf) > MAX_BYTES:
                    raise RemoteError("解压后响应过大")
                return Response(
                    buf,
                    resp.headers.get("ETag", ""),
                    resp.headers.get("Last-Modified", ""),
                )
        except HTTPError as e:
            e.close()
            if e.code == 304:
                return Response(b"", unchanged=True)
            retry = retry_seconds(e.headers)
            if e.code == 429:
                retry = max(retry, 900)
            if retry:
                self.pause_until[host] = time.time() + retry
            raise RemoteError(f"HTTP {e.code}", retry) from None

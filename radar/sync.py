"""One in-process poller. File lock also excludes concurrent CLI refreshes."""

from __future__ import annotations

import fcntl
import logging
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from contextlib import contextmanager

from . import db
from .collect import Result, collect
from .config import DATA, SETTINGS, SOURCES
from .network import Http, RemoteError

log = logging.getLogger(__name__)


@contextmanager
def exclusive():
    with (DATA / ".sync.lock").open("a") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as e:
            raise RuntimeError("已有同步正在执行") from e
        yield


def eligible(source, old, now, manual):
    if now >= old.get("next_at", 0):
        return True
    if not manual or old.get("failures"):
        return False
    floor = {"advisory": 3600, "archive": 3600, "arxiv": 3600, "hot": 900}.get(
        source.type, 600
    )
    return now - old.get("checked", 0) >= max(SETTINGS["manual_cooldown"], floor)


def persist(source, old, result):
    now = int(time.time())
    failure = (old.get("failures", 0) + 1) if result.error else 0
    delay = (
        max(result.retry, min(300 * 2 ** min(6, failure - 1), 14400))
        if failure
        else source.minutes * 60
    )
    added = 0
    with db.session() as conn:
        conn.execute("BEGIN IMMEDIATE")
        for item in result.items:
            added += db.store(conn, item, source.id, now)
        for key, value in result.checkpoints.items():
            db.put(conn, key, value)
        reuse = result.unchanged or (result.error and not result.received)
        success = old.get("success", 0) if failure else now
        conn.execute(
            """INSERT OR REPLACE INTO sync
          (id,checked,success,next_at,failures,error,received,matched,added,etag,modified)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (
                source.id,
                now,
                success,
                now + delay,
                failure,
                result.error,
                old.get("received", 0) if reuse else result.received,
                old.get("matched", 0) if reuse else len(result.items),
                added,
                old.get("etag", "") if result.unchanged else result.etag,
                old.get("modified", "") if result.unchanged else result.modified,
            ),
        )
    if result.error:
        log.warning("%s 读取失败 %s，%d 秒后重试", source.name, result.error, delay)
    else:
        log.info(
            "%s · 读取 %d，命中 %d，新增 %d",
            source.name,
            result.received,
            len(result.items),
            added,
        )
    return added


class Sync:
    def __init__(self, http=None, sources=None):
        self.sources = SOURCES if sources is None else sources
        self.http = http or Http()
        self.condition = threading.Condition()
        self.manual = False
        self.running = False
        self.heartbeat = int(time.time())
        self.thread = None
        self.completed = 0
        self.total = 0
        self.problem = ""

    def start(self):
        self.thread = threading.Thread(target=self.loop, name="reader-sync", daemon=True)
        self.thread.start()

    def due(self, manual=False):
        now = int(time.time())
        with db.session() as conn:
            previous = {s.id: db.state(conn, s.id) for s in self.sources.values()}
        return [
            (s, previous[s.id])
            for s in self.sources.values()
            if eligible(s, previous[s.id], now, manual)
        ]

    def request(self):
        with self.condition:
            if self.running or self.manual:
                return "running"
            if not self.due(True):
                return "recent"
            self.manual = True
            self.condition.notify()
            return "queued"

    def loop(self):
        while True:
            with self.condition:
                trigger = "manual" if self.manual else "timer"
                self.manual = False
                self.running = True
            try:
                self.heartbeat = int(time.time())
                self.run(trigger)
                db.backup()
                self.problem = ""
            except Exception as exc:
                self.problem = f"同步或备份异常（{type(exc).__name__}）"
                log.exception("服务维护失败")
            finally:
                self.heartbeat = int(time.time())
                with self.condition:
                    self.running = False
                    self.condition.wait_for(lambda: self.manual, timeout=45)

    def run(self, trigger="cli"):
        with exclusive():
            queue = self.due(trigger in ("manual", "cli"))
            self.completed = 0
            self.total = len(queue)
            if not queue:
                return {"processed": 0, "added": 0, "failed": 0}
            start = int(time.time())
            added = failed = 0
            with ThreadPoolExecutor(max_workers=5, thread_name_prefix="feed") as pool:
                futures = {
                    pool.submit(collect, self.http, source, old): (source, old)
                    for source, old in queue
                }
                for future in as_completed(futures):
                    self.heartbeat = int(time.time())
                    source, old = futures[future]
                    try:
                        result = future.result()
                    except Exception as exc:
                        msg = (
                            str(exc)[:100]
                            if isinstance(exc, (RemoteError, ValueError))
                            else type(exc).__name__
                        )
                        result = Result(
                            error=msg or "信源响应异常", retry=getattr(exc, "retry", 0)
                        )
                        log.debug("信源异常", exc_info=True)
                    added += persist(source, old, result)
                    failed += int(bool(result.error))
                    self.completed += 1
            with db.session() as conn:
                conn.execute(
                    "INSERT INTO runs(started,finished,added,failed,processed,trigger) VALUES (?,?,?,?,?,?)",
                    (start, int(time.time()), added, failed, self.total, trigger),
                )
                conn.execute(
                    "DELETE FROM runs WHERE id <= (SELECT COALESCE(MAX(id),0)-300 FROM runs)"
                )
            return {"processed": self.total, "added": added, "failed": failed}

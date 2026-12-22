"""Local Flask API served by Waitress. No general-purpose URL fetching or remote assets."""

from __future__ import annotations

import base64
import gzip
import hashlib
import time
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit

from flask import Flask, Response, abort, g, jsonify, render_template, request

from . import (
    batches,
    catalog,
    curation,
    db,
    exports,
    library,
    login,
    plans,
    references,
    review,
    shelf,
    study,
    subjects,
    transfer,
    translate,
    workspace,
)
from .config import SOURCES, VERSION, localday
from .sync import Sync


def status(conn, sync, translator, full=False):
    states = {
        r["id"]: dict(r) for r in conn.execute("SELECT * FROM sync") if r["id"] in SOURCES
    }
    available = sum(bool(v["success"]) and not v["failures"] for v in states.values())
    failed = sum(bool(v["failures"]) for v in states.values())
    latest = max((v["success"] for v in states.values()), default=0)
    latest_run = conn.execute("SELECT * FROM runs ORDER BY id DESC LIMIT 1").fetchone()
    result = {
        "version": VERSION,
        "day": localday(),
        "sources": len(SOURCES),
        "healthy": available,
        "errors": failed,
        "last": latest,
        "last_run": dict(latest_run) if latest_run else {},
        "running": sync.running or sync.manual,
        "problem": sync.problem,
        "completed": sync.completed,
        "total": sync.total,
        "translation": {
            "enabled": translate.ENABLED,
            "active": translator.active,
            "problem": translator.problem,
            "count": conn.execute(
                "SELECT count(*) FROM translations WHERE zh_title!=''"
            ).fetchone()[0],
        },
    }
    if full:
        result["channels"] = []
        numbers = dict(
            conn.execute("""SELECT source_id,count(*) FROM channels c JOIN personal i ON c.item_id=i.id
                                  WHERE i.hidden_at=0 GROUP BY source_id""").fetchall()
        )
        for k, s in SOURCES.items():
            website = s.url
            if s.type == "advisory":
                website = f"https://github.com/{s.name}/security/advisories"
            record = {
                x: v
                for x, v in states.get(k, {}).items()
                if x not in ("id", "etag", "modified")
            }
            result["channels"].append(
                dict(
                    id=k,
                    name=s.name,
                    type=s.type,
                    track=s.track,
                    minutes=s.minutes,
                    count=numbers.get(k, 0),
                    url=website,
                    **record,
                )
            )
        result["runs"] = [
            dict(r) for r in conn.execute("SELECT * FROM runs ORDER BY id DESC LIMIT 8")
        ]
    return result


@lru_cache(maxsize=64)
def compressed_asset(content):
    return gzip.compress(content, compresslevel=6, mtime=0)


def encode_asset(response):
    """Set types missing on slim images and compress only public code and CSS."""
    if request.endpoint != "static":
        return
    # The production Python image has no system MIME database. Don't change
    # the type of error pages returned for missing static files.
    if response.status_code in (200, 206):
        if request.path.endswith(".webp"):
            response.mimetype = "image/webp"
        elif request.path.endswith(".woff2"):
            response.mimetype = "font/woff2"
    if response.mimetype not in {
        "text/css",
        "application/javascript",
        "text/javascript",
    }:
        return
    response.vary.add("Accept-Encoding")
    if (
        response.status_code != 200
        or request.method not in ("GET", "HEAD")
        or request.headers.get("Range")
        or response.headers.get("Content-Encoding")
        or not 1024 <= (response.content_length or 0) <= 256 * 1024
        or request.accept_encodings["gzip"] <= 0
    ):
        return
    response.direct_passthrough = False
    content = response.get_data()
    body = compressed_asset(content)
    if len(body) < len(content):
        response.set_data(body)
        response.headers["Content-Encoding"] = "gzip"
        response.headers.pop("Accept-Ranges", None)
        etag, _ = response.get_etag()
        if etag:
            response.set_etag(etag, weak=True)


def create_app(sync=None, translator=None, *, auth_settings=None, provider=None):
    app = Flask(__name__, static_url_path="/assets", static_folder="static")
    # A simultaneous network interruption can drop all separate CSS/JS responses.
    # Pin only this immutable, local theme and retry script in the HTML policy.
    boot = (Path(app.static_folder) / "theme.js").read_text(encoding="utf-8")
    digest = base64.b64encode(hashlib.sha256(boot.encode()).digest()).decode("ascii")
    app.jinja_env.globals["reader_bootstrap"] = boot
    app.config.update(
        MAX_CONTENT_LENGTH=32000, TRUSTED_HOSTS=["localhost", "127.0.0.1", "[::1]"]
    )
    app.json.ensure_ascii = False
    sync = sync or Sync()
    translator = translator or translate.Translator()
    login.configure(app, auth_settings, provider)
    app.register_blueprint(workspace.api)
    app.register_blueprint(curation.api)
    app.extensions["reading_transfers"] = transfer.Transfers()
    # This single-reader process exposes an opaque change marker to its own tabs
    # and devices. No record IDs, notes or preferences travel in the marker.
    app.extensions["reader_revision"] = str(time.time_ns())
    undo = batches.UndoBuffer()

    @app.before_request
    def local():
        if request.content_length and request.content_length > 32000:
            abort(413)
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            origin = request.headers.get("Origin")
            if (origin and urlsplit(origin).netloc != request.host) or request.headers.get(
                "Sec-Fetch-Site", "same-origin"
            ) != "same-origin":
                abort(403)
            if not request.is_json or request.headers.get("X-Reader") != "local":
                abort(403)

    @app.after_request
    def protections(response):
        encode_asset(response)
        if (
            request.method in ("POST", "PATCH", "DELETE")
            and request.path.startswith("/api/")
            and request.path != "/api/sync"
            and not request.path.startswith("/api/account/")
            and 200 <= response.status_code < 300
            and (
                request.path != "/api/reading/transfer"
                or request.get_json().get("action") == "merge"
            )
        ):
            revision = str(time.time_ns())
            app.extensions["reader_revision"] = revision
            response.headers["X-Reader-Revision"] = revision
        form_action = "https://github.com" if request.endpoint == "auth.setup" else "'self'"
        response.headers.update(
            {
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "no-referrer",
                "X-Frame-Options": "DENY",
                "Cross-Origin-Resource-Policy": "same-origin",
                "Content-Security-Policy": f"default-src 'self'; script-src 'self' 'sha256-{digest}'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action "
                + form_action,
                "Cache-Control": "no-cache"
                if request.path.startswith("/assets/")
                else "no-store",
            }
        )
        return response

    @app.errorhandler(ValueError)
    @app.errorhandler(OverflowError)
    def invalid_input(_):
        return jsonify(error="参数格式不正确"), 400

    @app.errorhandler(shelf.NoteConflict)
    def note_changed(_):
        return jsonify(
            error="另一台设备已更新笔记，请对照两个版本后再保存", code="note_conflict"
        ), 409

    @app.errorhandler(review.CardConflict)
    def card_changed(_):
        return jsonify(error="卡片已更新，请刷新复习列表", code="card_conflict"), 409

    @app.get("/")
    @app.get("/zh")
    def index():
        return render_template("index.html")

    @app.get("/healthz")
    def health():
        with db.session() as conn:
            conn.execute("SELECT 1 FROM items LIMIT 1").fetchone()
        if sync.thread and (not sync.thread.is_alive() or time.time() - sync.heartbeat > 900):
            return jsonify(ok=False, reason="同步线程异常"), 503
        return jsonify(ok=True)

    @app.get("/api/status")
    def sync_status():
        with db.session() as conn:
            result = status(conn, sync, translator, request.args.get("full") == "1")
            result["reader_revision"] = app.extensions["reader_revision"]
            result["can_curate"] = curation.allowed()
            if g.get("device"):
                result["account"] = {"login": g.device["login"], "role": "owner"}
            return jsonify(result)

    @app.post("/api/sync")
    def refresh():
        state = sync.request()
        return jsonify(state=state), 202 if state == "queued" else 200

    @app.get("/api/overview")
    def overview():
        with db.session() as conn:
            return jsonify(
                **library.overview(conn, since=int(request.args.get("since", 0))),
                workspace=study.badges(conn),
            )

    @app.get("/api/hot")
    def hot():
        with db.session() as conn:
            groups = library.hotspots(conn, request.args)
            return jsonify(items=groups, total=len(groups))

    @app.get("/api/items")
    def items():
        with db.session() as conn:
            return jsonify(library.listing(conn, request.args))

    @app.get("/api/library")
    def reading_paths():
        with db.session() as conn:
            paths = catalog.index(conn)
            requested = request.args.get("topic")
            for guide in paths:
                if guide["slug"] == requested:
                    guide["recent"] = subjects.recent(conn, requested, guide["track"])
            venues = [
                dict(row)
                for row in conn.execute("""SELECT venue,count(*) n FROM personal
                 WHERE hidden_at=0 AND topic IS NOT NULL AND venue!='arXiv'
                 GROUP BY venue ORDER BY n DESC,venue""")
            ]
            return jsonify(
                paths=paths,
                shelf=shelf.info(conn),
                venues=venues,
                plan=plans.active(conn),
                examples=len(plans.EXAMPLES),
            )

    @app.get("/api/shelf")
    def bookshelf():
        with db.session() as conn:
            return jsonify(shelf.info(conn))

    @app.post("/api/folders")
    @app.route("/api/folders/<folder_id>", methods=["PATCH", "DELETE"])
    def folders(folder_id=None):
        with db.session() as conn:
            return jsonify(shelf.folder(conn, request.method, request.get_json(), folder_id))

    @app.post("/api/bulk")
    def batch():
        with db.session() as conn:
            return jsonify(undo.apply(conn, request.get_json()))

    @app.get("/api/citations.bib")
    def citations():
        with db.session() as conn:
            content = references.citations(conn, request.args)
            if not content:
                return jsonify(error="没有匹配的文献"), 404
            return Response(
                content,
                content_type="application/x-bibtex; charset=utf-8",
                headers={"Content-Disposition": 'attachment; filename="AIInfraSafety.bib"'},
            )

    @app.get("/api/reading.json")
    def private_export():
        with db.session() as conn:
            records = [
                library.export(r)
                for r in conn.execute(f"""SELECT {library.FIELDS}
                FROM {library.VIEW} WHERE i.id IN
                 (SELECT item_id FROM reading WHERE account=reader_id()
                  UNION SELECT item_id FROM cards WHERE account=reader_id()
                  UNION SELECT item_id FROM comparison WHERE account=reader_id())
                 ORDER BY changed_at DESC""")
            ]
            out = jsonify(
                date=localday(),
                folders=shelf.info(conn)["folders"],
                records=records,
                **study.portable(conn),
            )
            out.headers["Content-Disposition"] = (
                'attachment; filename="my-reading-library.json"'
            )
            return out

    @app.route("/api/items/<item_id>", methods=["GET", "PATCH"])
    def single(item_id):
        with db.session() as conn:
            item = (
                library.change(conn, item_id, request.get_json())
                if request.method == "PATCH"
                else library.detail(conn, item_id)
            )
            if not item:
                return jsonify(error="找不到此条目"), 404
            return jsonify(item)

    @app.get("/api/daily")
    def daily():
        with db.session() as conn:
            items = library.digest(
                conn, request.args.get("day", localday()), request.args.get("track", "")
            )
            return jsonify({**items, "days": library.days(conn)})

    @app.get("/daily/<when>.md")
    def daily_file(when):
        with db.session() as conn:
            body = exports.markdown(conn, when, request.args.get("track", ""))
        return Response(
            body,
            mimetype="text/markdown",
            headers={
                "Content-Disposition": f'attachment; filename="AIInfraSafety-{when}.md"'
            },
        )

    @app.get("/feed.xml")
    def feed():
        with db.session() as conn:
            return Response(
                exports.rss(conn, request.args, request.host_url),
                mimetype="application/rss+xml",
            )

    return app

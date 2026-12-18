"""Verify persistent HTTPS browser profiles with a fake identity provider and temporary DB."""

import logging
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path
from threading import Thread
from unittest.mock import patch
from urllib.parse import urlencode

from flask import Flask, redirect, request
from playwright.sync_api import expect, sync_playwright
from werkzeug.serving import make_server

from radar import db, identity, login
from radar.web import create_app


class TestProvider:
    requests = 0

    def identity(self, client, callback, code, verifier):
        assert client[0] == "test-client"
        assert code == "test-authorization" and identity.pkce(verifier) == self.challenge
        self.requests += 1
        return {"login": "reader-test", "id": 1001}

    def authorize(self):
        assert request.args["redirect_uri"] == self.callback
        self.challenge = request.args["code_challenge"]
        return redirect(
            self.callback
            + "?"
            + urlencode({"code": "test-authorization", "state": request.args["state"]})
        )


@contextmanager
def identity_site(root):
    cert, key = root / "certificate.pem", root / "key.pem"
    subprocess.run(
        [
            "openssl",
            "req",
            "-x509",
            "-newkey",
            "ec",
            "-pkeyopt",
            "ec_paramgen_curve:P-256",
            "-nodes",
            "-days",
            "1",
            "-subj",
            "/CN=127.0.0.1",
            "-addext",
            "subjectAltName=IP:127.0.0.1",
            "-out",
            str(cert),
            "-keyout",
            str(key),
        ],
        stderr=subprocess.DEVNULL,
        check=True,
    )
    provider = TestProvider()
    server = make_server(
        "127.0.0.1", 0, create_app(), ssl_context=(str(cert), str(key)), threaded=True
    )
    url = f"https://127.0.0.1:{server.server_port}"
    settings = identity.Settings(url, 1001)
    provider.callback = settings.callback
    mock = Flask("identity_fixture")
    mock.add_url_rule("/authorize", view_func=provider.authorize)
    github = make_server(
        "127.0.0.1", 0, mock, ssl_context=(str(cert), str(key)), threaded=True
    )
    Thread(target=github.serve_forever, daemon=True).start()
    server.app = create_app(auth_settings=settings, provider=provider)
    vault = server.app.extensions["accounts"]
    vault.register(
        {"owner": {"id": 1001}, "client_id": "test-client", "client_secret": "fixture-only"}
    )
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with patch.object(
            login, "AUTHORIZE_URL", f"https://localhost:{github.server_port}/authorize"
        ):
            yield url, server, settings, provider, vault
    finally:
        github.shutdown()
        github.server_close()
        server.shutdown()
        server.server_close()


def start(root):
    with (
        identity_site(root) as (url, server, settings, provider, vault),
        sync_playwright() as p,
    ):

        def page(profile):
            ctx = p.chromium.launch_persistent_context(
                root / profile, headless=True, ignore_https_errors=True
            )
            ctx.set_default_timeout(8000)
            return ctx, ctx.pages[0]

        first, tab = page("profile1")
        tab.route("**/assets/login.js", lambda route: route.abort("connectionreset"), times=1)
        tab.goto(url)
        expect(tab.locator("h1")).to_have_text("登录阅读站")
        tab.locator("[data-illustration=agent]").click()
        expect(tab.locator(".specimen canvas")).to_have_attribute("data-model", "agent")
        assert provider.requests == 0
        tab.locator("a.primary").click()
        expect(tab.locator(".profile")).to_contain_text("reader-test")
        for width, height in [(981, 630), (1440, 960), (1366, 768), (1280, 720)]:
            tab.set_viewport_size({"width": width, "height": height})
            expect(tab.locator(".profile")).to_be_in_viewport(ratio=1)
            expect(tab.locator("#bottom .theme-picker")).to_be_in_viewport(ratio=1)
            if height >= 720:
                expect(tab.locator("#nav [data-work=settings]")).to_be_in_viewport(ratio=1)
        tab.goto(url + "/#library?topic=serving")
        tab.locator(".pick h3 button").first.click()
        # Exercise both sides of an interrupted write in this disposable database.
        deliveries = []

        def interrupt_note(route):
            req = route.request
            if req.method != "PATCH" or "note" not in req.post_data_json:
                return route.continue_()
            deliveries.append(req.post_data_json["note"])
            if len(deliveries) == 1:
                return route.abort("connectionreset")
            if len(deliveries) == 3:
                assert route.fetch().ok
                return route.abort("connectionreset")
            return route.continue_()

        tab.route("**/api/items/*", interrupt_note)
        tab.locator("#note").fill("第一版")
        tab.locator("#notes button").click()
        expect(tab.locator("#note-status")).to_have_text("已保存至本机")
        tab.locator("#note").fill("阅读进度跨设备验证")
        tab.locator("#notes button").click()
        expect(tab.locator("#note-status")).to_have_text("已保存至本机")
        assert deliveries == ["第一版", "第一版", "阅读进度跨设备验证"]
        expect(tab.locator("#notes")).to_have_attribute("data-revision", "2")
        tab.unroute("**/api/items/*", interrupt_note)
        tab.locator("#drawer [data-state=archived]").click()
        expect(tab.locator("#drawer [data-state=archived]")).to_have_text("取消归档")
        first.close()
        # Recreate the Flask app and launch the same browser profile from disk.
        server.app = create_app(auth_settings=settings, provider=provider)
        first, tab = page("profile1")
        tab.goto(url)
        expect(tab.locator(".profile")).to_contain_text("reader-test")
        assert provider.requests == 1
        # Losing one static module should not require another login or lose the reading destination.
        tab.route(
            "**/assets/workviews.js",
            lambda route: route.abort("internetdisconnected"),
            times=1,
        )
        # Use a new document, not a hash-only navigation that reuses cached modules.
        tab.goto(url + "/zh#plans?program=serving")
        expect(tab.locator(".chapter-item")).to_have_count(8)
        assert provider.requests == 1
        blocked = []

        def interrupt_asset(route):
            blocked.append(route.request.url.rsplit("/", 1)[-1])
            route.abort("connectionreset")

        for asset in ("app.js", "ui.css", "visual.css", "atlas.css"):
            tab.route("**/assets/" + asset, interrupt_asset, times=1)
        tab.goto(url + "/#library?topic=kv")
        expect(tab.locator(".path-intro h2")).to_contain_text("KV 缓存", timeout=10000)
        assert sorted(blocked) == ["app.js", "atlas.css", "ui.css", "visual.css"]
        assert (
            tab.evaluate("getComputedStyle(document.querySelector('#stage')).display")
            != "none"
        )
        assert provider.requests == 1
        second, other = page("profile2")
        other.goto(url + "/#saved?shelf=archive")
        expect(other.locator("h1")).to_have_text("登录阅读站")
        other.locator("a.primary").click()
        expect(other.locator(".profile")).to_contain_text("reader-test")
        expect(other.locator(".my-excerpt")).to_have_text("阅读进度跨设备验证")
        assert provider.requests == 2
        tab.locator(".profile").click()
        expect(tab.locator(".device")).to_have_count(2)
        tab.once("dialog", lambda dialog: dialog.accept())
        tab.locator("[data-revoke=others]").click()
        expect(tab.locator(".device")).to_have_count(1)
        other.reload()
        expect(other.locator("h1")).to_have_text("登录阅读站")
        tab.reload()
        expect(tab.locator(".profile")).to_contain_text("reader-test")
        first.close()
        second.close()


if __name__ == "__main__":
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as d, patch.object(db, "DATA", Path(d) / "data"):
        db.init(include_guides=True)
        start(Path(d))
    print("Persistent browser login, shared library and per-device revocation passed")

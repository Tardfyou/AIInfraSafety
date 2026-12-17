"""Optional GitHub-only login. Enabled by the site URL and pinned GitHub numeric ID."""

from __future__ import annotations

import json
from urllib.parse import urlencode, urlsplit

from flask import (
    Blueprint,
    abort,
    g,
    jsonify,
    make_response,
    redirect,
    render_template,
    request,
)

from .identity import COOKIE, DAY, FLOW_COOKIE, Accounts, AuthError, GitHub, Settings, pkce

AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
ERRORS = {
    "denied": "这个 GitHub 账号没有访问权限。请切换到站点所有者的账号。",
    "wrong_owner": "请使用部署时指定的 GitHub 账号创建应用。当前账号没有绑定权限。",
    "expired": "这次请求已过期或已使用，请在当前浏览器重新开始。",
    "cancelled": "你取消了 GitHub 授权，可以稍后再试。",
    "invalid_code": "没有收到有效的授权码，请重新开始。",
    "provider": "GitHub 暂时无法完成认证，请稍后重试。",
    "registration_failed": "GitHub 没有返回完整的应用信息，请重新绑定。",
    "already_registered": "登录应用已绑定，请使用 GitHub 登录。",
}


def set_cookie(response, name, value, seconds):
    response.set_cookie(
        name, value, max_age=seconds, httponly=True, secure=True, samesite="Lax", path="/"
    )


def configure(app, settings=None, provider=None):
    settings = settings or Settings.load()
    if settings is None:
        return
    vault = Accounts(settings)
    github = provider or GitHub()
    site = urlsplit(settings.origin)
    app.config["TRUSTED_HOSTS"] = [*app.config["TRUSTED_HOSTS"], site.hostname]
    app.extensions["accounts"] = vault
    auth = Blueprint("auth", __name__)

    @app.before_request
    def check_login():
        if request.endpoint in ("static", "health"):
            return
        public = request.host.lower() == site.netloc.lower()
        if not public:
            # Local RSS is read-only and intentionally omits all personal fields.
            if request.endpoint == "feed" and request.host.split(":")[0] in (
                "127.0.0.1",
                "localhost",
            ):
                return
            if request.method == "GET" and request.path in ("/", "/zh"):
                return redirect(settings.origin + "/", 302)
            abort(403)
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            origin = request.headers.get("Origin")
            if origin and origin != settings.origin:
                abort(403)
        if request.blueprint == "auth":
            return
        token = request.cookies.get(COOKIE, "")
        device, renew = vault.current(token)
        if device:
            g.device = device
            if renew:
                g.renew_device = token
            return
        if request.path.startswith("/api/"):
            return jsonify(error="请使用 GitHub 登录", login="/auth/login"), 401
        return redirect("/auth/login", 302)

    @app.after_request
    def renew(response):
        if g.get("renew_device"):
            set_cookie(response, COOKIE, g.renew_device, settings.days * DAY)
        return response

    @auth.get("/auth/login")
    def signin():
        device, _ = vault.current(request.cookies.get(COOKIE, ""))
        if device:
            return redirect("/", 303)
        return render_template(
            "login.html",
            mode="login" if vault.client() else "pending",
            message=ERRORS.get(request.args.get("error")),
            days=settings.days,
        )

    def invalid(reason):
        response = redirect("/auth/login?" + urlencode({"error": reason}), 303)
        set_cookie(response, FLOW_COOKIE, "", 0)
        return response

    @auth.get("/auth/github/setup")
    def setup():
        if vault.client():
            return redirect("/auth/login", 303)
        state, bind, _, ttl = vault.begin("setup")
        response = make_response(
            render_template(
                "login.html",
                mode="setup",
                message=None,
                manifest=json.dumps(settings.manifest(), separators=(",", ":")),
                state=state,
                days=settings.days,
            )
        )
        set_cookie(response, FLOW_COOKIE, bind, ttl)
        return response

    def finish_flow(kind):
        verifier = vault.finish(
            kind, request.cookies.get(FLOW_COOKIE, ""), request.args.get("state", "")
        )
        if request.args.get("error"):
            raise AuthError("cancelled")
        return request.args.get("code", ""), verifier

    @auth.get("/auth/github/registered")
    def registered():
        try:
            if vault.client():
                return redirect("/auth/login", 303)
            code, _ = finish_flow("setup")
            vault.register(github.registration(code))
            return start()
        except AuthError as exc:
            return invalid(exc.code)

    @auth.get("/auth/github")
    def start():
        client = vault.client()
        if not client:
            return redirect("/auth/github/setup", 303)
        state, bind, verifier, ttl = vault.begin("oauth")
        url = (
            AUTHORIZE_URL
            + "?"
            + urlencode(
                {
                    "client_id": client[0],
                    "redirect_uri": settings.callback,
                    "state": state,
                    "code_challenge": pkce(verifier),
                    "code_challenge_method": "S256",
                    "allow_signup": "false",
                }
            )
        )
        response = redirect(url, 303)
        set_cookie(response, FLOW_COOKIE, bind, ttl)
        return response

    @auth.get("/auth/github/callback")
    def callback():
        try:
            code, verifier = finish_flow("oauth")
            client = vault.client()
            if not client:
                raise AuthError("registration_failed")
            profile = github.identity(client, settings.callback, code, verifier)
            token = vault.create(
                profile,
                request.headers.get("User-Agent", ""),
                request.cookies.get(COOKIE, ""),
            )
            response = redirect("/", 303)
            set_cookie(response, COOKIE, token, settings.days * DAY)
            set_cookie(response, FLOW_COOKIE, "", 0)
            return response
        except AuthError as exc:
            return invalid(exc.code)

    def owner_device():
        if not g.get("device"):
            abort(403)
        return g.device["id"]

    @app.get("/api/account/devices")
    def devices():
        current = owner_device()
        return jsonify(current=current, devices=vault.devices(), days=settings.days)

    @app.post("/api/account/revoke")
    def revoke():
        current = owner_device()
        data = request.get_json()
        if not isinstance(data, dict) or not isinstance(data.get("id"), str):
            abort(400)
        target = data["id"]
        if target == "others":
            return jsonify(removed=vault.revoke(current, others=True))
        removed = vault.revoke(target)
        response = jsonify(removed=removed, logout=target == current)
        if target == current:
            g.renew_device = None
            set_cookie(response, COOKIE, "", 0)
        return response

    @app.post("/api/account/logout")
    def logout():
        vault.revoke(owner_device())
        response = jsonify(ok=True)
        g.renew_device = None
        set_cookie(response, COOKIE, "", 0)
        return response

    app.register_blueprint(auth)

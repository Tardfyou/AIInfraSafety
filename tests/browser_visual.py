"""Exercise the live motion systems using only an isolated example site."""

import argparse
import logging
import tempfile
from pathlib import Path
from threading import Thread
from unittest.mock import patch

from flask import render_template
from playwright.sync_api import expect, sync_playwright
from werkzeug.serving import make_server

from radar import db
from radar.web import create_app
from tests.browser import populate


def screenshot(page, screens, name):
    if screens:
        page.mouse.move(1, 1)
        page.wait_for_timeout(1700 if name == "login" else 750)
        page.screenshot(path=screens / (name + ".png"))


def exercise(url, screens):
    errors = []

    def watch(page):
        page.set_default_timeout(8000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        # Sample draw calls, without depending on hardware-specific pixel values.
        page.add_init_script("""(()=>{
           const original=CanvasRenderingContext2D.prototype.clearRect;
           window.paints=window.skyPaints=0;
           CanvasRenderingContext2D.prototype.clearRect=function(...args){
             if (this.canvas.isConnected) window.paints++;
             if (this.canvas.isConnected && this.canvas.matches(".sky-front")) window.skyPaints++;
             return original.apply(this,args);
           };
        })()""")
        return page

    def stable(page, counter="window.paints"):
        page.wait_for_timeout(340)
        start = page.evaluate(counter)
        page.wait_for_timeout(300)
        assert page.evaluate(counter) == start, "background scene did not stop"

    def active(page):
        start = page.evaluate("window.paints")
        page.wait_for_function("(x)=>window.paints>x+2", arg=start)

    def width(page):
        gap = page.evaluate("document.documentElement.scrollWidth-innerWidth")
        assert gap <= 0, (page.url, page.viewport_size, gap)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = watch(
            browser.new_page(viewport={"width": 1440, "height": 960}, locale="zh-CN")
        )
        loc = page.locator
        page.goto(url + "/preview-login", wait_until="networkidle")
        expect(loc("a.primary")).to_have_attribute("href", "/auth/github")
        active(page)
        screenshot(page, screens, "login")
        loc("[data-illustration=agent]").click()
        expect(loc(".specimen canvas")).to_have_attribute("data-model", "agent")
        loc(".auth-motion").click()
        stable(page)
        loc(".auth-motion").click()
        active(page)
        loc(".auth-theme").click()
        expect(loc("html")).to_have_attribute("data-theme", "dark")
        loc(".auth-theme").click()
        expect(loc("html")).to_have_attribute("data-theme", "light")
        page.wait_for_timeout(780)
        assert page.evaluate(
            "!document.documentElement.style.getPropertyValue('--wash-source')"
        )
        page.goto(url + "/#home", wait_until="networkidle")
        expect(loc(".sky-front")).to_be_visible()
        assert loc(".sky-front").get_attribute("data-renderer") in ("webgl", "canvas")
        active(page)
        initial = loc("#scan-title").get_attribute("data-open")
        loc(".sky-front").press("ArrowRight")
        assert initial != loc("#scan-title").get_attribute("data-open")
        loc(".sky-front").press("ArrowLeft")
        expect(loc("#scan-title")).to_have_attribute("data-open", initial)
        loc("[data-sky=shape]").click()
        expect(loc(".orbit-panel")).to_have_attribute("data-geometry", "ring")
        page.wait_for_timeout(870)
        loc("[data-sky=shape]").click()
        loc("[data-do=pause]").click()
        stable(page, "window.skyPaints")
        active(page)  # Seven-day chart keeps moving when only the sky is paused.
        # A background update on another device preserves the reader's chosen point
        # and camera. Compare the same paused overlay in one browser session.
        loc(".sky-front").press("ArrowRight")
        selected = loc("#scan-title").get_attribute("data-open")
        assert selected != initial
        old = loc(".sky-front").element_handle()
        overlay = loc(".sky-front").evaluate("el=>el.toDataURL()")
        response = page.request.patch(
            url + "/api/items/" + initial, headers={"X-Reader": "local"}, data={"read": True}
        )
        assert response.ok
        page.evaluate(
            "window.dispatchEvent(new StorageEvent('storage',{key:'infra-refresh'}))"
        )
        old.wait_for_element_state("hidden")
        expect(loc("#scan-title")).to_have_attribute("data-open", selected)
        stable(page, "window.skyPaints")
        assert overlay == loc(".sky-front").evaluate("el=>el.toDataURL()")
        page.locator("[data-do=pause]").click()
        loc("[data-sky=expand]").click()
        expect(loc("#skybox")).to_be_visible()
        expect(loc("#sky-index [data-orbit-row]")).to_have_count(50)
        loc("[data-sky-field=track]").select_option("infra")
        loc("[data-sky-field=kind]").select_option("paper")
        assert 0 < loc("#sky-index [data-orbit-row]").count() < 50
        for label in loc("#sky-index [data-orbit-row] small").all_text_contents():
            assert "论文" in label
        loc("[data-sky-field=track]").select_option("")
        loc("[data-sky-field=kind]").select_option("")
        screenshot(page, screens, "constellation")
        area = loc(".sky-front").bounding_box()
        x, y = area["x"] + area["width"] * 0.50, area["y"] + area["height"] * 0.45
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 90, y - 50, steps=10)
        page.mouse.up()
        loc("[data-sky=in]").click()
        loc("[data-sky=reset]").click()
        loc("#sky-index [data-orbit-row]").first.click()
        expect(loc("#drawer")).to_be_visible()
        stable(page)
        page.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        expect(loc("#skybox")).to_be_visible()
        page.keyboard.press("Escape")
        expect(loc("#skybox")).not_to_be_visible()
        expect(loc(".hero .orbit-panel")).to_have_count(1)
        active(page)

        loc("[data-week=play]").click()
        expect(loc(".hero")).to_have_attribute(
            "data-replay",
            page.evaluate(
                'document.querySelector(".day-cell").getAttribute("href").slice(-10)'
            ),
        )
        loc("[data-week=play]").click()
        expect(loc("[data-week=play]")).to_contain_text("继续回放")
        loc("[data-week=pick]").nth(2).click()
        expect(loc("[data-week=pick]").nth(2)).to_have_attribute("aria-pressed", "true")
        expect(loc(".hot-panel h2")).to_contain_text("收录")
        when = loc(".hero").get_attribute("data-replay")
        values = page.request.get(url + "/api/overview").json()
        day = next(d for d in values["week"] if d["day"] == when)
        assert [int(v) for v in loc(".orbit-panel .legend strong").all_text_contents()] == [
            day["agent"],
            day["infra"],
        ]
        loc("[data-week=clear]").click()
        expect(loc(".hot-panel h2")).to_have_text("今日焦点")
        loc("#motion").click()
        expect(loc("html")).to_have_attribute("data-motion", "still")
        stable(page)
        loc("#motion").click()
        active(page)
        page.locator("#stage").evaluate("e=>e.scrollTo(0,e.scrollHeight)")
        stable(page)
        page.locator("#stage").evaluate("e=>e.scrollTo(0,0)")
        active(page)

        page.goto(url + "/#hot")
        expect(loc(".stream-panel")).to_be_visible()
        expect(loc(".streams-graph .ribbon-lights")).to_be_visible()
        active(page)
        signal = loc(".ribbon-lights").evaluate("el=>el.toDataURL()")
        page.wait_for_timeout(240)
        assert signal != loc(".ribbon-lights").evaluate("el=>el.toDataURL()")
        loc("[data-current]").click()
        stable(page)
        loc("[data-current]").click()
        active(page)
        ribbons = loc(".stream-path")
        assert ribbons.count() > 0
        step = ribbons.first
        step.focus()
        expect(loc(".stream-footer output")).to_have_text(step.get_attribute("data-tip"))
        screenshot(page, screens, "topics")
        step.press("Enter")
        expect(loc(".query-tags")).to_be_visible()
        assert "kind=" in page.url and "tag=" in page.url

        loc("#nav [data-work=settings]").click()
        loc('[data-pref="motion"][data-value="light"]').click()
        expect(loc("html")).to_have_attribute("data-motion", "light")
        page.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        page.goto(url + "/#desk")
        expect(loc(".study-volume")).to_be_visible()
        stable(page)
        loc("#nav [data-work=settings]").click()
        loc('[data-pref="motion"][data-value="full"]').click()
        page.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        active(page)

        page.goto(url + "/#library")
        expect(loc(".study-object")).to_be_visible()
        active(page)
        loc("[data-diagram=systems]").first.wait_for()
        loc("[data-path=systems]").hover()
        loc('.reading-tabs a[href="#atlas"]').click()
        expect(loc(".cluster-label")).to_have_count(11)
        active(page)
        screenshot(page, screens, "atlas")
        loc("#map-group").select_option("2")
        expect(loc(".route-label")).to_have_count(9)
        loc(".route-label[data-map-pick=kv]").click()
        expect(loc(".chosen-route h2")).to_contain_text("KV 缓存")
        expect(loc(".map-actions .primary")).to_have_attribute("href", "#library?topic=kv")
        loc(".map-actions button").click()
        expect(loc("#drawer")).to_be_visible()
        loc("#drawer [data-read]").click()
        page.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        expect(loc(".map-progress")).to_contain_text("1 / 8")
        expect(loc("#map-group")).to_have_value("2")
        loc("[data-map=large]").click()
        expect(loc(".atlas-layout")).to_have_class("atlas-layout enlarged")
        page.keyboard.press("Escape")
        expect(loc(".atlas-layout")).to_have_class("atlas-layout")
        loc("#map-search").fill("GQA")
        loc("#map-search").press("Enter")
        expect(loc(".chosen-route h2")).to_contain_text("KV 缓存")
        loc(".related-routes button").first.click()
        expect(loc(".chosen-route h2")).not_to_contain_text("KV 缓存")
        loc("[data-map=fit]").click()
        expect(loc(".cluster-label")).to_have_count(11)
        loc("[data-map=pause]").click()
        stable(page)
        loc("[data-map=pause]").click()
        active(page)
        page.emulate_media(reduced_motion="reduce")
        expect(loc("html")).to_have_attribute("data-motion", "still")
        stable(page)
        expect(loc("[data-map=pause]")).to_be_disabled()
        loc("#map-group").select_option("8")
        expect(loc(".route-label")).to_have_count(6)
        for dest, sel in [
            ("home", ".sky-front"),
            ("desk", ".study-volume"),
            ("library", ".study-object"),
        ]:
            page.goto(url + "/#" + dest)
            expect(loc(sel)).to_be_visible()
            stable(page)
        page.emulate_media(reduced_motion="no-preference")
        active(page)
        page.close()
        for size in (320, 390, 640, 768, 884, 1024, 1300, 1660):
            pg = watch(
                browser.new_page(
                    viewport={"width": size, "height": 890},
                    locale="zh-CN",
                    is_mobile=size <= 650,
                    has_touch=size <= 650,
                )
            )
            ls = pg.locator
            pg.goto(url + "/preview-login")
            expect(ls(".identity-panel .primary")).to_be_visible()
            width(pg)
            pg.goto(url + "/#home")
            expect(ls(".sky-front")).to_be_visible()
            width(pg)
            ls("[data-sky=expand]").click()
            expect(ls("#skybox")).to_be_visible()
            assert ls("#skybox").evaluate("d=>d.scrollWidth<=d.clientWidth"), size
            ls("[data-sky=expand]").click()
            for dest, sel in [
                ("hot", ".streams-graph"),
                ("daily", ".report"),
                ("library?track=agent", ".study-lead"),
                ("atlas", ".cluster-label"),
            ]:
                pg.goto(url + "/#" + dest)
                expect(ls(sel).first).to_be_visible()
                width(pg)
            ls("#map-group").select_option("9")
            expect(ls(".route-label")).to_have_count(10)
            bounds = ls("#board-view").bounding_box()
            for box in ls(".route-label").evaluate_all(
                "nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON())"
            ):
                assert (
                    box["left"] >= bounds["x"] - 1
                    and box["right"] <= bounds["x"] + bounds["width"] + 1
                ), (size, box)
                assert (
                    box["top"] >= bounds["y"] - 1
                    and box["bottom"] <= bounds["y"] + bounds["height"] + 1
                ), (size, box)
            pg.close()
        landscape = watch(browser.new_page(locale="zh-CN", is_mobile=True, has_touch=True))
        landscape.goto(url + "/#home", wait_until="networkidle")
        landscape.locator("[data-sky=expand]").tap()
        for w, ht in [(568, 320), (667, 375), (844, 390), (320, 486), (768, 550)]:
            landscape.set_viewport_size({"width": w, "height": ht})
            expect(landscape.locator("#skybox")).to_be_visible()
            assert landscape.locator(".sky-list").evaluate("el=>el.clientHeight>100")
            assert landscape.locator(".node-5").evaluate(
                """el=>el.getBoundingClientRect().bottom <=
                       document.querySelector('.sky-zoom').getBoundingClientRect().top"""
            )
            width(landscape)
        landscape.locator("[data-sky=expand]").tap()
        landscape.set_viewport_size({"width": 844, "height": 390})
        landscape.goto(url + "/#atlas")
        landscape.locator("[data-map=large]").tap()
        expect(landscape.locator(".atlas-layout")).to_be_in_viewport(ratio=1)
        landscape.locator("[data-map=large]").tap()
        landscape.close()
        browser.close()
        fallback = p.chromium.launch(args=["--disable-webgl"])
        pg = watch(fallback.new_page(viewport={"width": 1280, "height": 900}))
        pg.goto(url + "/#home", wait_until="networkidle")
        expect(pg.locator(".sky-front")).to_have_attribute("data-renderer", "canvas")
        active(pg)
        pg.locator("[data-sky=shape]").click()
        expect(pg.locator(".orbit-panel")).to_have_attribute("data-geometry", "ring")
        pg.emulate_media(reduced_motion="reduce")
        stable(pg)
        fallback.close()
    assert not errors, errors[:12]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    opts = parser.parse_args()
    if opts.screens:
        opts.screens.mkdir(exist_ok=True, parents=True)
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as tmp, patch.object(db, "DATA", Path(tmp)):
        db.init(include_guides=True)
        populate()
        app = create_app()

        @app.get("/preview-login")
        def preview_login():
            return render_template("login.html", mode="login", message=None, days=365)

        server = make_server("127.0.0.1", 0, app, threaded=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            exercise(f"http://127.0.0.1:{server.server_port}", opts.screens)
        finally:
            server.shutdown()
            server.server_close()
    print("Visual motion, accessibility, data-linked replay and route atlas checks passed")


if __name__ == "__main__":
    main()

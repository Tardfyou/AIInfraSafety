"""End-to-end window and georeferenced scenery tests on an isolated site."""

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


def exercise(url, screens):
    errors = []

    def watch(page):
        page.set_default_timeout(9000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.add_init_script("""(()=>{
          window.counts={ground:0,sky:0,pending:0};
          if(window.Worker)window.Worker=class extends Worker{
            constructor(...args){
              super(...args);
              const send=this.postMessage.bind(this);
              this.postMessage=function(data,...args){
                if(data?.type==='paint')counts.pending++;
                return send(data,...args);
              };
              this.addEventListener('message',({data})=>{
                if(data?.type==='rendered'){
                   counts.ground+=data.passes;counts.sky++;counts.pending--;
                }
              });
            }
          }
          if(!window.WebGL2RenderingContext)return;
          const gpu=WebGL2RenderingContext.prototype;
          for(const method of ['drawElements','drawArrays']){
           const fn=gpu[method];
           gpu[method]=function(...args){
             if(this.canvas.closest('.terrain')){
                if(method==='drawElements')counts.ground++;
                if(method==='drawArrays' && args[2]===3)counts.sky++;
             }
             return fn.apply(this,args);
           };
          }
        })()""")
        return page

    def capture(pg, name):
        if screens:
            pg.mouse.move(1, 1)
            pg.wait_for_timeout(920)
            pg.screenshot(path=screens / (name + ".png"))

    def fits(pg):
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
            pg.viewport_size
        )
        assert pg.locator("#stage").evaluate("s=>s.scrollWidth<=s.clientWidth+1"), (
            pg.viewport_size
        )

    with sync_playwright() as p:
        browser = p.chromium.launch()
        pg = watch(browser.new_page(locale="zh-CN", viewport={"width": 1430, "height": 930}))
        q = pg.locator
        pg.goto(url + "/#home", wait_until="networkidle")
        expect(q(".terrain")).to_have_attribute("data-state", "3d", timeout=12000)
        assert pg.evaluate("counts.ground") >= 2
        expect(q("[data-window=back]")).to_be_disabled()
        q("#nav [href='#library']").click()
        expect(q(".study-lead")).to_be_visible()
        q("[data-window=back]").click()
        expect(q(".scenery")).to_be_visible()
        q("[data-window=forward]").click()
        expect(q(".study-lead")).to_be_visible()
        q(".side-toggle").click()
        expect(q("#side")).not_to_be_visible()
        pg.reload(wait_until="networkidle")
        expect(q("#side")).not_to_be_visible()
        q(".toolbar-nav [data-window=side]").click()
        expect(q("#side")).to_be_visible()
        q("[data-window=zoom]").click()
        expect(q("[data-window=zoom]")).to_have_attribute("aria-pressed", "true")
        pg.wait_for_function(
            "()=>document.querySelector('.shell').getBoundingClientRect().width === innerWidth"
        )
        q("[data-window=zoom]").click()
        q("#stage").evaluate("e=>e.scrollTo(0,840)")
        for action in ["mini", "close"]:
            q("[data-window=" + action + "]").click()
            expect(q("#rest")).to_be_visible()
            if action == "mini":
                q("[data-window=open]").click()
            else:
                pg.keyboard.press("Escape")
            expect(q("#rest")).not_to_be_visible()
            assert q("#stage").evaluate("e=>e.scrollTop") > 770
        q("#nav [href='#home']").click()
        expect(q(".terrain")).to_have_attribute("data-state", "3d", timeout=12000)
        q("[data-scene=expand]").click()
        expect(q("#landscape")).to_be_visible()
        expect(q("#landscape .terrain")).to_have_attribute("data-site", "fuji")
        q("[data-scene=pause]").click()
        pg.wait_for_function("()=>window.counts.pending===0")
        before = pg.evaluate("counts.sky")
        pg.wait_for_timeout(420)
        assert pg.evaluate("counts.sky") == before
        q("[data-scene=in]").click()
        expect(q("#landscape output")).to_have_text("116%")
        pg.keyboard.press("0")
        expect(q("#landscape output")).to_have_text("100%")
        before = pg.evaluate("counts.ground")
        pg.keyboard.press("ArrowLeft")
        pg.wait_for_function("value=>window.counts.ground>value", arg=before)
        pg.mouse.move(430, 310)
        pg.mouse.down()
        pg.mouse.move(605, 293, steps=7)
        pg.mouse.up()
        q("[data-scene=reset]").click()
        capture(pg, "fuji")
        q("[data-scene=pause]").click()
        for k in ["valley", "sound", "daybreak", "fuji"]:
            q("#landscape [data-scene=choose]").click()
            q("[data-site-option=" + k + "]").click()
            expect(q("#landscape .terrain")).to_have_attribute("data-site", k)
            expect(q("#landscape .terrain")).to_have_attribute(
                "data-state", "illustration" if k == "daybreak" else "3d"
            )
            if k in ("valley", "sound"):
                capture(pg, k)
        q("#landscape [data-scene=choose]").click()
        q("[data-light-option=night]").click()
        pg.keyboard.press("Escape")
        expect(q("#landscape")).to_be_visible()
        capture(pg, "fuji-night")
        pg.keyboard.press("Escape")
        expect(q("#landscape")).not_to_be_visible()
        expect(q(".scenery .terrain")).to_have_count(1)
        q(".scenery [data-scene=choose]").click()
        q("[data-site-option=sound]").click()
        pg.reload(wait_until="networkidle")
        expect(q(".terrain")).to_have_attribute("data-site", "sound")
        expect(q(".terrain")).to_have_attribute("data-state", "3d")
        assert pg.evaluate("localStorage.getItem('infra-scenery-light')") == "night"
        pg.emulate_media(reduced_motion="reduce")
        pg.wait_for_function("()=>window.counts.pending===0")
        before = pg.evaluate("counts.sky")
        pg.wait_for_timeout(440)
        assert pg.evaluate("counts.sky") == before
        pg.close()
        phone = watch(
            browser.new_page(
                locale="zh-CN",
                viewport={"width": 390, "height": 844},
                is_mobile=True,
                has_touch=True,
                reduced_motion="reduce",
            )
        )
        # Some WebKit builds support WebGL on the page and only 2D offscreen.
        phone.add_init_script("""if(window.OffscreenCanvas){
          const context = OffscreenCanvas.prototype.getContext;
          OffscreenCanvas.prototype.getContext = function(type,...args){
            return type.startsWith('webgl') ? null : context.call(this,type,...args);
          };
        }""")
        phone.goto(url + "/preview-login", wait_until="networkidle")
        expect(phone.locator(".terrain")).to_have_attribute("data-state", "poster")
        phone.locator("[data-scene=choose]").tap()
        phone.locator("[data-site-option=valley]").tap()
        phone.goto(url + "/#home", wait_until="networkidle")
        expect(phone.locator(".terrain")).to_have_attribute("data-site", "valley")
        # A truncated response should only affect the current attempt. An explicit
        # expansion should retry, even with automatic motion disabled.
        phone.route("**/valley.mesh", lambda r: r.fulfill(body=b"partial"), times=1)
        phone.locator("[data-scene=expand]").tap()
        expect(phone.locator(".scene-caption")).to_have_text("静态地形预览")
        expect(phone.locator("#landscape .terrain")).to_have_accessible_name(
            "优胜美地，静态地形预览"
        )
        phone.locator("[data-scene=exit]").tap()
        phone.locator("[data-scene=expand]").tap()
        expect(phone.locator(".terrain")).to_have_attribute("data-state", "3d")
        assert phone.evaluate("counts.ground") > 0
        touch = phone.context.new_cdp_session(phone)

        def gesture(event, *positions, y=360):
            touch.send(
                "Input.dispatchTouchEvent",
                {
                    "type": event,
                    "touchPoints": [
                        {"id": i, "x": x, "y": y} for i, x in enumerate(positions)
                    ],
                },
            )

        gesture("touchStart", 115, 275)
        gesture("touchMove", 75, 315)
        gesture("touchEnd")
        expect(phone.locator("#landscape output")).to_have_text("150%")
        before = phone.evaluate("counts.ground")
        gesture("touchStart", 170)
        gesture("touchMove", 240)
        gesture("touchEnd")
        phone.wait_for_function("n=>counts.ground>n", arg=before)
        expect(phone.locator("#landscape output")).to_have_text("150%")
        phone.locator("[data-scene=exit]").tap()
        expect(phone.locator("#landscape")).not_to_be_visible()
        for w, ht in [
            (320, 588),
            (390, 844),
            (667, 375),
            (920, 840),
            (991, 700),
            (1280, 720),
            (1680, 1000),
        ]:
            phone.set_viewport_size({"width": w, "height": ht})
            fits(phone)
            phone.locator(".scenery [data-scene=choose]").tap()
            box = phone.locator("#scene-picker")
            expect(box).to_be_visible()
            assert box.evaluate(
                "e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().bottom<=innerHeight+1"
            ), (w, ht)
            phone.keyboard.press("Escape")
        phone.set_viewport_size({"width": 390, "height": 844})
        phone.evaluate("window.scrollTo(0,0)")
        top = phone.locator(".scenery").bounding_box()["y"]
        gesture("touchStart", 265, y=top + 135)
        gesture("touchMove", 265, y=top + 35)
        gesture("touchEnd")
        phone.wait_for_function("()=>window.scrollY>20")
        touch.detach()
        phone.close()
        browser.close()
        fallback = p.chromium.launch(args=["--disable-webgl"])
        pg = watch(fallback.new_page(viewport={"width": 1280, "height": 850}))
        pg.goto(url + "/#home", wait_until="networkidle")
        expect(pg.locator(".terrain")).to_have_attribute("data-state", "poster")
        pg.locator("[data-scene=expand]").click()
        expect(pg.locator(".scene-caption")).to_have_text("静态地形预览")
        pg.keyboard.press("Escape")
        pg.locator(".open-issue").click()
        expect(pg.locator(".report")).to_be_visible()
        fallback.close()
    assert not errors, errors[:8]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--screens", type=Path)
    args = p.parse_args()
    if args.screens:
        args.screens.mkdir(exist_ok=True, parents=True)
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as tmp, patch.object(db, "DATA", Path(tmp)):
        db.init(include_guides=True)
        populate()
        app = create_app()

        @app.get("/preview-login")
        def preview_login():
            return render_template("login.html", mode="login", message=None, days=365)

        server = make_server("127.0.0.1", 0, app, threaded=True)
        runner = Thread(target=server.serve_forever, daemon=True)
        runner.start()
        try:
            exercise(f"http://127.0.0.1:{server.server_port}", args.screens)
        finally:
            server.shutdown()
            server.server_close()
    print("Window, terrain, navigation, appearance, mobile and static fallback checks passed")


if __name__ == "__main__":
    main()

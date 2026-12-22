"""Exercise the real curated library in an isolated SQLite database."""

import argparse
import logging
import tempfile
from pathlib import Path
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from werkzeug.serving import make_server

from radar import db
from radar.web import create_app


def run_pages(url, screens=None):
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 1440, "height": 1000}, locale="zh-CN")
        page.set_default_timeout(6000)
        page.on("pageerror", lambda e: errors.append(e))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(url + "/#library", wait_until="networkidle")
        assert page.locator(".path-card").count() >= 12
        if screens:
            page.wait_for_timeout(
                760
            )  # Let the entry motion settle before capturing the demo.
            page.screenshot(path=screens / "library.png")
        page.locator('.path-card[href="#library?topic=kv"]').click()
        expect(page.locator(".path-intro")).to_be_visible()
        if screens:
            page.mouse.move(0, 0)
            page.wait_for_timeout(
                760
            )  # Let the entry motion settle before capturing the demo.
            page.screenshot(path=screens / "path.png")
        with page.expect_download() as download:
            page.locator(".bib").first.click()
        assert download.value.path().read_text().count("  author = {") == 8
        page.locator('[data-do="queue-route"]').click()
        expect(page.locator("#list [data-state=queued]").first).to_have_attribute(
            "aria-pressed", "true"
        )
        page.locator(".pick h3 button").first.click()
        expect(page.locator("#drawer [data-read]")).to_have_text("标为已读")
        for name in ["缓存研究", "组会"]:
            page.locator("#drawer [data-do=new-folder]").click()
            page.locator("#drawer .folder-form input").fill(name)
            page.locator("#drawer .folder-form button").click()
            expect(
                page.locator("#drawer [data-place]").filter(has_text=name)
            ).to_contain_text(name)
        expect(page.locator("#drawer [data-place][aria-pressed=true]")).to_have_count(2)
        page.locator("#note").fill("研究假设与对照")
        page.locator("#notes button").click()
        expect(page.locator("#note-status")).to_have_text("已保存至本机")
        page.locator("#drawer [data-state=archived]").click()
        expect(page.locator("#drawer [data-state=archived]")).to_contain_text("取消归档")
        page.keyboard.press("Escape")
        expect(page.locator(".intro-action")).to_contain_text("1 /")
        page.locator('.reading-tabs [href="#saved"]').click()
        expect(page.locator(".shelf-heading")).to_contain_text("全部收藏")
        page.locator('.library-side [href*="shelf=archive"]').click()
        expect(page.locator(".shelf-heading")).to_contain_text("已归档")
        expect(page.locator(".my-excerpt")).to_contain_text("研究假设")
        page.reload(wait_until="networkidle")
        page.locator("#list h3 button").first.click()
        expect(page.locator("#note")).to_have_value("研究假设与对照")
        page.locator("#drawer [data-state=archived]").click()
        expect(page.locator("#drawer [data-state=archived]")).to_have_text("归档")
        page.keyboard.press("Escape")
        expect(page.locator("#list article")).to_have_count(0)
        page.locator('.library-side [href*="shelf=queued"]').click()
        expect(page.locator(".shelf-heading")).to_contain_text("稍后读")
        page.locator("[data-do=select]").click()
        page.locator("#choose-all").check()
        page.locator("#bulk-action").select_option(index=5)
        page.locator("[data-do=apply-bulk]").click()
        expect(page.locator(".bulk-tools")).not_to_be_visible()
        page.locator('.library-side [href*="folder="]').first.click()
        expect(page.locator(".shelf-heading")).to_contain_text("缓存研究")
        assert page.locator("#list article").count() >= 6
        page.locator("[data-do=rename-folder]").click()
        page.locator(".folder-form input").fill("精读计划")
        page.locator(".folder-form button").click()
        expect(page.locator(".shelf-heading")).to_contain_text("精读计划")
        page.once("dialog", lambda dialog: dialog.accept())
        page.locator("[data-do=delete-folder]").click()
        expect(page.locator(".shelf-heading")).to_contain_text("全部收藏")
        expect(page.locator('.library-side [href*="folder="]')).to_have_count(1)
        page.locator('.reading-tabs [href="#library"]').click()
        page.locator(".library-top #library-query input").fill("Orca")
        page.locator("#library-query button").click()
        expect(page.locator("#list h3").first).to_contain_text("Orca")
        page.goto(url + "/#library?catalog=curated")
        expect(page.locator(".pick")).to_have_count(20)
        for j in range(2, 6):
            page.locator("[data-do=more]").click()
            expect(page.locator(".pick")).to_have_count(20 * j)
        page.locator(".pick").nth(95).scroll_into_view_if_needed()
        y = page.locator("#stage").evaluate("el=>el.scrollTop")
        page.locator(".pick h3 button").nth(95).click()
        expect(page.locator("#drawer")).to_be_visible()
        page.keyboard.press("Escape")
        page.wait_for_function("() => !location.hash.includes('item=')")
        expect(page.locator(".pick")).to_have_count(100)
        page.locator(".pick .method").nth(95).click()
        expect(page.locator(".path-intro")).to_be_visible()
        page.go_back()
        expect(page.locator(".pick")).to_have_count(100)
        page.wait_for_function(
            "top => Math.abs(document.getElementById('stage').scrollTop-top)<8", arg=y
        )
        for size in (320, 390, 768, 1024, 1366):
            mobile = b.new_page(
                viewport={"width": size, "height": 940},
                is_mobile=size < 700,
                has_touch=size < 700,
            )
            mobile.on("pageerror", lambda e: errors.append(e))
            for dest, selector in [
                ("library", ".path-card"),
                ("library?topic=kv", ".path-intro"),
                ("saved", ".library-side"),
            ]:
                mobile.goto(url + "/#" + dest)
                expect(mobile.locator(selector).first).to_be_visible()
                assert mobile.evaluate("document.documentElement.scrollWidth") <= size, (
                    dest,
                    size,
                )
            mobile.close()
        b.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    args = parser.parse_args()
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as folder, patch.object(db, "DATA", Path(folder)):
        db.init(include_guides=True)
        server = make_server("127.0.0.1", 0, create_app(), threaded=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            run_pages(f"http://127.0.0.1:{server.server_port}", args.screens)
        finally:
            server.shutdown()
            server.server_close()
    print("Library browser checks passed")


if __name__ == "__main__":
    main()

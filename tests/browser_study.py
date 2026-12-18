"""Exercise a complete reading session in a throwaway local environment."""

import argparse
import logging
import re
import tempfile
import time
from pathlib import Path
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from werkzeug.serving import make_server

from radar import db
from radar.config import localday
from radar.items import Item
from radar.web import create_app
from tests.browser import populate

BIB = r"""@inproceedings{example25,
    title = {{A Synthetic {Example} Paper for Testing}},
    author = "Reader A and Reader B",
    year = 2025,
    booktitle = {Example Proceedings},
    url = {https://example.org/synthetic-journal},
    abstract = {A synthetic summary for testing.}
}
@article{dupe, title={Duplicate}, url={https://example.org/synthetic-journal}}
@misc{missing, title={No identifier}}
"""


def demo():
    populate()
    db.init(include_guides=True)


def run_pages(url, screens):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        errors = []

        def watch(page):
            page.on("pageerror", lambda e: errors.append(str(e)))

            def report(msg):
                if msg.type == "error" and "409 (CONFLICT)" not in msg.text:
                    errors.append(msg.text)

            page.on("console", report)
            page.set_default_timeout(5500)
            return page

        desktop = watch(
            browser.new_page(
                viewport={"width": 1440, "height": 1024},
                locale="zh-CN",
                timezone_id="Asia/Shanghai",
            )
        )
        loc = desktop.locator

        def go(dest, sel):
            desktop.goto(url + "/#" + dest, wait_until="networkidle")
            expect(loc(sel).first).to_be_visible()

        def snap(name):
            if screens:
                desktop.mouse.move(1, 1)
                expect(loc("#toast")).not_to_be_visible()
                desktop.wait_for_timeout(
                    760
                )  # Let the entry motion settle before capturing the demo.
                desktop.screenshot(path=screens / (name + ".png"))

        go("desk", ".work-lead")
        loc('[data-work="goal"]').click()
        loc("#goal-form input").fill("5")
        loc("#goal-form button").click()
        expect(loc(".goal-display")).to_contain_text("/ 5")
        go("plans", ".plan-grid")
        expect(loc(".plan-tile")).to_have_count(20)
        loc('a.plan-tile[href="#plans?program=serving"]').click()
        expect(loc(".chapter-item")).to_have_count(8)
        snap("plan")
        loc(".depths a").nth(1).click()
        expect(loc(".chapter-item")).to_have_count(24)
        loc("[data-plan=start]").click()
        expect(loc("[data-plan=delete]")).to_be_visible()
        loc("[data-plan=edit]").click()
        loc("#plan-form [name=title]").fill("推理系统与权限")
        loc("#plan-form select").select_option("2")
        loc("#plan-query").fill("授权与中断")
        loc('[data-pick-path="human"]').click()
        loc('#ordered [data-shift="-1"]').last.click()
        expect(loc("#ordered > div").nth(3)).to_contain_text("授权与中断")
        loc("#plan-form button[type=submit]").click()
        expect(loc(".chapter-item")).to_have_count(10)
        expect(loc(".plan-intro h2")).to_have_text("推理系统与权限")
        loc(".chapter-item [data-read]").first.click()
        expect(loc(".intro-progress")).to_contain_text("1 / 10")
        with desktop.expect_download() as dl:
            loc(".route-line .bib").click()
        assert dl.value.path().read_text().count("  title = {") == 10
        go("desk", ".plan-lead")
        expect(loc(".plan-lead")).to_contain_text("Orca")
        loc(".plan-lead a").first.click()
        loc(".chapter-item [data-read]").first.click()
        expect(loc(".intro-progress")).to_contain_text("0 / 10")
        loc("[data-plan=activate]").click()
        expect(loc("[data-plan=activate]")).to_contain_text("设为当前")
        desktop.once("dialog", lambda dialog: dialog.accept())
        loc("[data-plan=delete]").click()
        expect(loc(".plan-title")).to_be_visible()
        go("sources", "#filter-sources")
        loc("#filter-sources").fill("cs.SE")
        expect(loc(".source-table tbody tr:visible")).to_have_count(1)
        loc(".source-table [data-follow]:visible").click()
        expect(loc(".source-table [data-unfollow]:visible")).to_have_count(1)
        loc("#filter-sources").fill("")
        loc("#source-kind").select_option("watched")
        expect(loc(".source-table tbody tr:visible")).to_have_count(1)
        desktop.once("dialog", lambda dialog: dialog.accept())
        loc(".source-table [data-unfollow]").click()
        expect(loc("#source-tally")).to_contain_text("0 个信源")
        go("library", ".path-card")
        loc("[data-layout=rows]").click()
        expect(loc("#path-directory")).to_have_attribute("data-display", "rows")
        expect(loc(".path-segments").first).to_be_visible()
        loc("#path-status").select_option("done")
        expect(loc("#no-paths")).to_be_visible()
        loc("[data-work=reset-paths]").click()
        loc("#path-filter").fill("GQA")
        expect(loc("[data-path=kv]")).to_be_visible()
        expect(loc("[data-path=serving]")).not_to_be_visible()
        loc("[data-path=kv]").click()
        loc("[data-do=queue-route]").click()
        expect(loc("#list [data-state=queued][aria-pressed=true]")).to_have_count(8)
        loc("[data-undo-batch]").click()
        expect(loc("#list [data-state=queued][aria-pressed=true]")).to_have_count(0)
        loc('[data-do="select"]').click()
        loc(".pick h3 button").nth(0).click()
        loc(".pick h3 button").nth(1).click()
        expect(loc("#selection-size")).to_have_text("2 项")
        loc("#bulk-action").select_option("citations")
        with desktop.expect_download() as selected:
            loc('[data-do="apply-bulk"]').click()
        assert selected.value.path().read_text().count("  title = {") == 2
        loc("#bulk-action").select_option("new-folder")
        loc("#bulk-label").fill("缓存分享")
        loc('[data-do="apply-bulk"]').click()
        expect(loc("#list [data-save][aria-pressed=true]")).to_have_count(2)
        loc("[data-undo-batch]").click()
        expect(loc("#list [data-save][aria-pressed=true]")).to_have_count(0)
        loc(".route-line [data-follow]").click()
        expect(loc(".route-line [data-unfollow]")).to_be_visible()
        desktop.go_back()
        expect(loc("#path-filter")).to_have_value("GQA")
        expect(loc("#path-directory")).to_have_attribute("data-display", "rows")
        loc("#path-status").select_option("watch")
        expect(loc("[data-path]:visible")).to_have_count(1)
        loc("[data-path=kv]").click()
        loc(".pick [data-compare]").nth(0).click()
        expect(loc(".compare-tray b")).to_have_text("1")
        loc(".pick [data-compare]").nth(1).click()
        expect(loc(".compare-tray b")).to_have_text("2")
        loc(".pick [data-read]").first.click()
        expect(loc(".intro-action")).to_contain_text("1 / 8")
        loc(".pick [data-annotate]").nth(1).click()
        expect(loc("#note")).to_be_focused()
        expect(loc("#drawer .item-actions a").filter(has_text="PDF")).to_have_attribute(
            "href", re.compile("https://(arxiv.org/pdf|aclanthology.org)/")
        )
        key = loc("#notes").get_attribute("data-id")
        loc("#note-template").select_option("paper")
        expect(loc("#note")).to_have_value(re.compile("研究问题"))
        loc("#note").fill("比较 KV 缓存容量与推理延迟")
        loc("#note").press("Control+Enter")
        expect(loc("#note-status")).to_have_text("已保存至本机")
        loc("#label-form input").fill("组会, 复现")
        loc("#label-form input").press("Enter")
        expect(loc("#label-list button")).to_have_count(2)
        loc('[data-work="pin"]').click()
        expect(loc('[data-work="pin"]')).to_have_attribute("aria-pressed", "true")
        loc('[data-work="new-card"]').click()
        loc(".card-form textarea[name=front]").fill("GQA 如何在质量与缓存开销之间折中？")
        loc(".card-form textarea[name=back]").fill(
            "让若干查询头共享键和值投影，在相同模型与任务下对照延迟、质量和 KV 占用。"
        )
        loc(".card-form button[type=submit]").click()
        expect(loc("#item-deck summary")).to_contain_text("1 张")
        loc('[data-work="focus"]').click()
        expect(loc("#drawer")).to_have_class("focus-reading")
        loc('[data-work="focus"]').click()
        loc('[data-work="authors"]').click()
        expect(loc("#people .author-row").first).to_be_visible()
        desktop.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        loc(".compare-tray").click()
        expect(loc(".matrix tbody")).to_contain_text("比较 KV")
        expect(loc(".compare-title")).to_have_count(2)
        with desktop.expect_download() as dl:
            loc(".export-notes").click()
        assert "比较 KV" in dl.value.path().read_text()
        snap("comparison")
        go("review", "#review-one")
        desktop.keyboard.press("Space")
        expect(loc(".answer-face")).to_be_visible()
        snap("review")
        with desktop.expect_download() as download:
            loc('.deck a[href="/api/cards.tsv"]').click()
        assert "GQA 如何" in download.value.path().read_text()
        desktop.keyboard.press("3")
        expect(loc("[data-undo-card]")).to_be_visible()
        loc("[data-undo-card]").click()
        expect(loc("#review-one")).to_be_visible()
        loc('[data-work="reveal"]').click()
        loc("[data-grade=again]").click()
        expect(loc(".blank-state")).to_contain_text("下一次复习")
        loc("a[href='#review?mode=all']").first.click()
        expect(loc(".card-list article")).to_have_count(1)
        loc("[data-pause-card]").click()
        expect(loc("[data-pause-card]")).to_contain_text("恢复复习")
        loc("[data-pause-card]").click()
        expect(loc("[data-pause-card]")).to_contain_text("暂停")
        loc("[data-edit-card]").click()
        loc(".card-form textarea[name=front]").fill("如何比较 GQA 与 MQA 的效果？")
        loc(".card-form button[type=submit]").click()
        expect(loc(".card-list")).to_contain_text("GQA 与 MQA")
        with db.session() as c:
            latest = Item(
                "关于 KV Cache 生命周期的新研究",
                "https://example.org/latest-study",
                "研究动态",
                localday(),
                kind="paper",
                track="infra",
            )
            latest.normalize()
            db.store(c, latest, "example", int(time.time()) + 5)
        go("following", ".matched")
        expect(loc(".watch-filters")).to_contain_text("新收录 1")
        loc("[data-work=ack-follow]").click()
        expect(loc(".watch-filters")).to_contain_text("新收录 0")
        loc("[data-work=add-follow]").click()
        loc("#follow-form input").fill("工具调用")
        loc("#follow-form button").click()
        expect(loc(".watch-body .shelf-heading")).to_contain_text("工具调用")
        go("desk", ".desk-grid")
        expect(loc(".goal-display")).to_contain_text("1 / 5")
        expect(loc(".work-lead")).to_contain_text("GQA")
        expect(loc(".desk-line").first).to_be_visible()
        snap("desk")
        loc(".activity-grid a").last.click()
        expect(loc("#list article")).to_have_count(1)
        go("saved", "#list .personal-tag")
        loc(".library-side a").filter(has_text="组会").click()
        expect(loc("#list article")).to_have_count(1)
        loc("#list [data-annotate]").click()
        expect(loc("#note")).to_have_value("比较 KV 缓存容量与推理延迟")
        other = watch(browser.new_page(viewport={"width": 1100, "height": 900}))
        other.goto(url + "/#saved?item=" + key, wait_until="networkidle")
        other.locator("#note").fill("在另一台设备保存的内容")
        other.locator("#notes button").click()
        expect(other.locator("#note-status")).to_have_text("已保存至本机")
        loc("#note").fill("本机草稿")
        loc("#notes button").click()
        expect(loc("#note-conflict")).to_contain_text("在另一台设备保存的内容")
        loc("[data-resolve=merge]").click()
        loc("#notes button").click()
        expect(loc("#note-status")).to_have_text("已保存至本机")
        loc("[data-work=history]").click()
        expect(loc("#note-history details")).to_have_count(2)
        desktop.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        other.reload(wait_until="networkidle")
        expect(other.locator("#note")).to_have_value("在另一台设备保存的内容\n\n本机草稿")
        other.keyboard.press("Escape")
        other.goto(url + "/#saved?shelf=notes")
        expect(other.locator(".my-excerpt").first).to_contain_text("本机草稿")
        loc("#list [data-annotate]").first.click()
        loc("#note").fill("跨设备更新的检索示例")
        loc("#notes button").click()
        expect(loc("#note-status")).to_have_text("已保存至本机")
        desktop.keyboard.press("Escape")
        other.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(other.locator(".my-excerpt").first).to_contain_text("跨设备更新的检索示例")
        loc("#list [data-annotate]").first.click()
        expect(loc("#note")).to_have_value("跨设备更新的检索示例")
        other.locator("#list [data-annotate]").first.click()
        other.locator("#note").fill("采用另一版后应能退出")
        other.locator("#notes button").click()
        expect(other.locator("#note-status")).to_have_text("已保存至本机")
        loc("#note").fill("本次放弃")
        loc("#notes button").click()
        expect(loc("#note-conflict")).to_contain_text("采用另一版后应能退出")
        desktop.once("dialog", lambda dialog: dialog.accept())
        loc("[data-resolve=theirs]").click()
        expect(loc("#note")).to_have_value("采用另一版后应能退出")
        desktop.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        other.close()

        loc("[data-work=import]").click()
        loc("[data-format=file]").click()
        loc("#source-text").fill(BIB)
        loc("#import-form button").click()
        expect(loc(".preview-list input:checked")).to_have_count(1)
        expect(loc(".preview-list")).to_contain_text("重复")
        expect(loc(".preview-list")).to_contain_text("无效")
        loc("[data-work=commit-import]").click()
        expect(loc("#list")).to_contain_text("A Synthetic Example Paper")
        loc('.library-side a[href*="imported"]').click()
        expect(loc("#list article")).to_have_count(1)
        loc("[data-work=import]").click()
        loc("#import-form [name=title]").fill("Controlled example")
        loc("#import-form [name=url]").fill("https://example.org/manual")
        loc("#import-form button").click()
        loc("[data-work=commit-import]").click()
        expect(loc("#list")).to_contain_text("Controlled example")
        loc("#list h3 button").filter(has_text="Controlled example").click()
        desktop.once("dialog", lambda dialog: dialog.accept())
        loc("[data-work=remove-import]").click()
        expect(loc("#list")).not_to_contain_text("Controlled example")
        loc("[data-work=backup]").click()
        with desktop.expect_download() as backup:
            loc('#drawer a[href="/api/reading.json"]').click()
        loc("#backup-file").set_input_files(backup.value.path())
        loc("[data-work=preview-backup]").click()
        expect(loc("#transfer-result")).to_contain_text("保留本站记录")
        loc("[data-work=import-backup]").click()
        expect(loc("#transfer-result")).to_contain_text("合并完成")
        desktop.keyboard.press("Escape")
        expect(loc("#drawer")).not_to_be_visible()
        desktop.keyboard.press("Control+k")
        loc("#query").fill('title:"GQA"')
        expect(loc("#suggestions")).to_contain_text("精选路线")
        desktop.keyboard.press("ArrowDown")
        desktop.keyboard.press("Enter")
        expect(loc("#list h3").first).to_contain_text("GQA")
        expect(loc("#list h3 mark").first).to_contain_text("GQA")
        loc(".search-scopes a").filter(has_text="我的笔记").click()
        expect(loc(".search-scopes [aria-current]")).to_contain_text("我的笔记")
        expect(loc("#list h3").first).to_contain_text("GQA")
        desktop.keyboard.press("j")
        expect(loc("#list h3 button").first).to_be_focused()
        desktop.keyboard.press("?")
        expect(loc("#drawer-title")).to_contain_text("阅读偏好")
        loc('[data-pref="size"][data-value="large"]').click()
        loc('[data-pref="landing"][data-value="desk"]').click()
        desktop.keyboard.press("Escape")
        desktop.goto(url, wait_until="networkidle")
        expect(loc(".desk-grid")).to_be_visible()
        expect(loc("html")).to_have_attribute("data-size", "large")
        for width in [320, 390, 740, 820, 1024, 1366]:
            mobile = watch(
                browser.new_page(
                    viewport={"width": width, "height": 920},
                    locale="zh-CN",
                    is_mobile=width < 760,
                    has_touch=width < 760,
                    color_scheme="dark" if width in (390, 820) else "light",
                )
            )
            for dest, sel in [
                ("desk", ".work-lead"),
                ("following", ".matched"),
                ("review?mode=all", ".card-list"),
                ("compare", ".matrix"),
                ("plans", ".plan-grid"),
                ("plans?program=tools", ".chapter"),
                ("library", ".directory-tools"),
                ("saved", ".shelf-frame"),
                ("library?topic=kv", ".route-line"),
            ]:
                mobile.goto(url + "/#" + dest)
                expect(mobile.locator(sel).first).to_be_visible()
                if dest == "desk" and width == 390 and screens:
                    mobile.wait_for_timeout(
                        760
                    )  # Let the entry motion settle before capturing the demo.
                    mobile.screenshot(path=screens / "desk-mobile.png")
                gap = mobile.evaluate(
                    "document.documentElement.scrollWidth-window.innerWidth"
                )
                assert gap <= 0, (dest, width, gap)
            mobile.locator(".pick h3 button").nth(1).click()
            expect(mobile.locator("#drawer")).to_be_visible()
            assert mobile.locator("#drawer").evaluate("d=>d.scrollWidth<=d.clientWidth"), (
                width
            )
            mobile.close()
        browser.close()
        assert not errors, errors[:8]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    args = parser.parse_args()
    if args.screens:
        args.screens.mkdir(parents=True, exist_ok=True)
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as tmp, patch.object(db, "DATA", Path(tmp)):
        demo()
        server = make_server("127.0.0.1", 0, create_app(), threaded=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            run_pages(f"http://127.0.0.1:{server.server_port}", args.screens)
        finally:
            server.shutdown()
            server.server_close()
    print("Research workspace browser checks passed")


if __name__ == "__main__":
    main()

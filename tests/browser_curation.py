"""Exercise the editor as the owner of a disposable HTTPS site."""

import argparse
import logging
import tempfile
from pathlib import Path
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright

from radar import db
from tests.browser import populate
from tests.browser_login import identity_site


def exercise(root, screens=None):
    with identity_site(root) as (origin, *_), sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(
            ignore_https_errors=True, locale="zh-CN", viewport={"width": 1440, "height": 960}
        )
        tab = ctx.new_page()
        tab.set_default_timeout(7000)
        errors = []
        tab.on("pageerror", lambda err: errors.append(str(err)))
        q = tab.locator

        def cmd(action):
            return q("[data-editor=" + action + "]").first

        def field(key):
            return q(".editorial-form [name=" + key + "]")

        def submit():
            q(".editorial-form button[type=submit]").click()

        def at(v):
            expect(q("#curator")).to_have_attribute("data-version", str(v))

        def size(w, h):
            tab.set_viewport_size({"width": w, "height": h})
            assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth"), w

        def capture(name):
            if screens:
                tab.mouse.move(1, 1)
                tab.wait_for_timeout(710)
                tab.screenshot(path=screens / (name + ".png"))

        tab.goto(origin + "/#library?topic=kv")
        q("a.primary").click()
        expect(q(".curation-link")).to_be_visible()
        q(".curation-link").click()
        at(0)
        expect(q(".editor-route h2")).to_contain_text("KV 缓存")
        expect(q(".editor-row")).to_have_count(8)
        capture("editor")
        cmd("add").click()
        expect(q("#paper-editor")).to_be_visible()
        q(".citation-helper summary").click()
        q("#editor-citation").fill("""@inproceedings{sample,
         author={Sample, A and Sample, B},
         title={An illustrative reading example for a temporary site},
         year={2025},booktitle={Sample Proceedings},url={https://example.org/curation-demo}}""")
        cmd("parse").click()
        expect(field("year")).to_have_value("2025")
        expect(field("venue")).to_have_value("Sample Proceedings")
        field("name").fill("Illustration")
        field("zh").fill("隔离环境中的演示题录")
        field("method").fill("复现实验")
        field("guide").fill("这是一条临时测试题录。")
        field("question").fill("怎样阅读结果表？")
        tab.keyboard.press("Escape")
        expect(q("#drawer")).not_to_be_visible()
        cmd("resume").click()
        expect(field("question")).to_have_value("怎样阅读结果表？")
        expect(field("position")).to_have_value("9")
        submit()
        at(1)
        expect(q("#curate-drafts")).to_be_hidden()
        expect(q(".editor-row")).to_have_count(9)
        last = q(".editor-row").last
        key = last.get_attribute("data-pid")
        last.locator("[data-editor=up]").click()
        at(2)
        expect(q(".editor-row").nth(7)).to_have_attribute("data-pid", key)
        q(".editor-row").nth(7).locator("[data-editor=edit]").click()
        field("stage").select_option("3")
        field("position").select_option("1")
        field("method").fill("更新后的方法")
        submit()
        at(3)
        expect(q(".editor-row").first).to_contain_text("进阶对照")
        expect(q(".editor-row").first).to_contain_text("更新后的方法")
        q(".editor-row").first.locator("[data-open]").click()
        q("#note").fill("验证个人记录")
        q("#notes button").click()
        expect(q("#note-status")).to_have_text("已保存至本机")
        # Reproduce a refresh completing *after* the remove sheet is shown.
        tab.evaluate("""()=>{
          const nativeFetch=window.fetch;
          window.previousEditor=document.querySelector('#curator');
          window.fetch=async(...args)=>{
            const response=await nativeFetch(...args);
            if(String(args[0]).includes('/api/curation?')){
              window.fetch=nativeFetch;
              await new Promise(resolve=>{window.resumeCatalog=resolve;});
            }
            return response;
          };
        }""")
        tab.keyboard.press("Escape")
        expect(q("#drawer")).not_to_be_visible()
        expect(q(".editor-row").first).to_have_attribute("data-pid", key)
        cmd("remove").click()
        expect(cmd("confirm")).to_be_visible()
        tab.wait_for_function("()=>typeof window.resumeCatalog==='function'")
        tab.evaluate("""async()=>{
          window.resumeCatalog();
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        }""")
        assert tab.evaluate("window.previousEditor.isConnected")
        cmd("confirm").click()
        at(4)
        expect(q(".editor-row")).to_have_count(8)
        tab.reload()
        at(4)
        cmd("trash").click()
        cmd("restore").click()
        at(5)
        expect(q(".editor-row").first).to_have_attribute("data-pid", key)
        cmd("history").click()
        cmd("rollback").click()
        cmd("confirm").click()
        at(6)
        expect(q(".editor-row")).to_have_count(8)
        cmd("undo").click()
        cmd("confirm").click()
        at(7)
        q(".editor-row").first.locator("[data-open]").click()
        expect(q("#note")).to_have_value("验证个人记录")
        q("#drawer a.owner-edit").click()
        expect(field("name")).to_have_value("Illustration")
        field("topic").select_option("agency")
        expect(field("position")).to_have_value("9")
        submit()
        at(8)
        expect(q(".editor-row").last).to_have_attribute("data-pid", key)
        cmd("switch").click()
        q("#editor-filter").fill("kv")
        q('#route-options [href="#curate?topic=kv"]').click()
        expect(q(".editor-route h2")).to_contain_text("KV 缓存")
        cmd("lookup").click()
        q("[data-scope=live]").click()
        item = q("#candidates button[data-index]").first
        item.click()
        expect(field("title")).not_to_have_value("")
        tab.keyboard.press("Escape")
        expect(q("#drawer")).not_to_be_visible()
        cmd("new-route").click()
        for k, v in {
            "title": "示例路线",
            "question": "阅读问题",
            "current": "研究进展",
            "sequence": "路线说明",
            "exercise": "测试题",
            "terms": "KV 缓存，serving",
        }.items():
            field(k).fill(v)
        q("#choose-neighbor").select_option("kv")
        expect(q("[data-neighbor]")).to_have_count(1)
        submit()
        at(9)
        expect(q(".editor-route h2")).to_have_text("示例路线")
        expect(q(".editor-row")).to_have_count(0)
        cmd("route").click()
        expect(field("terms")).to_have_value("KV 缓存，serving")
        field("title").fill("示例路线（已编辑）")
        submit()
        at(10)
        expect(q(".editor-route h2")).to_have_text("示例路线（已编辑）")
        tab.goto(origin + "/#curate?topic=kv")
        expect(q(".editor-row")).to_have_count(8)
        q("[data-paper-check]").first.check()
        q("[data-paper-check]").nth(1).check()
        cmd("remove-selected").click()
        cmd("confirm").click()
        at(11)
        expect(q(".editor-row")).to_have_count(6)
        cmd("undo").click()
        cmd("confirm").click()
        at(12)
        expect(q(".editor-row")).to_have_count(8)
        # Another browser view edits this route while a form has a local draft.
        cmd("edit").click()
        field("question").fill("这份草稿应在冲突后保留。")
        other = ctx.new_page()
        other.goto(origin + "/#curate?topic=kv")
        other.locator("[data-editor=down]").first.click()
        expect(other.locator("#curator")).to_have_attribute("data-version", "13")
        other.close()
        tab.bring_to_front()
        submit()
        expect(q(".editor-error")).to_contain_text("另一台设备")
        cmd("latest").click()
        at(13)
        cmd("resume").click()
        expect(q(".draft-warn")).to_be_visible()
        expect(field("question")).to_have_value("这份草稿应在冲突后保留。")
        tab.keyboard.press("Escape")
        expect(q("#drawer")).not_to_be_visible()
        cmd("discard").click()
        expect(q("#curate-drafts")).to_be_hidden()
        # Reorder from the drag handle, then follow the updated reading order.
        first = q(".editor-row").first.get_attribute("data-pid")
        q(".editor-row .drag").first.drag_to(
            q(".editor-row").nth(2), target_position={"x": 150, "y": 18}
        )
        at(14)
        expect(q(".editor-row").nth(1)).to_have_attribute("data-pid", first)
        q(".editor-shortcuts a").click()
        expect(q(".pick").nth(1)).to_have_attribute("data-row", first)
        q(".curation-link").click()
        at(14)
        tab.goto(origin + "/#papers")
        q("#list h3 button").first.click()
        expect(q("#drawer .owner-edit")).to_have_text("加入精选路线")
        q("#drawer .owner-edit").click()
        expect(field("title")).not_to_have_value("")
        expect(field("url")).not_to_have_value("")
        tab.keyboard.press("Escape")
        expect(q("#drawer")).not_to_be_visible()
        for w, h in [
            (320, 630),
            (390, 844),
            (740, 420),
            (900, 800),
            (1024, 768),
            (1400, 860),
        ]:
            size(w, h)
            cmd("edit").click()
            expect(field("topic")).to_be_visible()
            assert q("#drawer").evaluate("el=>el.scrollWidth<=el.clientWidth"), w
            assert field("stage").evaluate("el=>el.clientHeight>=37"), w
            tab.keyboard.press("Escape")
            expect(q("#drawer")).not_to_be_visible()
        assert not errors, errors[:5]
        browser.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    args = parser.parse_args()
    if args.screens:
        args.screens.mkdir(exist_ok=True, parents=True)
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as tmp, patch.object(db, "DATA", Path(tmp) / "data"):
        db.init(include_guides=True)
        populate()
        exercise(Path(tmp), args.screens)
    print("Owner curation, drafts, ordering, undo, restore and mobile checks passed")


if __name__ == "__main__":
    main()

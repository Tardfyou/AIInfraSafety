"""Run against a temporary library. Optional screenshots contain synthetic examples only."""

import argparse
import logging
import tempfile
import time
from pathlib import Path
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from werkzeug.serving import make_server

from radar import db
from radar.config import SOURCES, localday
from radar.items import Item
from radar.topics import route
from radar.web import create_app

EXAMPLES = [
    (
        "智能体工具调用的最小权限设计与审批边界",
        "为文件访问、网络请求与代码执行分别配置权限，让每次高风险操作都能被确认和追溯。",
        "news",
    ),
    (
        "多租户推理服务中的 KV 缓存隔离",
        "从请求边界和缓存生命周期出发，讨论如何避免不同租户共享敏感上下文。",
        "paper",
    ),
    (
        "MCP 服务器身份验证与权限管理更新",
        "维护者完善客户端身份校验和授权范围检查，并给出配置变更说明。",
        "advisory",
    ),
    (
        "模型供应链安全，从权重完整性到部署审计",
        "记录模型来源与校验信息，并在每次发布时复核变更。",
        "news",
    ),
    (
        "如何评估代码助手的沙箱隔离效果",
        "联合检查文件系统、网络与工具权限，分析隔离机制的适用边界。",
        "paper",
    ),
    ("多智能体协作中的身份与审计", "通过签名和范围授权保留协作记录。", "paper"),
    ("基于上下文分离的间接提示注入防护", "区分任务指令与不受信任的外部资料。", "paper"),
    ("RAG 数据保护和访问控制设计", "把来源权限延伸到检索、推理和输出各环节。", "news"),
    (
        "智能体记忆系统的隐私保护与数据治理",
        "让记忆写入、查询与删除都能追溯用户意愿。",
        "news",
    ),
    ("分布式训练环境的完整性验证", "建立训练产物与运行环境的可信记录。", "paper"),
    ("AI 推理网关的身份验证策略", "审计服务间身份和数据访问边界。", "advisory"),
]


def populate():
    now = int(time.time())
    db.init()
    with db.session() as conn:
        for s in SOURCES:
            conn.execute(
                "INSERT INTO sync(id,checked,success,next_at) VALUES (?,?,?,?)",
                (s, now, now, now + 1200),
            )
        for j in range(58):
            title, summary, kind = EXAMPLES[j % len(EXAMPLES)]
            ts = now - 60 * (j + 1) if j < 8 else now - (1 + (j % 6)) * 86400
            if j >= len(EXAMPLES):
                title += f" · 示例 {j + 1}"
            item = Item(
                title,
                "https://example.org/" + str(j),
                ["技术观察", "系统研究", "项目公告"][j % 3],
                localday(ts),
                summary=summary,
            )
            assert item.normalize() and route(item), title
            item.priority = max(0, 15 - j)
            item.published = ts
            item.precision = "time"
            item.kind = kind
            db.store(conn, item, "example", now)


def run(url, screens, channel):
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=channel)
        desktop = browser.new_page(
            viewport={"width": 1440, "height": 990},
            timezone_id="Asia/Shanghai",
            locale="zh-CN",
        )
        desktop.set_default_timeout(5500)
        desktop.on("pageerror", lambda e: errors.append(str(e)))
        desktop.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        desktop.goto(url, wait_until="networkidle")
        expect(desktop.locator("#list article")).to_have_count(20)
        expect(desktop.locator(".topic-node")).to_have_count(6)
        expect(desktop.locator(".day-cell")).to_have_count(21)
        assert desktop.locator("#stage").evaluate("el=>el.scrollTop") == 0
        if screens:
            desktop.wait_for_timeout(1600)
            desktop.screenshot(path=screens / "overview.png")
        headline = desktop.locator(".hot-link").nth(2)
        # Playwright's hover() can auto-scroll while a row is entering the page.
        box = headline.bounding_box()
        desktop.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        expect(desktop.locator("#scan-title")).to_have_attribute(
            "data-open", headline.get_attribute("data-open")
        )
        desktop.mouse.move(1, 1)
        assert desktop.locator("#stage").evaluate("el=>el.scrollTop") == 0
        desktop.locator('[data-do="pause"]').click()
        expect(desktop.locator('[data-do="pause"]')).to_have_attribute(
            "aria-label", "播放星图动效"
        )
        current = desktop.locator("#scan-title").get_attribute("data-open")
        desktop.locator('[data-scan="1"]').click()
        assert desktop.locator("#scan-title").get_attribute("data-open") != current
        desktop.locator('[data-scan="-1"]').click()
        expect(desktop.locator("#scan-title")).to_have_attribute("data-open", current)
        desktop.locator('[data-do="more"]').click()
        expect(desktop.locator("#list article")).to_have_count(40)
        desktop.locator(".topic-node").first.click()
        expect(desktop.locator(".query-tags .chip")).to_have_count(2)
        desktop.keyboard.press("/")
        desktop.locator("#query").fill("MCP")
        desktop.locator("#query").press("Enter")
        expect(desktop.locator("#list h3").first).to_contain_text("MCP")
        desktop.locator("#list h3 button").first.click()
        expect(desktop.locator("#drawer-title")).to_contain_text("MCP")
        desktop.locator("#note").fill("本机测试笔记")
        desktop.locator("#notes button").click()
        expect(desktop.locator("#note-status")).to_have_text("已保存至本机")
        expect(desktop.locator("#drawer [data-save]")).to_have_attribute(
            "aria-pressed", "true"
        )
        desktop.locator("#drawer [data-read]").click()
        expect(desktop.locator("#drawer [data-read]")).to_have_text("标为已读")
        desktop.keyboard.press("Escape")
        expect(desktop.locator("#drawer")).not_to_be_visible()
        desktop.locator('#nav [href="#saved"]').click()
        expect(desktop.locator("#list article")).to_have_count(1)
        desktop.reload(wait_until="networkidle")
        desktop.locator("#list h3 button").first.click()
        expect(desktop.locator("#note")).to_have_value("本机测试笔记")
        desktop.locator("[data-hide]").click()
        expect(desktop.locator("#drawer")).not_to_be_visible()
        expect(desktop.locator("#list article")).to_have_count(0)
        desktop.locator('#nav [href="#hidden"]').click()
        desktop.locator("#list [data-restore]").click()
        expect(desktop.locator("#list article")).to_have_count(0)
        desktop.locator('#nav [href="#papers"]').click()
        expect(desktop.locator("#list .type").first).to_have_text("论文")
        expect(desktop.locator(".paper-bars a")).to_have_count(14)
        desktop.locator("[data-choose=track][data-value=infra]").click()
        expect(desktop.locator("#list .track").first).to_contain_text("Infra")
        desktop.locator(".filter-trigger").click()
        desktop.locator("select[name=days]").select_option("7")
        expect(desktop.locator(".query-tags .chip")).to_have_count(2)
        desktop.locator('#nav [href="#daily"]').click()
        expect(
            desktop.get_by_role("heading", name="安全日报", level=2, exact=True)
        ).to_be_visible()
        if screens:
            desktop.mouse.move(0, 0)
            expect(desktop.locator("#toast")).not_to_be_visible()
            desktop.wait_for_timeout(
                760
            )  # Let the entry motion settle before capturing the demo.
            desktop.screenshot(path=screens / "daily.png")
        selected = desktop.locator(".date-steps select").input_value()
        desktop.locator('button[aria-label="上一期"]').click()
        expect(desktop.locator(".date-steps select")).not_to_have_value(selected)
        desktop.locator('button[aria-label="下一期"]').click()
        expect(desktop.locator(".date-steps select")).to_have_value(selected)
        with desktop.expect_download() as d:
            desktop.locator("[download]").click()
        assert d.value.suggested_filename.endswith(".md")
        assert "本机测试笔记" not in d.value.path().read_text()
        desktop.locator('[data-do="rss"]').click()
        expect(desktop.locator(".feed-url")).to_have_count(5)
        desktop.locator("#drawer [data-do=close]").click()
        desktop.locator('#nav [href="#sources"]').click()
        expect(desktop.locator(".source-table tbody tr")).to_have_count(len(SOURCES))
        desktop.locator('[data-mode="dark"]').click()
        expect(desktop.locator("html")).to_have_attribute("data-theme", "dark")
        desktop.locator('#nav [href="#about"]').click()
        expect(desktop.locator(".thanks h4")).to_have_count(3)
        desktop.locator('#nav [href="#home"]').click()
        expect(desktop.locator(".hot-link")).to_have_count(5)
        if screens:
            desktop.mouse.move(0, 0)
            desktop.wait_for_timeout(
                760
            )  # Let the entry motion settle before capturing the demo.
            desktop.screenshot(path=screens / "dark.png")
        for w in [320, 390, 820, 1024, 1366]:
            page = browser.new_page(
                viewport={"width": w, "height": 900}, is_mobile=w < 760, has_touch=w < 760
            )
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url, wait_until="networkidle")
            assert page.evaluate("document.documentElement.scrollWidth") <= w
            if w < 760:
                if screens and w == 390:
                    page.wait_for_timeout(
                        1600
                    )  # Let the entry motion settle before capturing the demo.
                    page.screenshot(path=screens / "mobile.png")
                page.locator('[data-do="search-open"]').tap()
                page.locator("#query").fill("MCP")
                page.locator("#submit").tap()
                expect(page.locator("#list h3").first).to_contain_text("MCP")
                page.locator("[data-do=menu]").tap()
                page.locator('#nav [href="#sources"]').tap()
                expect(page.locator(".source-table tbody tr")).to_have_count(len(SOURCES))
                assert page.locator(".table-wrap").evaluate(
                    "el=>el.scrollWidth<=el.clientWidth"
                )
                page.locator('#dock [href="#advisories"]').tap()
                expect(page.locator("#list .type").first).to_have_text("公告")
                page.locator("#list h3 button").first.click()
                expect(page.locator("#drawer")).to_be_visible()
                assert page.locator("#drawer").evaluate("el=>el.scrollWidth<=el.clientWidth")
            page.close()
        browser.close()
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screens", type=Path)
    parser.add_argument("--channel")
    args = parser.parse_args()
    if args.screens:
        args.screens.mkdir(parents=True, exist_ok=True)
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    with tempfile.TemporaryDirectory() as folder, patch.object(db, "DATA", Path(folder)):
        populate()
        server = make_server("127.0.0.1", 0, create_app(), threaded=True)
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            run("http://127.0.0.1:" + str(server.server_port), args.screens, args.channel)
        finally:
            server.shutdown()
            server.server_close()
    print("Browser checks passed")


if __name__ == "__main__":
    main()

"""Offline regression fixtures use invented content, never personal reading data."""

import json
import time
import unittest
from unittest.mock import Mock, patch

from defusedxml.common import DTDForbidden

from radar import collect, network
from radar.config import SOURCES, Source, localday, read_config
from radar.items import Item, clean, identity, parse_date, valid_url
from radar.parsers import parse_advisories, parse_archive, parse_feed, parse_hot
from radar.topics import route


def article(title, summary=""):
    item = Item(title, "https://example.org/read", "测试", localday(), summary=summary)
    assert item.normalize()
    return item


class Normalize(unittest.TestCase):
    def test_only_http_links(self):
        for url in (
            "file:///etc/hosts",
            "javascript:void(0)",
            "//host",
            "https://user@host",
            "http://a.invalid:abc",
            "https://example.org <tag>",
            "https://[",
            None,
            "data:,hello",
            "https://site\nexample.org",
        ):
            with self.subTest(url=url):
                self.assertEqual(valid_url(url), "")
        self.assertTrue(valid_url("https://example.org/资料?id=3&v=1"))

    def test_identity(self):
        self.assertEqual(
            identity("https://arxiv.org/pdf/2601.12345v3.pdf"),
            identity("https://arxiv.org/abs/2601.12345"),
        )
        self.assertEqual(
            identity("https://github.com/advisories/GHSA-test-1234-5678"),
            identity("https://github.com/a/b/security/advisories/GHSA-test-1234-5678"),
        )
        self.assertEqual(
            identity("https://www.example.org/report/?b=2&a=1&utm_source=news#part"),
            identity("http://example.org/report?a=1&b=2"),
        )
        self.assertNotEqual(
            identity("https://example.org/?id=1"), identity("https://example.org/?id=2")
        )

    def test_plaintext(self):
        self.assertEqual(
            clean(
                "<style>xx</style><b>hello</b><br/>safe &amp; useful<script>bad()</script>",
                markup=True,
            ),
            "hello safe & useful",
        )
        self.assertEqual(clean("a\u202eb\x07"), "ab")
        self.assertEqual(clean("a" * 20, 6), "aaaaa…")

    def test_publication_days(self):
        self.assertEqual(localday(parse_date("2024-02-29T17:00:00Z")[0]), "2024-03-01")
        self.assertEqual(parse_date("2024-03-01")[1], "day")
        self.assertEqual(parse_date("Thu, 29 Feb 2024 17:00:00 GMT")[1], "time")
        for invalid in ("", "unknown", "2025-02-29", "2999-01-01", None):
            self.assertIsNone(parse_date(invalid))

    def test_retry_after(self):
        self.assertEqual(network.retry_seconds({"Retry-After": "240"}), 240)
        self.assertGreater(
            network.retry_seconds(
                {
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(int(time.time()) + 600),
                }
            ),
            600,
        )
        self.assertEqual(network.retry_seconds({"Retry-After": "oops"}), 0)


class Classify(unittest.TestCase):
    def test_domains(self):
        examples = {
            "agent": [
                "MCP服务器权限最小化实践",
                "防范工具调用中的间接提示注入",
                "Protecting coding agents with scoped credentials",
                "AI agent safety in tool use",
                "多智能体的行为审计与身份治理",
                "Auditing agent skills in Claude Code",
                "智能体记忆投毒的预防措施",
                "对智能体越权支付进行事前审批",
            ],
            "infra": [
                "vLLM推理引擎隔离修复公告",
                "KV Cache Isolation for Multi-tenant LLM Serving",
                "GPU 集群机密计算与跨租户隔离",
                "开源模型权重供应链完整性检查",
                "Securing the ML supply chain",
                "RAG向量数据库的访问控制",
                "Protecting model artifacts with signatures",
                "Confidential distributed training for language models",
                "推理服务中的前缀缓存侧信道防护",
                "SGLang 推理服务授权边界",
                "修复 Ollama 认证绕过漏洞",
                "Open WebUI security bulletin",
                "Silent data corruption in distributed training",
                "GPU 集群训练故障恢复",
            ],
            "both": [
                "MCP 工具调用与 AI 网关授权",
                "Securing AI Agents on Multi-Tenant LLM Serving Platforms",
            ],
        }
        for track, titles in examples.items():
            for text in titles:
                with self.subTest(text=text):
                    it = article(text)
                    self.assertTrue(route(it))
                    self.assertEqual(it.track, track)
                    self.assertGreater(len(it.tags), 0)

    def test_omit_generic_or_adjacent_topics(self):
        for title in [
            "纯模型越狱防御综述",
            "A faster GPU kernel for Qwen inference",
            "New vLLM release improves throughput",
            "AI agent scheduling with fewer tokens",
            "How a team builds autonomous cyber defense agents",
            "MCP protocol celebrates two years",
            "MCP客户端发布新版本",
            "全国人工智能产业发展大会",
            "SGLang 优化内存分配",
            "大语言模型安全与治理",
            "Agent for vulnerability discovery in operating systems",
            "AI 智能体自动检测网站漏洞",
            "儿童保护与智能体安全",
            "医疗药物安全评价",
            "User-Agent header security",
            "CPU side-channel defenses",
            "Kubernetes RBAC access control",
            "Hugging Face releases a multilingual dataset",
            "自动驾驶的交通安全",
            "公开机器人安全训练指南",
            "How to train a better reinforcement learning agent",
        ]:
            with self.subTest(text=title):
                self.assertFalse(route(article(title)))

    def test_subject_plus_specific_security_evidence(self):
        self.assertTrue(
            route(article("MCP 项目维护者公告", "新版本修复工具调用中的越权风险。"))
        )
        self.assertFalse(route(article("介绍开源智能体", "概览新的多轮对话机制。")))
        self.assertFalse(
            route(article("普通 Web 组件安全公告", "新版本修复一个访问控制问题。"))
        )


class Inputs(unittest.TestCase):
    def test_rss(self):
        sample = b"""<rss xmlns:dc="urn:test"><channel><item><title>AI agent security</title>
           <link>https://arxiv.org/abs/2401.12345</link><dc:creator>Someone</dc:creator>
           <description>arXiv:2401.12345v2 Announce Type: new\nAbstract: A short introduction</description>
           <pubDate>Tue, 23 Jan 2024 05:00:00 GMT</pubDate></item></channel></rss>"""
        (it,) = parse_feed(
            sample, Source("arxiv", "arXiv", "https://example.org", 60, "arxiv")
        )
        self.assertTrue(it.normalize())
        self.assertEqual(it.authors, "Someone")
        self.assertEqual(it.summary, "A short introduction")
        self.assertEqual(it.precision, "announcement")

    def test_atom(self):
        data = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Agent safety</title>
            <link href="https://example.org/article"/><summary>&lt;p&gt;Intro&lt;/p&gt;</summary>
            <published>2025-01-01</published></entry></feed>"""
        (it,) = parse_feed(data, Source("a", "a", "https://example.org", 20))
        self.assertTrue(it.normalize())
        self.assertEqual(it.url, "https://example.org/article")
        self.assertEqual(it.summary, "Intro")

    def test_xml_restrictions(self):
        s = Source("a", "a", "https://example.org", 20)
        with self.assertRaises(DTDForbidden):
            list(parse_feed(b"<!DOCTYPE rss><rss/>", s))
        with self.assertRaises(ValueError):
            list(parse_feed(b"<html>not RSS</html>", s))

    def test_maintainer_metadata_only(self):
        sample = [
            {
                "state": "published",
                "html_url": "https://github.com/a/b/security/advisories/GHSA-test-1111-2222",
                "summary": "Runtime access control patch",
                "severity": "high",
                "published_at": localday(),
                "description": "ignored body",
                "vulnerabilities": [
                    {"package": {"name": "example"}, "patched_versions": "3.5.1"}
                ],
            }
        ]
        sample.append(dict(sample[0], withdrawn_at=localday()))
        (it,) = parse_advisories(
            json.dumps(sample),
            Source("a", "a/b", "https://example.org", 120, "advisory", "infra"),
        )
        self.assertTrue(it.normalize() and route(it))
        self.assertNotIn("ignored body", it.summary)
        self.assertIn("3.5.1", it.summary)
        self.assertEqual(it.track, "infra")

    def test_retired_interface_is_not_polled(self):
        self.assertEqual(SOURCES["archive"].type, "archive")
        self.assertNotIn("hot", SOURCES)
        source = Source("hot", "Historical digests", "https://example.org/retired", 30, "hot")
        http = Mock()
        with self.assertRaises(ValueError):
            collect.collect(http, source, {})
        http.fetch.assert_not_called()
        with patch(
            "radar.config.tomllib.load",
            return_value={
                "settings": {
                    "history_days": 30,
                    "feed_max_days": 60,
                    "backup_keep_days": 14,
                    "manual_cooldown": 600,
                },
                "source": [
                    {
                        "id": "hot",
                        "name": source.name,
                        "url": source.url,
                        "minutes": 30,
                        "type": "hot",
                    }
                ],
            },
        ):
            _, active = read_config()
            self.assertFalse(active)

    def test_sse_or_json(self):
        item = {
            "title": "Agent 安全指南",
            "publishedDate": "2025-04-01",
            "links": {
                "original": "https://example.org/1",
                "aihot": "https://aisafetyhot.com/items/test",
            },
        }
        data = json.dumps(
            {
                "result": {
                    "structuredContent": {
                        "items": [item],
                        "page": {"hasMore": True, "nextCursor": "next"},
                    }
                }
            }
        )
        for body in (data, "event: message\ndata: " + data + "\n\n"):
            rows, cursor = parse_hot(body.encode())
            self.assertEqual(cursor, "next")
            self.assertTrue(rows[0].normalize() and route(rows[0]))
            self.assertEqual(rows[0].precision, "day")

    def test_archive_markdown(self):
        body = "1、[工具调用权限](https://example.org/1)：权限审计。 ——示例｜[站内](https://aisafetyhot.com/items/test)"
        (it,) = parse_archive("daily/2025/2025-01-02.md", body.encode())
        self.assertTrue(it.normalize())
        self.assertEqual(it.source, "示例")
        self.assertEqual(it.day, "2025-01-02")
        self.assertEqual(it.precision, "digest")

    def test_archive_papers(self):
        for row in [
            {
                "title": "Agent security",
                "titleZh": "智能体安全",
                "date": "2025-02-01",
                "url": "https://arxiv.org/abs/2501.12345",
            },
            {
                "title": "Agent security",
                "titleZh": "智能体安全",
                "publishedAt": "2025-02-01",
                "links": {"paper": "https://arxiv.org/abs/2501.12345"},
            },
        ]:
            (it,) = parse_archive("papers/2025/2025-02-09.json", json.dumps([row]))
            self.assertTrue(it.normalize() and route(it))
            self.assertEqual(it.day, "2025-02-01")
            self.assertEqual(it.kind, "paper")
            self.assertEqual(it.original, "Agent security")

    def test_archive_window(self):
        with patch("radar.collect.localday", return_value="2026-01-01"):
            files = [
                "daily/2025/2025-12-31.md",
                "papers/2026/2026-01-01.json",
                "en/papers/2026/2026-01-01.json",
                "papers/2025/2025-01-01.json",
                "../2026-01-01.json",
                "papers/2026/2026-01-02.json",
            ]
            result = collect.archive_files(
                {"tree": [{"path": f, "sha": "fake"} for f in files]}, 2
            )
            self.assertEqual(list(result), files[:2])

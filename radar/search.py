"""Small offline, bilingual query language shared by search and saved alerts."""

from __future__ import annotations

import re
from functools import lru_cache

# Whole search terms only. Quoting opts out of expansions.
SYNONYMS = (
    ("kv缓存", "kv cache", "kv-cache", "kvcache", "kv 缓存", "键值缓存", "kv caches"),
    ("rag", "检索增强", "retrieval-augmented", "retrieval augmented"),
    ("llm", "大模型", "大语言模型", "large language model"),
    ("agent", "智能体", "智能代理"),
    ("mcp", "model context protocol", "模型上下文协议"),
    ("moe", "混合专家", "专家混合", "mixture of experts", "mixture-of-experts"),
    ("rlhf", "人类反馈强化学习", "reinforcement learning from human feedback"),
    ("lora", "低秩适配", "low-rank adaptation"),
    ("推测解码", "投机解码", "speculative decoding", "speculative sampling"),
    ("提示注入", "提示词注入", "prompt injection", "prompt-injection"),
    ("工具调用", "函数调用", "tool call", "function call", "tool use"),
    ("隐私", "privacy"),
    ("差分隐私", "differential privacy", "differentially private"),
    ("联邦学习", "federated learning"),
    ("沙箱", "sandbox"),
    ("机密计算", "confidential computing", "trusted execution environment", "可信执行环境"),
    ("多租户", "multi-tenant", "multitenant", "multi tenant"),
    ("可验证推理", "verifiable inference"),
    ("水印", "watermark"),
    ("多智能体", "multiagent", "multi-agent", "multi agent"),
    ("记忆", "memory", "memories"),
    ("推理服务", "inference serving", "llm serving"),
    ("模型量化", "量化", "quantization"),
    ("对齐", "alignment"),
    ("幻觉", "hallucination"),
    ("供应链", "supply chain"),
    ("指令分层", "instruction hierarchy"),
    ("分布式训练", "distributed training"),
    ("数据溯源", "data provenance"),
    ("检查点", "checkpoint"),
)
ALIASES = {word: group for group in SYNONYMS for word in group}
FIELDS = {
    "title": 1,
    "author": 2,
    "method": 3,
    "venue": 4,
    "year": 5,
    "tag": 6,
    "note": 7,
    "url": 8,
    "标题": 1,
    "作者": 2,
    "方法": 3,
    "会议": 4,
    "年份": 5,
    "标签": 6,
    "笔记": 7,
}
TOKENS = re.compile(r'(-?)(?:(\w+)[:：](?=[^\s]))?(?:"([^"]+)"|“([^”]+)”|(\S+))')
PUBLIC_FIELDS = (
    "i.name",
    "i.title",
    "i.original",
    "t.zh_title",
    "i.authors",
    "i.method",
    "i.route_title",
    "i.cluster",
    "i.venue",
    "i.source",
    "i.day",
    "i.tags",
    "i.url",
    "i.publication",
    "i.summary",
    "t.zh_summary",
    "i.guide",
    "i.question",
)


@lru_cache(maxsize=128)
def terms(query):
    words = []
    # Handle a pasted identifier/URL and a few common two-word concept names.
    folded = query[:160].strip().casefold()
    if folded in ALIASES:
        return [(False, None, ALIASES[folded])]
    for neg, prefix, quoted, zhquoted, word in TOKENS.findall(folded)[:10]:
        literal = (quoted or zhquoted or word).strip()
        field = FIELDS.get(prefix)
        if prefix and field is None:
            if prefix in ("doi", "arxiv"):
                field = 8
            else:
                literal = prefix + ":" + literal
        if not literal:
            continue
        if "arxiv.org/" in literal:
            m = re.search(r"arxiv\.org/(?:pdf|abs|html)/(\d{4}\.\d{4,5})", literal)
            if m:
                literal = m[1]
                field = 8
        values = (
            ALIASES.get(literal, (literal,))
            if word and field in (None, 1, 3, 6)
            else (literal,)
        )
        words.append((bool(neg), field, values))
    return words


def strings(row, private=False):
    def join(*fields):
        return "\n".join(str(row[f] or "") for f in fields).casefold()

    return (
        (row["name"] or "").casefold(),
        join("title", "original", "zh_title", "name"),
        join("authors"),
        join("method", "route_title", "cluster"),
        join("venue", "source"),
        str(row["day"])[:4],
        join("tags", "labels") if private else join("tags"),
        join("note") if private else "",
        join("url", "publication"),
        join("summary", "zh_summary", "guide", "question"),
    )


def rank(fields, compiled):
    score = 1
    for exclude, field, words in compiled:
        if field is not None:
            weight = 8 if any(w in fields[field] for w in words) else 0
        elif fields[0] in words:
            weight = 36
        else:
            weight = 0
            for idx, value in (
                (1, 16),
                (2, 9),
                (3, 8),
                (4, 5),
                (5, 3),
                (6, 4),
                (7, 4),
                (8, 7),
                (9, 1),
            ):
                if any(w in fields[idx] for w in words):
                    weight = value
                    break
        if exclude == bool(weight):
            return 0
        score += weight
    return score


def match(query, *columns):
    if not isinstance(query, str):
        return 0
    (
        name,
        title,
        original,
        zh_title,
        authors,
        method,
        route,
        cluster,
        venue,
        source,
        day,
        tags,
        url,
        publication,
        summary,
        zh_summary,
        guide,
        question,
        labels,
        note,
    ) = (s or "" for s in columns)
    return rank(
        (
            name.casefold(),
            "\n".join((title, original, zh_title, name)).casefold(),
            authors.casefold(),
            "\n".join((method, route, cluster)).casefold(),
            "\n".join((venue, source)).casefold(),
            day[:4],
            (tags + "\n" + labels).casefold(),
            note.casefold(),
            (url + "\n" + publication).casefold(),
            "\n".join((summary, zh_summary, guide, question)).casefold(),
        ),
        terms(query),
    )


def expression(private):
    fields = (
        (*PUBLIC_FIELDS, "i.labels", "i.note") if private else (*PUBLIC_FIELDS, "''", "''")
    )
    return "reader_match(?," + ",".join(fields) + ")"

from __future__ import annotations

import os
import re
import tomllib
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ.get("RADAR_DATA", ROOT / "data")).resolve()
TZ = timezone(timedelta(hours=8), "Asia/Shanghai")
TRACKS = {"agent": "Agent 安全", "infra": "AI Infra 安全"}
KINDS = {"news": "动态", "paper": "论文", "advisory": "公告"}
CREDIT = "AI Safety HOT（https://aisafetyhot.com）"
LICENSE = "https://creativecommons.org/licenses/by-nc/4.0/"
VERSION = "1.8.1"


def localday(ts=None):
    dt = datetime.now(TZ) if ts is None else datetime.fromtimestamp(ts, TZ)
    return dt.date().isoformat()


@dataclass(frozen=True)
class Source:
    id: str
    name: str
    url: str
    minutes: int
    type: str = "feed"
    track: str = ""


def read_config(file=ROOT / "sources.toml"):
    with open(file, "rb") as f:
        config = tomllib.load(f)
    settings = config["settings"]
    # Older local configs can still contain the retired public API. Leave the
    # historical channel and its saved papers intact, but do not schedule it.
    entries = [Source(**s) for s in config.get("source", []) if s.get("type") != "hot"]
    gh = config.get("advisories", {})
    for track in TRACKS:
        for repo in gh.get(track, []):
            if not re.fullmatch(r"[\w.-]+/[\w.-]+", repo):
                raise ValueError("GitHub 仓库名无效")
            entries.append(
                Source(
                    "gh-" + repo.lower().replace("/", "-"),
                    repo,
                    f"https://api.github.com/repos/{repo}/security-advisories?per_page=30&sort=published&direction=desc",
                    gh["minutes"],
                    "advisory",
                    track,
                )
            )
    if len({s.id for s in entries}) != len(entries):
        raise ValueError("信源 ID 不能重复")
    for s in entries:
        if (
            s.type not in {"archive", "arxiv", "advisory", "feed"}
            or s.minutes < 15
            or not s.url.startswith("https://")
        ):
            raise ValueError(f"信源设置错误 {s.id}")
    for name in [
        "history_days",
        "feed_max_days",
        "backup_keep_days",
        "manual_cooldown",
    ]:
        if not isinstance(settings[name], int) or settings[name] < 1:
            raise ValueError(f"设置错误 {name}")
    return settings, {s.id: s for s in entries}


SETTINGS, SOURCES = read_config()

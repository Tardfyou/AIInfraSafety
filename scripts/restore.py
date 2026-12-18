"""Validate the selected snapshot before touching a stopped service's database."""

import argparse
import os
import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "data"
TARGET = ROOT / "reader.sqlite3"


def verify(source):
    if not source.is_file() or source.resolve() == TARGET.resolve():
        raise ValueError("请选择独立的备份文件")
    with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as conn:
        conn.execute("PRAGMA trusted_schema=OFF")
        if conn.execute("PRAGMA quick_check").fetchone()[0] != "ok":
            raise ValueError("备份损坏")
        if conn.execute("PRAGMA user_version").fetchone()[0] not in (1, 2, 3, 4):
            raise ValueError("备份版本不兼容")
        conn.execute("SELECT title,seen,saved_at,read_at,note FROM items LIMIT 1").fetchone()
        if conn.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("备份关联检查失败")


def snapshot(source, target):
    with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as src:
        with closing(sqlite3.connect(target)) as dest:
            src.backup(dest)
            dest.execute("PRAGMA journal_mode=DELETE")
    verify(target)


def restore(source):
    verify(source)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    stage = ROOT / f".restore-{stamp}.tmp"
    try:
        snapshot(source, stage)
        if TARGET.exists():
            prev = ROOT / f"before-restore-{stamp}.sqlite3"
            snapshot(TARGET, prev)
            print("恢复前快照", prev)
        for suffix in ["-wal", "-shm", "-journal"]:
            file = Path(str(TARGET) + suffix)
            if file.exists():
                file.rename(ROOT / f"before-restore-{stamp}{suffix}")
        stage.replace(TARGET)
        print("已恢复", TARGET)
    finally:
        stage.unlink(missing_ok=True)


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        verify(args.source)
    else:
        restore(args.source)

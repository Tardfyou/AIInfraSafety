from __future__ import annotations

import argparse
import json
import logging
import os
from urllib.request import urlopen

from . import db
from .config import DATA
from .sync import Sync
from .translate import Translator


def main():
    parser = argparse.ArgumentParser(description="AIInfraSafety 本地阅读站")
    commands = parser.add_subparsers(dest="action", required=True)
    serve = commands.add_parser("serve", help="启动本地阅读站")
    serve.add_argument("--bind", default="127.0.0.1")
    serve.add_argument("--port", type=int, default=8765)
    commands.add_parser("sync", help="检查可刷新的来源，遵守各信源退避时间")
    commands.add_parser("backup", help="创建一致性备份")
    commands.add_parser("stats", help="查看本机内容统计")
    health = commands.add_parser("check", help="检查容器健康状态")
    health.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s"
    )
    os.umask(0o077)
    if args.action == "check":
        with urlopen(f"http://127.0.0.1:{args.port}/healthz", timeout=4) as r:
            return 0 if json.load(r).get("ok") else 1
    db.init(include_guides=True)
    if args.action == "serve":
        from waitress import serve

        from .web import create_app

        sync = Sync()
        translator = Translator()
        app = create_app(sync, translator)
        sync.start()
        translator.start()
        serve(
            app,
            host=args.bind,
            port=args.port,
            threads=6,
            max_request_body_size=32000,
            max_request_header_size=16384,
            ident="AIInfraSafety",
            channel_timeout=45,
        )
    elif args.action == "sync":
        result = Sync().run()
        db.backup()
        print(json.dumps(result))
        return int(result["failed"] > 0)
    elif args.action == "backup":
        print(db.backup(force=True))
    elif args.action == "stats":
        from .library import overview

        with db.session() as conn:
            print("SQLite", DATA / "reader.sqlite3")
            print(json.dumps(overview(conn)["counts"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    raise SystemExit(main())

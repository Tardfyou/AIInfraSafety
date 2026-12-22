# 部署与长期维护

## 运行边界

主服务使用 Python 3.12、Waitress 和 SQLite。默认 Docker 只向 `127.0.0.1:8765` 发布阅读站，容器内运行非 root 用户，应用目录只读。可选翻译服务不发布宿主机端口。采集器和翻译线程在主服务进程中运行，浏览器关闭后仍会更新。宿主机需要启动 Docker，两个容器都设置为 `restart: unless-stopped`。

用户主动执行 `./manage stop` 后保持停止状态，重新执行 `./manage start` 即可。机器关机、休眠或离线期间不能访问外部资料，启动后会检查到期信源。公开接口的历史范围有限，长时间离线后无法保证补全所有内容。

### 远程阅读

在自己的电脑上把阅读站转发到本地端口，保持登录窗口运行。

```bash
ssh -N -L 8765:127.0.0.1:8765 user@your-server
```

浏览器打开 [127.0.0.1:8765](http://127.0.0.1:8765/)。默认本机模式只支持回环地址或 localhost。在不互信的共享服务器上，其他本机用户可能通过回环端口读写信息。独立的 HTTPS 站点请参考 [GitHub 登录与设备管理](github-login.md)。

### 本机配置

首次执行 `./manage start` 自动创建 `.env`，写入当前用户 UID、GID、端口和 Compose 文件列表。修改端口后重新执行 `./manage start`。`.env`、`data/`、`models/` 均不应加入 Git。一般无需授权 GitHub、配置 API Key 或挂载主机凭据。

若 Docker 报错 `all predefined address pools have been fully subnetted`，先确认主机路由和现有 Docker 网段，再为本项目挑一个未占用的私网子网。在 `.env` 现有的 `COMPOSE_FILE` 行末追加 `:compose.subnet.yaml`，再设置 `RADAR_SUBNET`。以下值仅为示例。

```dotenv
COMPOSE_FILE=compose.yaml:compose.subnet.yaml
RADAR_SUBNET=10.230.70.0/28
```

`./manage translate` 会启用 `compose.translate.yaml` 并下载本地模型。回到基础版时先运行 `docker compose stop translator`，再从 `.env` 的 `COMPOSE_FILE` 中移除 `:compose.translate.yaml`，最后执行 `./manage start`。已保存的译文仍然可读。

## 更新与数据

1.6 版会把阅读库升级到 SQLite `user_version=4`，增加精选目录的本机编辑记录、版本历史和独立的精选题录显示字段。升级前请备份并另存副本，避免当天手动备份覆盖旧版快照。新版本可读取第 1 至 4 版快照并在启动时按需升级。降级到旧程序时需要恢复对应的旧版快照。登录数据库独立存放，恢复阅读库不改变登录状态。

从 1.3 版起，启动时还会补建学习计划表。1.4 版的[个人 JSON 合并](workspace.md#合并以前的备份)只用于补入缺失记录。合并预览采用事务回滚，当前上传保留在服务进程内，10 分钟无操作后失效。替换整库仍需使用已校验的 SQLite 快照。

1. `./manage backup` 创建并校验当天的快照。备份比较重要时，另存到受保护的独立存储。
2. `git pull --ff-only` 获取代码。如本机改过信源清单，先保存自己的配置变动。
3. `./manage start` 重新构建并启动。执行 `./manage status` 验证条目计数，打开“信源管理”检查同步状态。

`data/reader.sqlite3` 采用 WAL 模式，不要在运行中只复制主文件。服务每天在有数据后创建一致性备份，位于 `data/backups/reader-YYYY-MM-DD.sqlite3`，默认保留 14 个自然日。手动备份会更新当天的快照。它与原库共用主机磁盘，无法应对整盘损坏。`models/` 中的模型可重新下载。

从本机可信的备份恢复时，先选择正确日期。此操作将替换当前主库及阅读记录，脚本会校验快照、停止主服务、保存恢复前副本，再恢复并启动。运行恢复脚本的主机需要 Python 3.11 及以上。

```bash
ls -lh data/backups/
./manage restore data/backups/reader-YYYY-MM-DD.sqlite3
./manage status
```

## 信源与频率

默认共 40 个信源，含 11 个 arXiv 分类、AI Safety HOT 的 GitHub 公开归档、18 个机构和项目订阅，以及 10 个项目的维护者公告。跨分类的 arXiv 投稿按论文编号去重，保留每个来源的归属。信源页可按名称、域名、类型、已关注或待重试状态筛选。

日常维护自己的论文和路线，请在[精选管理](curation.md)编辑。站内改动、移出记录和最近 80 次发布记录会进入 SQLite 快照。站点升级时保留本机修改，账号与阅读记录继续按原论文标识关联。

公共仓库内置书目独立于实时抓取。题录分为 `radar/reading/infra.json` 和 `radar/reading/agent.json`，按路线组织。更新时保留原有论文主链接以保留条目标识。选读专题位于 `radar/programs.json`，新增内置路线时也要让读者能从对应专题进入。修改内置文件后执行 `python3 scripts/reading_index.py` 重新生成阅读地图与整库 BibTeX，再运行 `python3 scripts/reading_index.py --check` 校验编号、题名、来源链接、相邻方向、专题覆盖和导出一致性。执行 `./manage start` 后新数据会在同一事务中更新。近期相关论文的内置匹配规则位于 `radar/subjects.py`。

修改 `sources.toml`，然后运行 `./manage restart`。新增标准 RSS 或 Atom 订阅时，在 `[advisories]` 前添加条目，确保 `id` 唯一，URL 为可信 HTTPS 地址。

```toml
[[source]]
id = "example-blog"
name = "示例团队"
url = "https://example.org/feed.xml"
minutes = 120
```

- 服务每 45 秒检查是否有到期信源。每个信源独立记录状态，支持 ETag 和 Last-Modified 的来源会做条件请求。手动刷新有最短间隔，并遵守限流时间。
- AI Safety HOT 已[停止公开接口](https://github.com/wuyoscar/AISafetyHot/blob/main/docs/agent.md)，本站仅同步作者在 GitHub 保留的公开归档。升级后会跳过旧配置中的 `type = "hot"`，保留已入库的历史简报与个人记录。首次用 GitHub 目录索引读取近 30 天变动过的中文日报、论文题录与每日推荐，之后按文件 SHA 更新。题录可能推荐更早发表的论文。
- 普通订阅首次只考虑最近 100 天的信息，GitHub 公告按各项目最近 30 条已发布记录过滤。只保存标题、时间、维护者评级、修复版本和链接等简要信息。公告内容以发布方为准，后续更正以原文为准。
- 年龄上限只限制新收录，不清除历史条目、私人笔记或书签。过滤采用 `radar/topics.py` 中的中英文规则，已有历史资料不会随规则改动自动清空。
- 当出现 403、429 或超时，先看“信源管理”里的重试时间。GitHub 匿名额度由同一出口 IP 共享。失败后按响应头或指数退避自动重试，切勿高频重复刷新。

## 诊断与测试

```bash
curl --fail http://127.0.0.1:8765/healthz
curl --fail 'http://127.0.0.1:8765/api/status?full=1'
docker compose logs --tail 100 radar
```

健康检查覆盖 Web 服务、SQLite 和同步线程。个别外部来源离线时服务仍能正常阅读。如主服务退出，Docker 的重启策略会接手。若只有健康状态异常，查看日志后使用 `./manage restart`。后台任务不会执行外部网页内容。浏览器不加载跟踪脚本、第三方字体或外部图片。

开发时可使用 `RADAR_DATA=/path/to/test-data .venv/bin/python -m radar serve --port 8766` 建独立的测试资料库。系统级安装或自行运行后端时请选择 Python 3.11 以上的 Linux 环境。运行 `.venv/bin/python -m tests.browser --screens docs` 可以在临时库中用示例数据重新生成文档截图。

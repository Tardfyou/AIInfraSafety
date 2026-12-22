# AIInfraSafety

一个可自行部署的中文安全阅读站，聚焦 **Agent 安全**和 **AI Infra 安全**。从经典论文入门，跟踪新的研究、技术动态与维护者公告，长期保留自己的阅读进度和笔记。

**[80 条研究路线与 640 篇论文](docs/reading-map.md)** · [20 个选读专题](docs/reading-map.md#按目标选读) · [整库 BibTeX](docs/AIInfraSafety.bib) · [GitHub 登录](docs/github-login.md)

> **来源与致谢**　这款聚焦两个方向的本地版本参考自 [wuyoscar 的 AI Safety HOT](https://aisafetyhot.com/zh) 与 [wuyoscar/AISafetyHot](https://github.com/wuyoscar/AISafetyHot)。感谢原作者持续维护公开资料和归档。上游公开仓库提供日报与论文归档，本项目独立编写采集服务、数据存储、界面与部署工具。本项目独立维护，与原站没有隶属关系。
>
> 同时致谢[原站注明的开源框架](https://aisafetyhot.com/zh/about) [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT)，本项目借鉴了它的事件聚合和时间轴阅读设计。
>
> 自写代码使用 [MIT](LICENSE)。**AI Safety HOT（https://aisafetyhot.com）** 的仓库文字保留 [原许可 CC BY-NC 4.0](https://github.com/wuyoscar/AISafetyHot/blob/main/LICENSE)。详见 [来源、改动与第三方权利说明](NOTICE.md)。

![AIInfraSafety 桌面阅读窗口，使用示例数据展示日报、焦点和主题星图](docs/overview.png)

**[下载 50 秒操作演示](https://raw.githubusercontent.com/Tardfyou/AIInfraSafety/main/docs/visual-tour.mp4)** · [手机布局](docs/mobile.png) · [深色模式](docs/dark.png) · [日报版面](docs/daily.png) · [配置与维护](docs/operations.md) · [RSS、JSON 和本机 MCP](docs/reading.md)

<details>
<summary>展开 15 秒动图预览</summary>

![在阅读窗口切换三处风景，浏览主题星图、路线地图和深色模式](docs/motion.webp)

</details>

截图和演示在独立测试站录制，使用模拟登录、示例新闻和公开论文题录。视频略有加速，展示风景切换、视角调整、窗口与侧栏、星图、热点流线、路线选读、精选排序和深色模式。

## 窗口与风景

桌面版采用 macOS 风格的半透明侧栏、分组工具栏和独立阅读面板。按 `⌘ / Ctrl + K` 搜索，按 `⌘ / Ctrl + \` 切换侧栏。小屏设备使用悬浮的底部导航。

点击日报封面或登录页上的地点名，选择 [富士山](radar/static/scenery/fuji.webp)、[优胜美地](radar/static/scenery/valley.webp)、[米尔福德峡湾](radar/static/scenery/sound.webp)或[山湖晨光插画](radar/static/scenery/daybreak.webp)。展开可在支持 WebGL 2 的浏览器中转动视角和缩放，也可在明暗两种光照间切换。

三个地理场景均从 [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) 的局部高程数据建模。地形和静帧都在本地加载，光照与天气为模拟效果。[操作与重建说明](docs/scenery.md) · [数据署名及授权](radar/static/scenery/NOTICE.txt)

## 探索最近一周和经典论文

在[总览](http://127.0.0.1:8765/#home)点「七天回放」，看每天的标题和星图一起变化。展开[主题星图](docs/constellation.png)可按日期、方向和类型筛选，选中标记直接阅读。在[热点](docs/topics.png)中选择流线，可以查看特定主题下的动态、论文或公告。

在[路线地图](http://127.0.0.1:8765/#atlas)上从 11 个分组找到 80 条研究路线。试试搜索 `GQA`，定位到 [KV 缓存](http://127.0.0.1:8765/#atlas?topic=kv)，阅读下一篇未读论文，或者顺着连线找到延伸阅读。

![路线地图显示已读进度和相邻路线](docs/atlas.png)

[登录页](docs/login.png)和阅读页的图形由浏览器在本地实时绘制。星图的光影、纸飞机和涟漪跟随视角变化，支持 WebGL 和 Canvas 2D。可在「阅读偏好」中调整动效，打开阅读面板后背景场景暂停。详细说明见[图表与交互指南](docs/reading.md#首页和时间轴)。

## 个人研究台

打开「研究台」即可接着上次的进度阅读，查看本周论文目标、阅读日历、新收录和待复习卡片。可以关注路线、作者、来源或组合关键词，跨路线并排比较 2–4 篇论文。从书架导入自己的 BibTeX / RIS 文献，批量整理收藏夹与标签，导出 Markdown 手记、周报、引用或 Anki 卡片。阅读数据可以备份为 JSON，在另一套部署中预览和合并。

![研究台演示](docs/desk.png)

[研究台使用指南与搜索示例](docs/workspace.md) · [论文对比](docs/comparison.png) · [复习卡](docs/review.png) · [手机研究台](docs/desk-mobile.png)

## 从哪篇开始读

如果还没有明确的论文清单，可以先挑[一个学习计划](docs/workspace.md#跨路线学习计划)。每条路线只读前 2 篇，先建立全局认识。对感兴趣的方向再选前 6 篇或完整 8 篇。可混合两个方向、增减路线和调整顺序。

精选目录随代码发布，离线也能阅读中文导读。**44 条 AI Infra 路线共 352 篇，36 条 Agent 路线共 288 篇**。每条路线先给一个研究问题和方法演进，再按两篇入门、四篇核心方法、两篇进阶对照编排。每篇包含原始题录、方法、阅读理由和一个验证问题。近期相关论文由本机标题匹配，单独列出。

| 想搞清楚的问题 | 建议顺序 |
|---|---|
| 为什么多租户推理同时涉及显存、时延和隐私？ | [推理调度](docs/reading-map.md#serving) → [KV 缓存](docs/reading-map.md#kv) → [共享隔离](docs/reading-map.md#isolation) |
| 如何保证训练和发布结果可复核？ | [分布式训练](docs/reading-map.md#parallel) → [训练正确性](docs/reading-map.md#resilience) → [执行审计](docs/reading-map.md#verification) → [模型制品](docs/reading-map.md#artifacts) |
| 如何限制智能体代表用户行使的权力？ | [最小权限](docs/reading-map.md#capabilities) → [委托授权](docs/reading-map.md#delegation) → [MCP](docs/reading-map.md#tooluse) → [运行时治理](docs/reading-map.md#runtime) |
| 如何评估误操作和跨应用信息传播？ | [安全评测](docs/reading-map.md#evaluation) → [情境隐私](docs/reading-map.md#privacy) → [行为监控](docs/reading-map.md#control) → [部署验收](docs/reading-map.md#assurance) |

![精选路线目录](docs/library.png)

[查看 KV 缓存阅读路线示例](docs/path.png) · [个人书架和引用导出](docs/reading.md#精选路线和我的书架)

## 维护自己的精选目录

使用已绑定的 GitHub 站点所有者登录，从「论文精选」进入「精选管理」。可以从实时论文或个人书架挑选资料，也可直接录入、粘贴 BibTeX 或 RIS。支持新建研究路线、调整学习顺序、编辑导读与关注匹配词、跨路线移动论文、批量移出、从回收站找回和撤销历史版本。

![精选管理，演示账号与临时数据库](docs/editor.png)

编辑保存在本机 SQLite 数据库，升级后仍可继续使用。完整计划按实际篇目计算，学习记录跟随论文。[查看管理指南](docs/curation.md) · [配置站点所有者](docs/github-login.md)

## 快速开始

需要 Linux、Bash、Docker Engine 与支持 `--wait` 的 Docker Compose。基础版不需要 API Key、GPU 或外部数据库。

```bash
git clone https://github.com/Tardfyou/AIInfraSafety.git
cd AIInfraSafety
./manage start
```

打开 [本机阅读站](http://127.0.0.1:8765/) 或直接进入[论文精选](http://127.0.0.1:8765/#library)。服务启动后在后台拉取公开资料，可在 [信源管理](http://127.0.0.1:8765/#sources) 查看进度。首次启动会创建本机专用的 `.env` 和 `data/`。仓库携带精选题录与自写导读，实时同步和阅读外部原文需要网络。

如果需要给没有中文标题的资料补充中文译名和导读，可选用 [Qwen3-4B-Instruct-2507](https://ollama.com/library/qwen3:4b-instruct-2507-q4_K_M) 在本机运行。此步骤需要下载 Ollama 镜像和约 2.5 GB 的模型。模型使用 CPU，容器上限为 2 核、5 GiB 内存，空闲后卸载权重。翻译不依赖收费服务。

```bash
./manage translate
```

翻译服务只接收公开标题与摘要片段，不传递用户笔记。机器译文有标识，可以在详情中核对原题和原文。镜像和模型遵循各自的许可。

## 追踪的方向

| 方向 | 话题示例 |
| --- | --- |
| [Agent 安全](http://127.0.0.1:8765/#feed?track=agent) | 工具调用与审批、MCP 身份与权限、提示注入防护、代码助手沙箱、记忆保护、多智能体协作与行为审计 |
| [AI Infra 安全](http://127.0.0.1:8765/#feed?track=infra) | 训练与推理服务、GPU 和缓存隔离、模型供应链、推理网关、模型工件完整性、RAG 数据保护 |

默认使用中英文规则，同时识别技术对象与安全主题。一般产品发布、单纯的性能优化和宽泛的 AI 话题会被过滤。规则可能误收或漏收，详情页支持隐藏和恢复。涉及两个方向的资料同时进入两个分类，总量只计一次。

## 阅读方式

- **总览和热点**显示 72 小时内的事件，按独立来源数、时效和主题相关性排名。原站给出相同事件编号的报道会合并，前五名优先展示不同来源。悬停焦点标题可以在星图定位，拖动星图改变角度，点击节点打开条目。微型曲线显示对应主题的七日条数。
- **新收录**按本机首次看到的时间标记上次访问后新增的资料。查看时点保存在当前浏览器，旧文补录也会出现。
- **动态、论文与修复公告**支持按方向、话题、来源、时间和未读状态筛选。按 `/` 搜索标题、摘要、作者、链接、标签与本机笔记。首页按日期交错展示不同类型，各分类页可改为最近收录排序。
- **安全日报**按北京时间汇总，能切换历史日期、下载 Markdown。原发日期缺失时明确标注 arXiv 公告日或上游日报收录日。
- **个人书架**按账号在本机 SQLite 保存阅读进度、收藏、稍后读和笔记。论文打开后进入阅读中，读完可归档。支持多个收藏夹、批量整理、导出个人数据和下载精选论文 BibTeX。删除收藏夹不会删除论文与笔记。
- **RSS / MCP** 将阅读内容提供给本机订阅器和 Agent。RSS、日报 Markdown 和只读 MCP 均排除私人笔记。

## 后台更新

AI Safety HOT 已[停止提供公共数据接口](https://github.com/wuyoscar/AISafetyHot/blob/main/docs/agent.md)。本站每 3 小时检查作者保留的 GitHub 日报与论文归档，已入库的历史简报继续可读。其他信源分别按配置更新，包括 [arXiv](https://info.arxiv.org/help/rss.html)、项目维护者的公开修复公告、云平台与安全团队博客。当前清单和频率见 [sources.toml](sources.toml)。匿名接口可能限流，单一信源失败会延后重试，已收录的资料仍可阅读。

```bash
./manage status     # 查看服务和条目计数
./manage sync       # 在各信源允许的时间内主动刷新
./manage backup     # 创建当天的一致性快照
./manage logs       # 查看采集与服务日志
./manage stop       # 停止服务，保留数据
./manage start      # 构建并启动，更新代码后也用这个命令
```

服务默认只发布到 `127.0.0.1`。共享主机上的其他本机进程也有可能访问这个端口。请勿直接映射到公网。远程阅读可以使用 [SSH 转发](docs/operations.md#远程阅读)，也可在自己的 HTTPS 入口启用 [GitHub 登录与设备管理](docs/github-login.md)。登录后按账号数字 ID 核验站点所有者，各浏览器独立记住登录并可随时移除。

## 开发与验证

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests
.venv/bin/python scripts/reading_index.py --check
.venv/bin/ruff check radar scripts tests
.venv/bin/python -m playwright install chromium
.venv/bin/python -m tests.browser
.venv/bin/python -m tests.browser_library
.venv/bin/python -m tests.browser_study
.venv/bin/python -m tests.browser_login
.venv/bin/python -m tests.browser_visual
.venv/bin/python -m tests.browser_curation
.venv/bin/python -m tests.browser_scenery
```

测试使用临时数据库。登录测试需要 `openssl`，使用两套独立的临时浏览器配置和本地模拟身份服务，验证关闭浏览器后仍能登录、跨设备书架同步和单设备撤销，无需真实 GitHub 凭据。应用没有前端构建步骤，浏览器直接加载 `radar/static/` 中的本地资源。更多内容见 [运维说明](docs/operations.md)。

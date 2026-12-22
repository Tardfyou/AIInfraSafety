# 来源与致谢

[AIInfraSafety](https://github.com/Tardfyou/AIInfraSafety) 的产品设计和信息组织参考了 [wuyoscar](https://github.com/wuyoscar) 创作的 [AI Safety HOT](https://aisafetyhot.com/zh) 和 [wuyoscar/AISafetyHot](https://github.com/wuyoscar/AISafetyHot)。感谢原作者持续维护中文简报、论文题录、公开归档。

[AI Safety HOT 致谢页](https://aisafetyhot.com/zh/about) 标明其基于数字生命卡兹克的 [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT) 开源框架。感谢该项目分享以事件组织多篇报道、以独立来源衡量关注度以及在时间轴中阅读资讯的思路。AIHOT 的代码采用 [MIT 许可](https://github.com/KKKKhazix/AIHOT/blob/main/LICENSE)。本项目借鉴了界面和信息组织方式，未引入其源码、商标或界面素材。

AI Safety HOT 的公开仓库提供中文日报与论文归档。本项目按个人阅读需求独立实现采集、存储、筛选、排序、可视化、阅读界面和部署工具，仅追踪 Agent 安全与 AI 基础设施安全。项目独立维护，与参考项目无隶属关系。仓库未复制原站的应用源码、标志、截图或数据库。

## 内容来源与许可

**AI Safety HOT（https://aisafetyhot.com）** 公开仓库的每日精选、论文导读、速读、目录等文字遵循原作者的 [许可声明](https://github.com/wuyoscar/AISafetyHot/blob/main/LICENSE) 和 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)。本地运行时会筛选、合并、分类、重新排序并可能截短这些材料，保留署名和原始阅读链接。请遵循非商业使用条件并保留来源及改动说明。

- 历史简报中的短摘要曾来自 AI Safety HOT 的公开 MCP 接口。根据[作者公告](https://github.com/wuyoscar/AISafetyHot/blob/main/docs/agent.md)，网站已停止提供公共数据接口，本站已停止轮询并保留原有署名。
- 归档来自 [daily](https://github.com/wuyoscar/AISafetyHot/tree/main/daily)、[papers](https://github.com/wuyoscar/AISafetyHot/tree/main/papers) 和 [daily-papers](https://github.com/wuyoscar/AISafetyHot/tree/main/daily-papers)。
- 其他原始文章、论文、公告和相关数据属于各自的作者及出版方。完整信源清单见 [sources.toml](sources.toml)。使用这些资料时应核对原始来源、适用条款和转载许可。

本仓库的 [MIT 许可](LICENSE) 仅适用于本项目自行编写的代码和文档。第三方文字、论文、图片、模型、数据与商标不包含在该授权中。公开仓库不保存抓取结果、个人阅读数据或翻译模型。运行时获取的内容仅供本地阅读。

## 精选论文

[阅读地图](docs/reading-map.md) 及 [BibTeX](docs/AIInfraSafety.bib) 提供题录、方法分类和外部链接。导读和自测问题为本项目编写。文献信息根据论文作者公开页面、[arXiv](https://arxiv.org/)、[USENIX](https://www.usenix.org/)、[ACL Anthology](https://aclanthology.org/)、[OpenReview](https://openreview.net/)、[PMLR](https://proceedings.mlr.press/)、[NeurIPS](https://proceedings.neurips.cc/) 及 [Crossref](https://www.crossref.org/) 等公开题录整理。各项工作均标明作者和原文入口，文章、论文和图表的版权归各自作者与出版方。仓库不打包论文 PDF 或原始摘要。正式引用时请以作者和出版方的最新记录为准。

## 前端素材

桌面阅读界面的设计参考 Apple 的 [Mac 窗口和工具栏演示](https://developer.apple.com/videos/play/wwdc2025/310/) 与 [Liquid Glass 设计说明](https://developer.apple.com/videos/play/wwdc2025/219/)。应用图标、星图、路线地图和图表由本项目绘制。界面截图、动图和操作录屏使用隔离的演示数据和公开题录。

三处地形及相关渲染图使用 [Copernicus GLO-30](https://registry.opendata.aws/copernicus-dem/) 的地表高程数据，经取样、投影和光照处理。请随衍生资料保留[完整来源声明与免责说明](radar/static/scenery/NOTICE.txt)，原始数据遵循[数据提供方的许可](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf)。山湖晨光为 AI 生成的虚构插画。[取景、生成过程与插画提示词](docs/scenery.md)

- [Geist 与 Geist Mono](https://github.com/vercel/geist-font) 的拉丁字符可变字体来自 Fontsource 的 [Geist](https://www.npmjs.com/package/@fontsource-variable/geist) 和 [Geist Mono](https://www.npmjs.com/package/@fontsource-variable/geist-mono) 5.3.1 包。原始 WOFF2 文件随站点提供，采用 SIL Open Font License 1.1，见 [Geist 许可](radar/static/fonts/geist-OFL.txt)和 [Geist Mono 许可](radar/static/fonts/geist-mono-OFL.txt)。
- GitHub 登录按钮使用 [Primer Octicons](https://github.com/primer/octicons) 19.44.0 的 `mark-github-24`，保留 [MIT 许可](radar/static/Octicons-LICENSE.txt)。GitHub 名称与标志归 GitHub 所有。

## 技术依赖

感谢 [Flask](https://github.com/pallets/flask)、[Waitress](https://github.com/Pylons/waitress)、[defusedxml](https://github.com/tiran/defusedxml)、[SQLite](https://sqlite.org/)、[Docker Compose](https://github.com/docker/compose)、[Playwright](https://github.com/microsoft/playwright) 与 [Ruff](https://github.com/astral-sh/ruff)。可选翻译功能通过 [Ollama](https://github.com/ollama/ollama) 在本机运行 [Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507)。各项依赖沿用各自的许可。

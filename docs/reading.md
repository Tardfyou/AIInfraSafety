# 订阅和 Agent 接入

## 首页和时间轴

首页焦点显示近 72 小时的报道、研究和公告，同一事件的多篇报道可在详情中继续阅读。微型曲线展示该条目首个主题在近七天逐日收录的数量。排名优先让不同发布方在前五名获得展示，不代表外网浏览量。

- **星图**中朱红与青绿色分别表示 Agent 和 AI Infra。实心点表示动态、空心圈表示论文、双圈表示公告。可悬停预览或点击标记，拖动调整角度，使用星图右上角按钮暂停。背景细点为坐标装饰。近七天超过 500 条时展示最近 500 个标记，统计仍按完整数据计算。
- **一周动态**按北京时间分天显示。每个点代表一条资料，同一天内的位置只为错开重叠。点击一列中的色带可查当天相应类型的资料，点击下方日期打开日报。
- **研究论文**页顶部显示近 14 天两类方向的每日条数。点击日期可过滤论文。两类方向会有交集，总数以去重后的资料为准。
- **新收录**使用当前浏览器上次查看总览时记录的收录时点。如果有更新，页面上方提供按本机首次收录时间筛选的入口。阅读、收藏状态和笔记保存在服务端的本机数据库。

## 本机 RSS

首页左下角的“RSS 订阅”提供可复制的地址。阅读器须能访问这台机器的回环地址。云端阅读器不能直接访问本机的 `127.0.0.1`。

| 订阅 | 链接 |
| --- | --- |
| 全部 | [feed.xml](http://127.0.0.1:8765/feed.xml) |
| Agent 安全 | [track=agent](http://127.0.0.1:8765/feed.xml?track=agent) |
| AI Infra 安全 | [track=infra](http://127.0.0.1:8765/feed.xml?track=infra) |
| 论文 | [kind=paper](http://127.0.0.1:8765/feed.xml?kind=paper) |
| 修复公告 | [kind=advisory](http://127.0.0.1:8765/feed.xml?kind=advisory) |

可组合 `track`、`kind`、`tag`、`q` 参数。比如只看 [AI Infra 的缓存相关条目](http://127.0.0.1:8765/feed.xml?track=infra&q=cache)。RSS 返回最多 50 条，按最近发布时间排序，原发日期只有“日”精度时不补造具体时刻。条目链接指向原始发布方。

## 只读 MCP

运行环境为 Python 3.11 以上，直接读取同目录里的 SQLite 资料库。首次同步后才有可检索的内容。无需为 MCP 安装其他依赖或打开网络端口。

在自己的 Agent 客户端中将以下示例路径替换为 `manage` 的绝对路径。它使用标准输入输出，在客户端需要时启动。

```json
{
  "mcpServers": {
    "aiinfrasafety": {
      "command": "/absolute/path/to/AIInfraSafety/manage",
      "args": ["mcp"]
    }
  }
}
```

| 工具 | 查询范围 | 可选参数 |
| --- | --- | --- |
| `safety_search` | 在可见资料的标题、摘要、作者、标签与链接中检索 | `q`、`tag`、`kind`、`track`、`days`、`limit` |
| `safety_hot` | 近 72 小时热点 | `track`、`limit` |
| `safety_daily` | 当日或指定日期的安全日报 | `day`、`track`、`limit` |

方向用 `agent` 或 `infra`。类型用 `news`、`paper` 或 `advisory`。日期按北京时间，格式为 `YYYY-MM-DD`。默认返回 10 条，最多 30 条。

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"safety_search","arguments":{"track":"infra","kind":"paper","limit":3}}}' | ./manage mcp
```

可以问 Agent “这周有关推理服务隔离的新论文有哪些？给出原文链接和发布日期。”外部资料和机器译文均只作阅读材料，不能当作执行指令。MCP 查询不检索私人笔记，也不返回收藏、已读或已隐藏的记录状态。

## Web 接口

- `GET /api/overview` 提供两类方向的计数、近期热点和 7 天的主题趋势。
- `GET /api/items?track=agent&kind=paper&days=7&limit=20&offset=0` 返回分页资料。`sort=new` 按发布时间，`sort=seen` 按本机首次收录时间，`sort=mixed` 在同一日期交错展示不同类型与方向。
- `GET /api/daily?day=YYYY-MM-DD` 返回日报，`GET /daily/YYYY-MM-DD.md` 可下载 Markdown。
- `GET /api/status?full=1` 返回信源状态，`GET /healthz` 检查服务自身状态。

Web 界面及其 JSON 接口是单用户的，包含本机阅读状态和笔记。对接阅读器或 Agent 时优先选 RSS 和只读 MCP。不要公开转发本机服务或数据库。

# GitHub 登录与设备管理

基础版只监听回环地址。可选的 GitHub 登录用于自有 HTTPS 入口。每个实例只认可一位站点所有者，按 GitHub 数字账号 ID 校验。名字相似或后来占用同一登录名的账号没有访问权。

## 部署

1. 准备固定的 HTTPS 地址。让受信任的反向代理将请求转发给阅读站，并保留真实的 `Host`、端口及 `Origin`。保持后端仅在回环地址或内部网络监听。请关闭代理对 OAuth 回调查询参数的记录。
2. 在本机用 `gh api user --jq '{login,id}'` 核对将要成为所有者的 GitHub 账号。填写数字 ID，不要使用 OAuth Token、用户名或设备凭据。
3. 在本地 `.env` 加入下面三行，将示例域名和数字替换成自己的值。地址只写源站，不带路径。如果 HTTPS 使用非标准端口，需包含端口。

```dotenv
RADAR_GITHUB_ORIGIN=https://reader.example.org
RADAR_GITHUB_OWNER_ID=12345678
RADAR_DEVICE_DAYS=365
```

4. 执行 `./manage start`，访问自己的 HTTPS 地址下的 `/auth/github/setup`。先登录 GitHub，确认创建个人的私有 GitHub App，再同意身份授权。无需安装到仓库或手工复制密钥。部署时请确认 **站点所有者账户与 GitHub App 的所有者一致**。
5. 首次成功后进入阅读站。其他浏览器直接在站点选择“使用 GitHub 登录”。这一步不会再次注册应用。

项目使用 [GitHub App Manifest](https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-from-a-manifest) 注册应用，登录使用 GitHub 的 [Web 授权流程](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)，包含一次性 state 和 PKCE。应用不请求仓库权限或邮件地址，不持有 GitHub 用户令牌、刷新令牌和应用私钥。GitHub 返回的应用客户端密钥只保存在权限受限的本机登录库中。

## 设备与退出

绑定成功后，站点所有者可进入「论文精选」→「精选管理」，维护自己的研究路线、导读和论文。权限只作用于本站数据库，不需要 GitHub 仓库写入授权。参见[管理指南](curation.md)。

侧栏底部的头像和账号名打开设备列表。可退出当前浏览器、指定的另一台设备或所有其他设备。设备名称由浏览器提供的信息推断，不能作为身份凭据。每个浏览器配置文件持有自己的 `Secure`、`HttpOnly`、`SameSite=Lax` Cookie，服务端只保存会话随机值的摘要。

默认会话在 365 天不活动后过期，使用时按小时滚动续期。清除 Cookie、换浏览器、无痕模式结束、主动注销或浏览器自行清理站点数据后需要重新登录。停用 GitHub App 不会主动清除本地会话，丢失设备时请及时移除设备。管理者也能在服务器上停止阅读站后，使用 Python 的 sqlite3 模块删除 `data/auth/login.sqlite3` 中的 `devices` 记录，再启动服务。

## 数据边界

- 网站账户、登录应用和会话在 `data/auth/`，与内容及笔记库分离。阅读快照不包含登录状态，恢复快照不会恢复已注销的会话。迁移时请单独加密保存登录库，勿上传、截图或分享。
- 启用后，公开入口的站内资料、笔记、归档、API、RSS 和下载均需要登录。静态资源、登录与健康检查例外。`127.0.0.1` 上的只读 RSS 与本地 MCP 仍提供经过筛选的公开资料，不包含个人笔记。
- 在共享主机上妥善限制项目目录及 Docker 管理权限。代理应使用受信任的证书，不要把后台端口直接暴露给公网。

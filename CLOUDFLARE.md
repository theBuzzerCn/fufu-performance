# Cloudflare Pages 镜像部署

本站以 GitHub Pages 为主地址，Cloudflare Pages 作为独立的静态镜像。两个平台使用同一份仓库代码，但构建路径不同：

- GitHub Pages 项目站点：`VITE_BASE_PATH=/fufu-performance/`
- Cloudflare Pages 根站点：`VITE_BASE_PATH=/`

`.github/workflows/deploy-pages.yml` 负责前者，`.github/workflows/deploy-cloudflare.yml` 负责后者。

## 一、准备 Cloudflare 授权

1. 登录 Cloudflare，在账号首页取得 **Account ID**。
2. 创建 API Token，至少授予账号级 **Cloudflare Pages: Edit** 权限。
3. 打开 GitHub 仓库的 **Settings → Secrets and variables → Actions**。
4. 添加两个 Repository secrets：

```text
CLOUDFLARE_ACCOUNT_ID
CLOUDFLARE_API_TOKEN
```

不要把 Token 写入代码、Issue、README 或提交记录。

## 二、配置 GitHub 仓库变量

在 Actions 的 **Variables** 中添加：

```text
CLOUDFLARE_PAGES_ENABLED=true
CLOUDFLARE_PAGES_PROJECT=fufu-performance
```

如果需要使用其他 Pages 项目名，可以修改 `CLOUDFLARE_PAGES_PROJECT`。`CLOUDFLARE_PAGES_ENABLED` 未设为 `true` 时，普通推送不会调用 Cloudflare；仍可在 Actions 页面手动运行 `Deploy Cloudflare Pages`。

## 三、首次部署

手动运行 `Deploy Cloudflare Pages`。工作流会：

1. 安装依赖并校验投稿。
2. 以根路径 `/` 构建 Vue 静态文件。
3. 检查 Cloudflare Pages 项目，不存在时自动创建。
4. 将 `dist/` 通过 Wrangler 直接上传到 Cloudflare Pages。

首次成功部署后，以 Cloudflare 或 Actions 输出返回的真实地址为准。项目名固定时通常为：

```text
https://fufu-performance.pages.dev
```

只有看到实际部署成功后，才把这个地址写入 GitHub 仓库变量：

```text
CLOUDFLARE_PAGES_URL=https://实际部署地址
```

随后重新运行一次 `Deploy GitHub Pages`。底部备用地址提示只读取这个变量；变量为空时不会显示，更不会展示虚构或尚未部署的链接。

## 四、访问与可用性说明

- Cloudflare Pages 会通过 Cloudflare 边缘节点提供静态文件，可降低单一托管地址失效带来的影响。
- `pages.dev` 在其他网络环境中仍可能不可访问，Cloudflare 不承诺绕过任何地区网络限制。
- 如需要更稳定的入口，可以在 Cloudflare Pages 项目上绑定自己购买的域名，例如 `performance.example.com`。GitHub Pages 镜像也可以独立绑定另一个域名。
- 静态镜像只提供页面与公开材料，不承担网页表单直传；评论投稿仍通过 GitHub Issue 或 Git PR 审核。

## 五、停用镜像

将 `CLOUDFLARE_PAGES_ENABLED` 改为 `false` 或删除该变量，即可停止后续自动部署。已部署的 Cloudflare 项目需要到 Cloudflare 控制台删除或暂停。

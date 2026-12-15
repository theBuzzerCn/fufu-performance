# 中电福富 · 克扣绩效工资维权页（Vue 版）

这是把 `https://fuckffcs.traesite.cn/` 的公开静态页面整理成的 Vue 3 + Vite 工程，原始资源快照日期为 2026-12-15。

## 已有功能

- 金额联动：输入应发绩效、实发绩效、月数和人数后自动估算差额。
- 证据清单：12 个勾选项保存在浏览器 `localStorage`，不上传数据。
- 分享与存档：支持复制当前链接、打印或另存为 PDF。
- 公开材料与留言：按类型筛选已审核内容，文字只按纯文本渲染，附件支持图片和 PDF。
- 评论区优先展示：员工评论位于首屏后的第一个内容区，最新一条使用置顶大卡突出显示。
- 简化投稿表单：GitHub Issue 表单支持自定义昵称、评论正文和直接拖入脱敏图片或 PDF。
- 双静态镜像：GitHub Pages 为主站，Cloudflare Pages 可按独立根路径部署；底部只在实际部署成功后显示备用地址。
- Git 审核发布：投稿先放在待审核目录，维护者移入已批准目录并合并后自动上线。
- 响应式界面：包含桌面、手机和打印样式。
- 入场动画：使用 `IntersectionObserver`，沿用原站效果。

## 工程结构

```text
src/
├── App.vue              # 页面结构、响应式状态和交互
├── assets/site.css      # 从原站保留的布局与响应式样式
├── assets/brand.css     # FFCS 蓝白主题、品牌标志和打印配色
├── assets/campaign.css  # 议题行动页风格与最终视觉覆盖
├── assets/ffcs-logo.png # FFCS 官方透明底标志
├── data/content.js      # 卡片、法条、清单和电话等静态内容
└── main.js              # Vue 入口

public/
├── submission-template.json       # 下载给投稿者填写的模板
└── submissions/approved/          # 审核通过后才会公开的内容和附件

submissions/pending/               # 待审核内容，不会构建到网页
scripts/prepare-submissions.mjs    # 校验投稿并自动生成页面索引
.github/workflows/                 # PR 校验与 GitHub Pages 部署
```

## Git 投稿与 GitHub Pages

投稿和审核规则见 [CONTRIBUTING.md](CONTRIBUTING.md)，维护者操作见 [REVIEWING_SUBMISSIONS.md](REVIEWING_SUBMISSIONS.md)。

基本流程：

1. 最简单的方式是员工填写 GitHub“员工评论与图片投稿”Issue 表单，自定义昵称并拖入脱敏图片或 PDF。
2. 需要完整 Git 流程的投稿者在 `submissions/pending/<id>/` 添加 `submission.json` 和脱敏附件，运行校验后发起 Pull Request。
3. 维护者审核 Issue 后添加 `approved` 标签，工作流会自动下载 GitHub 附件、生成投稿 JSON 并创建发布 PR。
4. 投稿 PR 会先合并到待审核目录，此时仍不会公开；发布时从最新 `main` 把整个目录移入 `public/submissions/approved/<id>/` 并提交发布 PR。
5. 发布 PR 合并到 `main` 后，`Deploy GitHub Pages` 工作流自动构建并发布。自动化 PR 会关闭原 Issue；页面和投稿索引均从已批准目录生成。

仓库的 Pages Source 需要设为 **GitHub Actions**。在本地预览 GitHub 链接按钮时，可参照 `.env.example` 设置 `VITE_REPOSITORY_URL`；正式部署时工作流会自动设置仓库地址和 Pages 子路径。

Cloudflare Pages 备用镜像的准备、授权、仓库变量和上线步骤见 [CLOUDFLARE.md](CLOUDFLARE.md)。GitHub Pages 构建会读取仓库变量 `CLOUDFLARE_PAGES_URL`，仅在 Cloudflare 地址实际部署成功后把备用入口写入页脚。


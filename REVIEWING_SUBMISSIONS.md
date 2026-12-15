# 审核与发布投稿

## 仓库设置

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。
2. 建议保护 `main` 分支：禁止直接推送，要求 Pull Request、至少一次批准和状态检查 `Validate submissions`。
3. 投稿 PR 只应出现在 `submissions/pending/`，审查代码时可以要求作者修正，但不要在 PR 分支里提前放进 `approved`。
4. 部署工作流使用官方 Pages Actions，不需要额外部署密钥。

## 审核员工 Issue 投稿

员工通过 `.github/ISSUE_TEMPLATE/employee-comment.yml` 提交时，昵称、正文和审核说明会出现在表单标题下，图片或 PDF 是 GitHub 托管的附件。

1. 正文和附件在 Issue 中同样属于公开内容；发现敏感信息时不要复制或扩散，先要求发布者编辑或删除。
2. 审核通过后新建 `public/submissions/approved/issue-<Issue编号>-<短标识>/submission.json`。
3. `displayName` 填自定义昵称，`body` 填评论正文，`type` 使用 `comment` 或 `material`。
4. 把审核通过的附件下载到同一目录的 `evidence/` 下，改成安全文件名，并在 `evidence` 数组中逐项登记。
5. 文件仍然只能是 PNG、JPG、JPEG、WEBP 或 PDF，大小和数量遵循投稿校验规则。
6. 运行 `npm run validate:submissions` 和 `npm run build`，再按正常发布 PR 流程合并上线。

Issue 里的“给审核者的补充说明”默认不公开，除非它也被明确写入 `body`。维护者在发布评论后可以关闭 Issue，并在关闭说明中注明对应页面记录。

## 每份材料的固定审核步骤

1. **身份与联系方式**：检查正文、文件名、标签和附件元数据。公开版不要出现手机号、邮箱、工号、住址或身份证件。
2. **附件画面**：打开每一张图片和 PDF，检查头像、姓名、二维码、签名、银行账号、内部网址、水印和隐藏修订。
3. **事实与表达**：区分“本人经历”“听说”“推测”和明确指控；无法证实的内容要求改为提问、匿名线索或删除。
4. **版权与第三方权利**：确认投稿者有权公开。不要合并通讯录、客户资料、完整聊天导出或带保密标识的材料。
5. **最小化**：只保留支持叙述所需的月份、金额、评分项目和制度文字，能删的身份字段全部删除。
6. **Git 历史**：如果 PR 曾提交未脱敏原件，不要只在新提交里覆盖；要求重写分支或关闭后重新提交，避免原件残留在历史记录中。

## 通过后如何发布

先合并原投稿 PR。由于内容仍在 `pending`，此时公开页面不会出现它。然后从最新 `main` 新建发布分支，将整个目录移动，不要只移动 JSON：

```bash
git switch main
git pull
git switch -c publish/你的-id
git mv submissions/pending/你的-id public/submissions/approved/你的-id
npm run validate:submissions
npm run build
git add public/submissions/approved/你的-id
git commit -m "publish: 你的-id"
```

发起并合并发布 PR。合并到 `main` 后，`Deploy GitHub Pages` 工作流会自动生成最新页面。

## 不通过或需要修改

- 不要合并有隐私风险的材料。
- 在 PR 中只指出需要删除或遮盖的具体位置，避免重复扩散敏感内容。
- 内容不属于本页面主题、无法核实或可能侵犯第三方权益时，可以关闭 PR。
- PR 被关闭不会删除 GitHub 上的原分支记录；若包含敏感原件，应要求作者删除分支和相关提交。

## 撤回已发布内容

先按投稿者合理要求移除，再补充事实或说明：

```bash
git mv public/submissions/approved/你的-id submissions/withdrawn/你的-id
npm run validate:submissions
npm run build
```

提交并合并后重新部署。由于 GitHub Pages 和 Git 历史可能保留旧版本，涉及严重隐私泄露时还要检查分支、fork、Actions 缓存和搜索引擎缓存。

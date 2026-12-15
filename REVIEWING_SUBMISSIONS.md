# 审核与发布投稿

## 仓库设置

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。
2. 建议保护 `main` 分支：禁止直接推送，要求 Pull Request、至少一次批准和状态检查 `Validate submissions`。
3. 投稿 PR 只应出现在 `submissions/pending/`，审查代码时可以要求作者修正，但不要在 PR 分支里提前放进 `approved`。
4. 部署工作流使用官方 Pages Actions，不需要额外部署密钥。

## 审核员工 Issue 投稿

员工通过 `.github/ISSUE_TEMPLATE/employee-comment.yml` 提交时，昵称、正文和审核说明会出现在表单标题下，图片或 PDF 是 GitHub 托管的附件。

1. 正文和附件在 Issue 中同样属于公开内容；发现敏感信息时不要添加通过标签，先要求发布者编辑或删除。
2. 确认昵称、正文和每一张图片已经脱敏、内容适合公开后，由仓库拥有者给 Issue 添加 `approved` 标签。
3. `Prepare publication PR from approved issue` 工作流会解析表单，把正文和评论中的图片转换为 `public/submissions/approved/issue-<Issue编号>/`。
4. 工作流自动运行投稿校验和站点构建，将结果推送到 `automation/issue-<Issue编号>` 分支并创建 PR，然后给 Issue 添加 `ready-to-merge` 标签。
5. 维护者检查 PR 中的实际文字和图片预览，确认没有新增信息后点击合并。PR 合并会关闭原 Issue，并触发 GitHub Pages 部署。
6. 如果发布前需要修改，直接编辑 Issue 后移除并重新添加 `approved`，工作流会更新同一个自动化分支和 PR。

Issue 里的“给审核者的补充说明”默认不公开，除非它也被明确写入 `body`。维护者在发布评论后可以关闭 Issue，并在关闭说明中注明对应页面记录。

自动化不会把 Issue 里的任意链接当成附件下载：只接受 GitHub 托管的附件地址，并限制为 PNG、JPG、JPEG、WEBP、PDF 和规定的大小。下载失败、正文过短、缺少授权或类型不匹配时，工作流会停止，不会创建 PR。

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

# 提交留言与材料

这是一个纯静态 GitHub Pages 工程，不接收网页表单直传。所有公开内容都通过 Git 提交和 Pull Request 审核进入仓库。

## 最简单的方式：GitHub 评论表单

如果不想学习 Git，可以使用仓库提供的 GitHub Issue 表单：

1. 打开页面最前面的“打开评论投稿表单”，或者在 GitHub 新建 Issue 时选择“员工评论与图片投稿”。
2. 填写自定义昵称和纯文本评论。
3. 把已经脱敏的图片或 PDF 直接拖进附件栏。
4. 勾选公开授权和隐私确认后提交。

Issue 提交只进入审核队列，**不会直接显示在 GitHub Pages**。维护者审核后，只需给 Issue 添加 `approved` 标签；GitHub Actions 会自动解析昵称、评论和附件，校验并创建发布 Pull Request。维护者检查生成的 PR 后点击合并即可上线。GitHub Issue 本身是公开的，上传前仍然必须做好脱敏。

仓库需要预先创建 `submission`、`pending-review`、`approved` 和 `ready-to-merge` 标签。只有仓库拥有者手动添加 `approved` 才会触发自动 PR；机器账号不能直接触发发布。

下面的 Git Pull Request 流程适合需要完整查看原始 JSON、批量提交材料或参与代码维护的贡献者，也是维护者最终发布使用的正式流程。

## 一、投稿前必须确认

- 只提交你本人经历、你已获授权整理的材料，或可以依法公开的信息。
- 文字按纯文本发布，不要写 HTML 或脚本。
- 禁止在公开仓库填写手机号、邮箱、身份证号、银行卡号、工号或住址。
- 图片、PDF 上传前必须遮盖姓名、头像、二维码、签名、客户信息和内部系统地址等。
- 遮盖必须直接做在原图上。只加一个能取消的图层，不算完成遮盖。
- 不要为了投稿上传未经处理的完整聊天记录、通讯录或公司文件包。
- 个人判断写清楚，不要把他人的未经证实经历写成确定事实。

## 二、创建投稿目录

投稿放在待审核目录，目录名和 `id` 必须完全一致：

```text
submissions/pending/<id>/
├── submission.json
└── evidence/
    ├── wage-statement.png
    └── objection-letter.pdf
```

`id` 长度为 6–64，只能使用小写字母、数字和连字符，例如：

```text
20261215-wage-comment-01
20261215-quarterly-review-case
```

可以直接下载并修改 [`public/submission-template.json`](public/submission-template.json)。

## 三、字段说明

| 字段 | 规则 |
| --- | --- |
| `schemaVersion` | 固定为 `1` |
| `id` | 与目录名一致的小写标识 |
| `type` | `comment` 文字留言、`case` 个案记录、`material` 材料线索 |
| `title` | 2–80 个字符 |
| `displayName` | 1–30 个字符，可使用“匿名劳动者” |
| `submittedAt` | `YYYY-MM-DD` |
| `body` | 2–12000 个字符，纯文本 |
| `tags` | 最多 5 个，每个不超过 20 个字符 |
| `evidence` | 最多 8 份，每项格式为 `{ "label": "...", "file": "evidence/..." }` |
| `consent` | 确认可以公开后再设为 `true` |

允许的附件：

- 图片：PNG、JPG、JPEG、WEBP，单张不超过 8 MB
- 文档：PDF，单个不超过 10 MB
- 单条投稿附件总量不超过 24 MB

为了安全，不接受 SVG、HTML、脚本、压缩包、Office 文件和可执行文件。需要提交这类原始材料时，请先自行脱敏并转成 PDF 或图片。

## 四、本地校验

需要 Node.js 22 或更新版本：

```bash
npm ci
npm run validate:submissions
npm run dev
```

`validate:submissions` 会检查字段、目录名、附件扩展名、大小、路径穿越、常见联系方式模式以及待审核位置。它不能识别图片中的隐私，因此人工检查仍然必须做。

待审核目录不会显示在页面中。只有 `public/submissions/approved/` 下的内容会被构建进页面。

## 五、提交 Pull Request

```bash
git checkout -b submission/你的-id
git add submissions/pending/你的-id
git commit -m "submission: 你的-id"
git push -u origin submission/你的-id
```

然后在 GitHub 向主分支发起 Pull Request，并完整填写检查清单。

## 六、审核与发布

维护者审核通过后：

1. 先合并投稿 PR。此时目录仍在 `pending`，所以合并后也不会出现在网页。
2. 维护者从最新 `main` 新建发布分支，把整个目录从 `submissions/pending/<id>/` 移到 `public/submissions/approved/<id>/`。
3. 再运行 `npm run validate:submissions` 和 `npm run build`，提交发布 PR。
4. 发布 PR 合并到 `main` 后，GitHub Actions 会重新构建并部署 GitHub Pages。
5. 页面构建时自动扫描已批准目录，不需要手动维护另一份索引。

未经审核的内容不会因为普通提交进入 `pending` 而自动公开。

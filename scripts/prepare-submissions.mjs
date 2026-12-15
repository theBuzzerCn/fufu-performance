#!/usr/bin/env node

import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pendingRoot = path.join(projectRoot, 'submissions', 'pending')
const approvedRoot = path.join(projectRoot, 'public', 'submissions', 'approved')
const generatedFile = path.join(projectRoot, 'src', 'generated', 'submissions.json')
const checkOnly = process.argv.includes('--check')

const allowedTypes = new Set(['comment', 'case', 'material'])
const allowedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.pdf'])
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const maxFileBytes = {
  image: 8 * 1024 * 1024,
  pdf: 10 * 1024 * 1024,
}
const maxTotalBytes = 24 * 1024 * 1024
const errors = []
const warnings = []
const approvedSubmissions = []

function addError(file, message) {
  errors.push(`${file}: ${message}`)
}

function addWarning(file, message) {
  warnings.push(`${file}: ${message}`)
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function checkText(value, field, file, min, max) {
  if (typeof value !== 'string') {
    addError(file, `${field} 必须是字符串`)
    return false
  }

  const length = value.trim().length
  if (length < min || length > max) {
    addError(file, `${field} 长度必须为 ${min}–${max} 个字符`)
    return false
  }
  return true
}

function checkPrivacyText(value, field, file) {
  if (typeof value !== 'string') return

  const rules = [
    ['手机号', /(?<!\d)1[3-9]\d{9}(?!\d)/],
    ['身份证号', /(?<!\d)\d{17}[\dXx](?!\d)/],
    ['银行卡号', /(?<!\d)\d{16,19}(?!\d)/],
    ['电子邮箱', /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i],
  ]

  for (const [name, pattern] of rules) {
    if (pattern.test(value)) {
      addError(file, `${field} 疑似包含${name}，公开仓库中不得出现直接身份或联系方式`)
    }
  }
}

function isSafeRelativePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 180) return false
  if (value.includes('\\') || path.posix.isAbsolute(value)) return false
  const normalized = path.posix.normalize(value)
  return normalized === value && !normalized.startsWith('../') && normalized !== '..'
}

async function listSubmissionFolders(root) {
  await fs.mkdir(root, { recursive: true })
  const entries = await fs.readdir(root, { withFileTypes: true })
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right))
}

async function validateSubmission(folderRoot, folderName, approvalState) {
  const submissionPath = path.join(folderRoot, folderName, 'submission.json')
  const displayPath = path.relative(projectRoot, submissionPath)

  let raw
  try {
    raw = await fs.readFile(submissionPath, 'utf8')
  } catch {
    addError(displayPath, '缺少 submission.json')
    return null
  }

  let data
  try {
    data = JSON.parse(raw)
  } catch (error) {
    addError(displayPath, `JSON 解析失败：${error.message}`)
    return null
  }

  if (!isPlainObject(data)) {
    addError(displayPath, '根节点必须是 JSON 对象')
    return null
  }

  if (data.schemaVersion !== 1) addError(displayPath, 'schemaVersion 必须为 1')
  if (
    typeof data.id !== 'string'
    || !/^[a-z0-9][a-z0-9-]{5,63}$/.test(data.id)
  ) {
    addError(displayPath, 'id 必须为 6–64 位小写字母、数字或连字符')
  } else if (data.id !== folderName) {
    addError(displayPath, 'id 必须与所在文件夹名称完全一致')
  }

  if (!allowedTypes.has(data.type)) {
    addError(displayPath, 'type 只能是 comment、case 或 material')
  }

  const titleOk = checkText(data.title, 'title', displayPath, 2, 80)
  const nameOk = checkText(data.displayName, 'displayName', displayPath, 1, 30)
  const bodyOk = checkText(data.body, 'body', displayPath, 10, 12000)

  if (typeof data.submittedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.submittedAt)) {
    addError(displayPath, 'submittedAt 必须是 YYYY-MM-DD 格式')
  } else if (Number.isNaN(Date.parse(`${data.submittedAt}T00:00:00Z`))) {
    addError(displayPath, 'submittedAt 不是有效日期')
  }

  if (data.consent !== true) {
    addError(displayPath, 'consent 必须明确设为 true，确认同意公开')
  }

  const tags = Array.isArray(data.tags) ? data.tags : []
  if (!Array.isArray(data.tags)) addError(displayPath, 'tags 必须是数组')
  if (tags.length > 5) addError(displayPath, 'tags 最多 5 个')
  tags.forEach((tag, index) => checkText(tag, `tags[${index}]`, displayPath, 1, 20))

  const evidence = Array.isArray(data.evidence) ? data.evidence : []
  if (!Array.isArray(data.evidence)) addError(displayPath, 'evidence 必须是数组')
  if (evidence.length > 8) addError(displayPath, 'evidence 最多 8 项')
  if (data.type === 'material' && evidence.length === 0) {
    addError(displayPath, 'material 类型至少需要附上一份材料')
  }

  for (const [field, value] of [
    ['title', data.title],
    ['displayName', data.displayName],
    ['body', data.body],
    ...tags.map((tag, index) => [`tags[${index}]`, tag]),
  ]) {
    checkPrivacyText(value, field, displayPath)
  }

  const normalizedEvidence = []
  let totalBytes = 0

  for (const [index, item] of evidence.entries()) {
    const label = `evidence[${index}]`
    if (!isPlainObject(item)) {
      addError(displayPath, `${label} 必须是对象`)
      continue
    }

    const labelOk = checkText(item.label, `${label}.label`, displayPath, 1, 40)
    if (labelOk) checkPrivacyText(item.label, `${label}.label`, displayPath)

    if (!isSafeRelativePath(item.file)) {
      addError(displayPath, `${label}.file 必须是文件夹内使用 / 的安全相对路径`)
      continue
    }

    const absolutePath = path.resolve(folderRoot, folderName, item.file)
    const relativeToFolder = path.relative(path.join(folderRoot, folderName), absolutePath)
    if (relativeToFolder.startsWith('..') || path.isAbsolute(relativeToFolder)) {
      addError(displayPath, `${label}.file 不能指向提交文件夹之外`)
      continue
    }

    const extension = path.extname(item.file).toLowerCase()
    if (!allowedExtensions.has(extension)) {
      addError(displayPath, `${label}.file 仅允许 PNG、JPG、JPEG、WEBP 或 PDF`)
      continue
    }

    let stat
    try {
      stat = await fs.lstat(absolutePath)
    } catch {
      addError(displayPath, `${label}.file 指向的文件不存在：${item.file}`)
      continue
    }

    if (!stat.isFile() || stat.isSymbolicLink()) {
      addError(displayPath, `${label}.file 必须是普通文件，不能是目录或符号链接`)
      continue
    }

    const mediaType = imageExtensions.has(extension) ? 'image' : 'pdf'
    if (stat.size > maxFileBytes[mediaType]) {
      addError(displayPath, `${label}.file 超过 ${mediaType === 'image' ? '8 MB' : '10 MB'} 限制`)
      continue
    }

    totalBytes += stat.size
    normalizedEvidence.push({
      label: item.label.trim(),
      mediaType,
      url: `submissions/approved/${folderName}/${item.file}`,
      bytes: stat.size,
    })
  }

  if (totalBytes > maxTotalBytes) {
    addError(displayPath, '单个提交的附件总大小不能超过 24 MB')
  }

  if (approvalState === 'pending') {
    addWarning(displayPath, '仍处于待审核目录，不会出现在正式页面')
  }

  if (!titleOk || !nameOk || !bodyOk || errors.some((error) => error.startsWith(displayPath))) {
    return null
  }

  return {
    id: data.id,
    type: data.type,
    title: data.title.trim(),
    displayName: data.displayName.trim(),
    submittedAt: data.submittedAt,
    body: data.body.trim(),
    tags: tags.map((tag) => tag.trim()),
    evidence: normalizedEvidence,
  }
}

async function main() {
  const pendingFolders = await listSubmissionFolders(pendingRoot)
  const approvedFolders = await listSubmissionFolders(approvedRoot)

  for (const folderName of pendingFolders) {
    await validateSubmission(pendingRoot, folderName, 'pending')
  }

  for (const folderName of approvedFolders) {
    const submission = await validateSubmission(approvedRoot, folderName, 'approved')
    if (submission) approvedSubmissions.push(submission)
  }

  if (errors.length > 0) {
    console.error(`\n提交校验失败，共 ${errors.length} 项：`)
    errors.forEach((error) => console.error(`  ✗ ${error}`))
    process.exitCode = 1
    return
  }

  approvedSubmissions.sort(
    (left, right) => right.submittedAt.localeCompare(left.submittedAt) || left.id.localeCompare(right.id),
  )

  if (!checkOnly) {
    await fs.mkdir(path.dirname(generatedFile), { recursive: true })
    await fs.writeFile(generatedFile, `${JSON.stringify(approvedSubmissions, null, 2)}\n`, 'utf8')
  }

  if (warnings.length > 0) {
    warnings.forEach((warning) => console.warn(`  ! ${warning}`))
  }

  console.log(
    `提交校验通过：待审核 ${pendingFolders.length} 条，正式展示 ${approvedSubmissions.length} 条。`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

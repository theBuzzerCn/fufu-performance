#!/usr/bin/env node

import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const approvedRoot = path.join(projectRoot, 'public', 'submissions', 'approved')
const allowedHosts = new Set([
  'github.com',
  'githubusercontent.com',
  'private-user-images.githubusercontent.com',
])
const mimeExtensions = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
}
const maxBytesByType = {
  image: 8 * 1024 * 1024,
  pdf: 10 * 1024 * 1024,
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

function decodeEntities(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function normalizeHeading(value) {
  return value.trim().replace(/\s+/g, ' ')
}

export function parseIssueSections(body) {
  const sections = {}
  let current = null

  for (const line of String(body || '').replaceAll('\r\n', '\n').split('\n')) {
    const heading = line.match(/^###\s+(.+?)\s*$/)
    if (heading) {
      current = normalizeHeading(heading[1])
      sections[current] = []
      continue
    }
    if (current) sections[current].push(line)
  }

  return Object.fromEntries(
    Object.entries(sections).map(([heading, lines]) => [
      heading,
      lines.join('\n').trim(),
    ]),
  )
}

function getSection(sections, matcher) {
  const entry = Object.entries(sections).find(([heading]) => matcher(heading))
  return entry ? entry[1] : ''
}

function isNoResponse(value) {
  return value.trim() === '_No response_'
}

function isAllowedAttachmentUrl(value) {
  try {
    const url = new URL(decodeEntities(value))
    if (url.protocol !== 'https:') return false
    if (url.hostname === 'github.com') {
      return (
        url.pathname.startsWith('/user-attachments/assets/')
        || /^\/[^/]+\/[^/]+\/assets\/[^/]+$/.test(url.pathname)
      )
    }
    return allowedHosts.has(url.hostname)
  } catch {
    return false
  }
}

export function extractMediaAndText(markdown, source) {
  const media = []
  let text = String(markdown || '').replaceAll('\r\n', '\n')

  text = text.replace(/<img\b[^>]*>/gis, (tag) => {
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]
    if (src && isAllowedAttachmentUrl(src)) {
      media.push({
        url: decodeEntities(src),
        label: source === 'comment' ? '评论附图' : '投稿材料',
      })
    }
    return ' '
  })

  text = text.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, (whole, alt, url) => {
    if (!isAllowedAttachmentUrl(url)) return whole
    media.push({
      url: decodeEntities(url),
      label: alt.trim() || (source === 'comment' ? '评论附图' : '投稿材料'),
    })
    return ' '
  })

  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (whole, label, url) => {
    if (!isAllowedAttachmentUrl(url)) return whole
    media.push({
      url: decodeEntities(url),
      label: label.trim() || (source === 'comment' ? '评论附图' : '投稿材料'),
    })
    return ' '
  })

  text = decodeEntities(
    text
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n'),
  ).trim()

  return { media, text }
}

export function parseEmployeeComment(body) {
  const sections = parseIssueSections(body)
  const nickname = getSection(sections, (heading) => heading === '自定义昵称').trim()
  const commentRaw = getSection(sections, (heading) => heading === '评论正文')
  const materialRaw = getSection(sections, (heading) => heading.startsWith('图片或 PDF 材料'))
  const consentRaw = getSection(sections, (heading) => heading === '公开授权与隐私确认')

  if (!nickname) throw new Error('Issue 缺少“自定义昵称”')
  if (nickname.length > 30) throw new Error('自定义昵称超过 30 个字符')

  const comment = extractMediaAndText(commentRaw, 'comment')
  const material = isNoResponse(materialRaw)
    ? { media: [], text: '' }
    : extractMediaAndText(materialRaw, 'material')

  const media = []
  const seen = new Set()
  for (const item of [...comment.media, ...material.media]) {
    if (seen.has(item.url)) continue
    seen.add(item.url)
    media.push(item)
  }

  let bodyText = comment.text.trim()
  if (!bodyText && media.length > 0) bodyText = '投稿者以图片或材料形式提交了评论内容。'
  if (bodyText.length < 2) throw new Error('评论正文不足 2 个字符，且没有可导入的附件')
  if (bodyText.length > 12000) throw new Error('评论正文超过 12000 个字符')

  const checkedConsent = consentRaw.match(/- \[[xX]\]/g)?.length || 0
  if (checkedConsent < 3) throw new Error('投稿者没有完成三项公开授权与隐私确认')

  if (media.length > 8) throw new Error('附件超过 8 份')

  return { nickname, body: bodyText, media }
}

async function githubRequest(url, token) {
  let lastError
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'fufu-submission-importer',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      })
      if (!response.ok) {
        throw new Error(`GitHub API ${response.status}: ${await response.text()}`)
      }
      return response.json()
    } catch (error) {
      lastError = error
      if (attempt < 5) await sleep(attempt * 1000)
    }
  }
  throw lastError
}

function extensionFromDisposition(value) {
  const match = value?.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i)
  if (!match) return ''
  const filename = decodeURIComponent(match[1].replace(/"$/, ''))
  return path.extname(filename).toLowerCase()
}

function extensionFromUrl(value) {
  try {
    return path.extname(new URL(value).pathname).toLowerCase()
  } catch {
    return ''
  }
}

function validateFileSignature(buffer, extension) {
  if (extension === '.png') {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  if (extension === '.jpg' || extension === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (extension === '.webp') {
    return buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP'
  }
  if (extension === '.pdf') {
    return buffer.subarray(0, 4).toString() === '%PDF'
  }
  return false
}

async function downloadMedia(item, destination, index) {
  let lastError
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(item.url, {
        redirect: 'follow',
        headers: { 'User-Agent': 'fufu-submission-importer', Accept: '*/*' },
      })
      if (!response.ok) throw new Error(`附件下载返回 HTTP ${response.status}`)

      const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
      const extension =
        mimeExtensions[contentType]
        || extensionFromDisposition(response.headers.get('content-disposition'))
        || extensionFromUrl(response.url)
      if (!['.png', '.jpg', '.jpeg', '.webp', '.pdf'].includes(extension)) {
        throw new Error(`不支持的附件类型：${contentType || extension || 'unknown'}`)
      }

      const mediaType = extension === '.pdf' ? 'pdf' : 'image'
      const declaredSize = Number(response.headers.get('content-length') || 0)
      if (declaredSize > maxBytesByType[mediaType]) {
        throw new Error(`附件超过 ${mediaType === 'image' ? '8 MB' : '10 MB'} 限制`)
      }

      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.length > maxBytesByType[mediaType]) {
        throw new Error(`附件超过 ${mediaType === 'image' ? '8 MB' : '10 MB'} 限制`)
      }
      if (!validateFileSignature(buffer, extension)) {
        throw new Error(`附件内容与扩展名 ${extension} 不匹配`)
      }

      const filename = `attachment-${String(index + 1).padStart(2, '0')}${extension}`
      await fs.writeFile(path.join(destination, filename), buffer)
      return { file: `evidence/${filename}`, bytes: buffer.length }
    } catch (error) {
      lastError = error
      if (attempt < 4) await sleep(attempt * 1000)
    }
  }
  throw lastError
}

async function main() {
  const token = process.env.GITHUB_TOKEN
  const repository = process.env.GITHUB_REPOSITORY
  const issueNumber = Number(process.env.ISSUE_NUMBER)

  if (!token || !repository || !Number.isSafeInteger(issueNumber) || issueNumber < 1) {
    throw new Error('缺少 GITHUB_TOKEN、GITHUB_REPOSITORY 或 ISSUE_NUMBER')
  }

  const apiBase = process.env.GITHUB_API_URL || 'https://api.github.com'
  const issue = await githubRequest(
    `${apiBase}/repos/${repository}/issues/${issueNumber}`,
    token,
  )
  const parsed = parseEmployeeComment(issue.body)

  const id = `issue-${issueNumber}`
  const folder = path.join(approvedRoot, id)
  const evidenceFolder = path.join(folder, 'evidence')
  await fs.rm(folder, { recursive: true, force: true })
  await fs.mkdir(evidenceFolder, { recursive: true })

  const evidence = []
  let totalBytes = 0
  try {
    for (const [index, item] of parsed.media.entries()) {
      const downloaded = await downloadMedia(item, evidenceFolder, index)
      totalBytes += downloaded.bytes
      evidence.push({
        label: item.label.slice(0, 40),
        file: downloaded.file,
      })
    }
    if (totalBytes > 24 * 1024 * 1024) {
      throw new Error('附件总量超过 24 MB')
    }
  } catch (error) {
    await fs.rm(folder, { recursive: true, force: true })
    throw error
  }

  const firstLine = parsed.body.split('\n').find((line) => line.trim())?.trim() || ''
  const issueSuffix = String(issue.title || '').replace(/^\[员工评论\]\s*/u, '').trim()
  const title = (issueSuffix || firstLine || `${parsed.nickname} 的图片评论`).slice(0, 80)

  const submission = {
    schemaVersion: 1,
    id,
    type: 'comment',
    title,
    displayName: parsed.nickname,
    submittedAt: String(issue.created_at || new Date().toISOString()).slice(0, 10),
    body: parsed.body,
    tags: ['员工评论', '公开投稿'],
    evidence,
    consent: true,
  }

  await fs.writeFile(
    path.join(folder, 'submission.json'),
    `${JSON.stringify(submission, null, 2)}\n`,
    'utf8',
  )

  const output = process.env.GITHUB_OUTPUT
  if (output) {
    await fs.appendFile(
      output,
      `issue_id=${id}\nbranch=automation/issue-${issueNumber}\nfolder=public/submissions/approved/${id}\n`,
      'utf8',
    )
  }

  console.log(
    `已准备 Issue #${issueNumber}：昵称“${parsed.nickname}”，正文 ${parsed.body.length} 字，附件 ${evidence.length} 份。`,
  )
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : ''
if (import.meta.url === invokedPath) {
  main().catch((error) => {
    console.error(`自动导入失败：${error.message}`)
    process.exitCode = 1
  })
}

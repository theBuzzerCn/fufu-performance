<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  conditions,
  laws,
  phones,
  proofs,
  questions,
  tricks,
} from './data/content'
import approvedSubmissions from './generated/submissions.json'

const PROOF_STORAGE_KEY = 'fufu-perf-proof-v1'
const repositoryUrl = (import.meta.env.VITE_REPOSITORY_URL || '').replace(/\/+$/, '')
const cloudflareMirrorUrl = (import.meta.env.VITE_CLOUDFLARE_MIRROR_URL || '')
  .trim()
  .replace(/\/+$/, '')
const submissionTemplateUrl = `${import.meta.env.BASE_URL}submission-template.json`
const contributionGuideUrl = repositoryUrl ? `${repositoryUrl}/blob/main/CONTRIBUTING.md` : ''
const contributeUrl = repositoryUrl ? `${repositoryUrl}/fork` : ''
const commentSubmissionUrl = repositoryUrl
  ? `${repositoryUrl}/issues/new?template=employee-comment.yml&title=${encodeURIComponent('[员工评论] ')}`
  : ''

const submissionTypeOptions = [
  { value: 'all', label: '全部' },
  { value: 'comment', label: '文字留言' },
  { value: 'case', label: '个案记录' },
  { value: 'material', label: '材料线索' },
]
const submissionTypeLabels = {
  comment: '文字留言',
  case: '个案记录',
  material: '材料线索',
}
const selectedSubmissionType = ref('all')

const employeeComments = computed(() =>
  approvedSubmissions.filter((item) => item.type === 'comment'),
)

const filteredSubmissions = computed(() => {
  if (selectedSubmissionType.value === 'all') return approvedSubmissions
  return approvedSubmissions.filter((item) => item.type === selectedSubmissionType.value)
})

const submissionTypeCounts = computed(() =>
  Object.fromEntries(
    submissionTypeOptions.map(({ value }) => [
      value,
      value === 'all'
        ? approvedSubmissions.length
        : approvedSubmissions.filter((item) => item.type === value).length,
    ]),
  ),
)

function publicAssetUrl(relativePath) {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  return `${base}${relativePath.replace(/^\/+/, '')}`
}

function formatSubmissionDate(value) {
  const [year, month, day] = value.split('-')
  return `${year}.${month}.${day}`
}

const calculator = reactive({
  should: 4000,
  actual: 2200,
  months: 12,
  people: 1,
})

const validNumber = (value, fallback) => {
  const number = Number.parseFloat(value)
  return Number.isFinite(number) && number >= 0 ? number : fallback
}

const money = (value) => `¥${Math.round(value).toLocaleString('zh-CN')}`

const monthlyGap = computed(() =>
  Math.max(0, validNumber(calculator.should, 0) - validNumber(calculator.actual, 0)),
)
const personalTotal = computed(
  () => monthlyGap.value * Math.max(1, validNumber(calculator.months, 1)),
)
const teamTotal = computed(
  () => personalTotal.value * Math.max(1, validNumber(calculator.people, 1)),
)
const deductionRatio = computed(() => {
  const should = validNumber(calculator.should, 0)
  return should > 0 ? Math.round((monthlyGap.value / should) * 100) : 0
})

const proofState = reactive(
  Object.fromEntries(proofs.map(({ id }) => [id, false])),
)
const completedProofs = computed(
  () => proofs.filter(({ id }) => proofState[id]).length,
)
const proofProgress = computed(
  () => (completedProofs.value / proofs.length) * 100,
)
const proofComplete = computed(
  () => completedProofs.value === proofs.length && proofs.length > 0,
)

const toastMessage = ref('')
const toastVisible = ref(false)
let toastTimer
let revealObserver

function showToast(message) {
  toastMessage.value = message
  toastVisible.value = true
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastVisible.value = false
  }, 2200)
}

function loadProofs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROOF_STORAGE_KEY) || '{}') || {}
    proofs.forEach(({ id }) => {
      proofState[id] = Boolean(saved[id])
    })
  } catch {
    // Corrupted or unavailable storage should leave the checklist empty.
  }
}

function saveProofs() {
  const state = {}
  proofs.forEach(({ id }) => {
    if (proofState[id]) state[id] = 1
  })

  try {
    localStorage.setItem(PROOF_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // The checklist still works when storage is blocked.
  }
}

function resetProofs() {
  proofs.forEach(({ id }) => {
    proofState[id] = false
  })
  saveProofs()
  showToast('已重置')
}

function printPage() {
  window.print()
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-1000px'
  document.body.appendChild(textarea)
  textarea.select()

  let success = false
  try {
    success = document.execCommand('copy')
  } catch {
    success = false
  }

  document.body.removeChild(textarea)
  return success
}

async function copyPageLink() {
  const url = window.location.href

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url)
      showToast('链接已复制，发给同事')
      return
    } catch {
      // Fall through to the legacy copy path.
    }
  }

  showToast(
    fallbackCopy(url)
      ? '链接已复制，发给同事'
      : '复制失败，请手动复制地址栏',
  )
}

function setupRevealAnimation() {
  if (!('IntersectionObserver' in window)) return

  const targets = document.querySelectorAll(
    '.tri-card, .trick, .ask, .steps li, .phone, .badge, .stamp, .formula, .proof-tip',
  )

  targets.forEach((element, index) => {
    element.classList.add('reveal')
    element.style.transitionDelay = `${(index % 4) * 60}ms`
  })

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('in')
        revealObserver.unobserve(entry.target)
      })
    },
    { threshold: 0.1, rootMargin: '0px 0px -50px 0px' },
  )

  targets.forEach((element) => revealObserver.observe(element))
}

onMounted(() => {
  loadProofs()
  setupRevealAnimation()
})

onBeforeUnmount(() => {
  revealObserver?.disconnect()
  window.clearTimeout(toastTimer)
})
</script>

<template>
  <header class="campaign-header">
    <div class="mirror-notice">
      <div class="mirror-notice-inner">
        <span>声援并镜像自</span>
        <a
          href="https://fuckffcs.traesite.cn"
          target="_blank"
          rel="noopener noreferrer"
        >
          https://fuckffcs.traesite.cn
        </a>
      </div>
    </div>
    <div class="campaign-bar">
      <a class="campaign-brand" href="#top" aria-label="绩效权益行动页首页">
        <img src="./assets/ffcs-logo.png" alt="" />
        <span>FFCS / 绩效权益行动页</span>
      </a>
      <span class="campaign-stamp">劳动者自发整理</span>
      <nav class="campaign-nav" aria-label="页面导航">
        <a href="#voices-top">评论</a>
        <a href="#what">认定</a>
        <a href="#calc">算账</a>
        <a href="#laws">依据</a>
        <a href="#act">行动</a>
        <a href="#proof">证据</a>
        <a href="#voices">材料</a>
      </nav>
    </div>
  </header>

  <main>
  <section id="top" class="hero campaign-hero">
    <div class="wrap">
      <div class="campaign-hero-meta">
        <span># 克扣绩效</span>
        <span>公开记录</span>
        <span>只讲依据</span>
      </div>

      <h1 class="campaign-title">
        说是“绩效管理”，<br />
        <span>最后只看见一个数字。</span>
      </h1>

      <div class="campaign-intro">
        <p>
          绩效不是恩赐，是工资。别用一句“综合评定”结束讨论：
          <strong>评分依据在哪？计算过程在哪？扣款制度又是谁定的？</strong>
        </p>
        <div class="hero-cta">
          <a class="btn btn-solid" href="#calc">先把账算清楚</a>
          <a class="btn btn-line" href="#ask">看他们该回答什么</a>
        </div>
      </div>

      <div class="campaign-callout">
        <div class="callout-title">
          <span>我们不要解释</span>
          <strong>我们要依据</strong>
        </div>
        <div class="callout-points">
          <span>评分表</span>
          <span>扣分明细</span>
          <span>制度签收</span>
          <span>计算过程</span>
        </div>
      </div>

      <div class="hero-badges campaign-facts">
        <div class="badge">
          <strong>属于工资</strong>
          <span>绩效奖金计入工资总额</span>
        </div>
        <div class="badge">
          <strong>不得克扣</strong>
          <span>代扣仅限法定四种情形</span>
        </div>
        <div class="badge">
          <strong>公司举证</strong>
          <span>考核材料由单位保管</span>
        </div>
        <div class="badge">
          <strong>可追溯</strong>
          <span>工资凭证须保存两年</span>
        </div>
      </div>
    </div>
  </section>

  <section id="voices-top" class="paper employee-voices">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">00</span>员工评论 · 置顶展示
      </div>
      <h2 class="h2">一个人的声音会被忽略，<br />一群人的声音就是答案。</h2>
      <p class="lede">
        每一个被悄悄改低的系数、每一句说不清的“综合评定”，都不该只留在自己的工资条里。
        说出来不是逞强，而是让同样经历的人知道：你不是一个人。我们需要每个人的力量，
        需要你的那一句话。
      </p>

      <div class="front-submit-guide">
        <div class="front-submit-title">
          <span>你的经历，就是别人的勇气</span>
          <h3>别让沉默替你接受那个数字。写下一句话，让更多人听见。</h3>
          <p>
            不需要先学 Git。填一个想用的昵称，写下亲历的经过、一个具体问题，或者一张已经脱敏的截图。
            一个人的经历也许会被当作个例，但每个人的声音放在一起，就无法再被假装没看见。
          </p>
        </div>

        <ol class="front-submit-steps">
          <li>
            <b>1</b>
            <span><strong>留下你的称呼</strong>可以匿名，也可以用一个代表自己的化名。</span>
          </li>
          <li>
            <b>2</b>
            <span><strong>说出你的经历</strong>写下一个数字、一段经过，或一句你一直想问的话。</span>
          </li>
          <li>
            <b>3</b>
            <span><strong>让证据被看见</strong>可以拖入已遮盖姓名、头像、工号和二维码的图片或 PDF。</span>
          </li>
        </ol>

        <div class="front-submit-actions">
          <a
            v-if="commentSubmissionUrl"
            class="btn btn-solid"
            :href="commentSubmissionUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            打开评论投稿表单 →
          </a>
          <span v-else class="front-submit-pending">
            部署到 GitHub 后启用“一键打开投稿表单”
          </span>
          <a class="front-submit-git-link" href="#contribute">
            熟悉 Git？查看仓库提交方式
          </a>
        </div>
      </div>

      <div
        v-if="employeeComments.length"
        class="employee-comment-grid"
        :class="{ single: employeeComments.length === 1 }"
      >
        <article
          v-for="(comment, index) in employeeComments"
          :key="comment.id"
          class="employee-comment-card"
          :class="{ featured: index === 0 }"
        >
          <span class="comment-quote-mark" aria-hidden="true">“</span>
          <header class="comment-meta">
            <span>{{ index === 0 ? '置顶员工评论' : '员工评论' }}</span>
            <time :datetime="comment.submittedAt">
              {{ formatSubmissionDate(comment.submittedAt) }}
            </time>
          </header>

          <blockquote>
            <p>{{ comment.body }}</p>
          </blockquote>

          <div v-if="comment.evidence.length" class="comment-evidence">
            <template v-for="asset in comment.evidence" :key="asset.url">
              <a
                v-if="asset.mediaType === 'image'"
                :href="publicAssetUrl(asset.url)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  :src="publicAssetUrl(asset.url)"
                  :alt="asset.label"
                  loading="lazy"
                />
                <span>{{ asset.label }}</span>
              </a>
              <a
                v-else
                class="comment-evidence-file"
                :href="publicAssetUrl(asset.url)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <b>PDF</b>
                <span>{{ asset.label }}</span>
              </a>
            </template>
          </div>

          <footer class="comment-footer">
            <strong>{{ comment.displayName }}</strong>
            <span v-if="comment.tags.length" class="comment-tags">
              <i v-for="tag in comment.tags" :key="tag">#{{ tag }}</i>
            </span>
            <span v-if="comment.evidence.length" class="comment-attachment-note">
              附 {{ comment.evidence.length }} 份公开材料
            </span>
          </footer>
        </article>
      </div>

      <div v-else class="employee-comment-empty">
        <span aria-hidden="true">“</span>
        <strong>这里还缺你的那一句话</strong>
        <p>
          沉默不会让不合理的扣款消失。把你亲历的经过写下来，哪怕只是一个数字、一个疑问，
          也可能让同样经历的人不再怀疑自己。我们需要每个人的声音，也需要你的声音。
        </p>
        <div>
          <a href="#contribute">查看怎样提交评论</a>
          <a href="#voices">查看完整公开记录</a>
        </div>
      </div>
    </div>
  </section>

  <section id="what" class="paper">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">01</span>先搞清楚一件事
      </div>
      <h2 class="h2">「绩效考核」不是扣钱的通行证</h2>
      <p class="lede">
        绩效工资、绩效奖金、季度奖、年终奖，只要它是你按劳动合同或公司制度应得的劳动报酬，
        它就<mark>是工资</mark>，不是公司可以随手收回的赏赐。
        公司要扣，必须同时满足三个条件——缺一个，就是克扣。
      </p>

      <div class="tri">
        <div v-for="item in conditions" :key="item.index" class="tri-card">
          <span class="tri-index">{{ item.index }}</span>
          <h3>{{ item.title }}</h3>
          <p v-html="item.body"></p>
        </div>
      </div>

      <div class="stamp">
        <span class="stamp-word">克扣</span>
        <p>
          三个条件缺任意一个，就不是“考核结果”，而是<strong>违法克扣工资</strong>。你可以要求补发。
        </p>
      </div>
    </div>
  </section>

  <section id="tricks" class="dark">
    <div class="wrap">
      <div class="kicker kicker-light">
        <span class="kicker-num">02</span>套路拆解
      </div>
      <h2 class="h2 h2-light">绩效是怎么被“扣”掉的</h2>
      <p class="lede lede-light">以下六种做法，只要发生过一种，就值得把它写进你的材料里。</p>

      <div class="tricks">
        <article v-for="item in tricks" :key="item.number" class="trick">
          <span class="trick-num">{{ item.number }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.body }}</p>
          <span class="trick-tag">{{ item.tag }}</span>
        </article>
      </div>
    </div>
  </section>

  <section id="ask" class="paper">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">03</span>公开三问
      </div>
      <h2 class="h2">请正面回答这三个问题</h2>

      <div class="asks">
        <div v-for="(item, index) in questions" :key="index" class="ask">
          <span class="ask-q">问</span>
          <p v-html="item"></p>
        </div>
      </div>

      <p class="ask-foot">
        这三个问题，任何一家按规矩办事的公司，都能在一天之内用文件回答。答不上来，就说明扣款缺少合法依据。
      </p>
    </div>
  </section>

  <section id="calc" class="dark">
    <div class="wrap">
      <div class="kicker kicker-light">
        <span class="kicker-num">04</span>算清账
      </div>
      <h2 class="h2 h2-light">被扣的从来不是“一点点”</h2>
      <p class="lede lede-light">
        填入你自己的数字，立刻看到单人差额与集体总额。这些数字就是你提交材料时最有力的第一页。
      </p>

      <div class="calc">
        <div class="calc-fields">
          <label class="field">
            <span>每月应发绩效（元）</span>
            <input
              id="should"
              v-model.number="calculator.should"
              type="number"
              min="0"
              step="100"
              inputmode="decimal"
            />
          </label>
          <label class="field">
            <span>每月实际到手绩效（元）</span>
            <input
              id="actual"
              v-model.number="calculator.actual"
              type="number"
              min="0"
              step="100"
              inputmode="decimal"
            />
          </label>
          <label class="field">
            <span>涉及月数</span>
            <input
              id="months"
              v-model.number="calculator.months"
              type="number"
              min="1"
              step="1"
            />
          </label>
          <label class="field">
            <span>同样遭遇的同事人数</span>
            <input
              id="people"
              v-model.number="calculator.people"
              type="number"
              min="1"
              step="1"
            />
          </label>
        </div>

        <div class="calc-out">
          <div class="out-main">
            <span class="out-label">个人累计被扣</span>
            <strong id="personal">{{ money(personalTotal) }}</strong>
          </div>
          <div class="out-grid">
            <div>
              <span>每月差额</span><b id="gap">{{ money(monthlyGap) }}</b>
            </div>
            <div>
              <span>集体累计</span><b id="team">{{ money(teamTotal) }}</b>
            </div>
            <div>
              <span>被扣比例</span><b id="ratio">{{ deductionRatio }}%</b>
            </div>
          </div>
          <p class="out-foot">
            按你填入的数字直接相乘估算，未含加班费、经济补偿与加付赔偿金，仅供提交材料时作为参考基数。
          </p>
        </div>
      </div>

      <div class="formula">
        <span class="formula-label">你还可以主张</span>
        <p>
          经劳动行政部门责令限期支付而逾期不支付的，可主张按应付金额
          <b>50%–100%</b> 加付赔偿金；若因克扣工资被迫解除劳动合同，可另行主张<b>经济补偿</b>（每满一年一个月工资）。
        </p>
      </div>
    </div>
  </section>

  <section id="laws" class="paper">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">05</span>法律依据
      </div>
      <h2 class="h2">把这几条抄进材料里</h2>
      <p class="lede">
        不需要背法条，把原文打印出来附在材料后面就行。<mark>“不得克扣”</mark>四个字，法律写得很清楚。
      </p>

      <div class="notes">
        <div v-for="item in laws" :key="item.tag" class="note">
          <span class="note-tag">{{ item.tag }}</span>
          <p v-html="item.body"></p>
        </div>
      </div>
    </div>
  </section>

  <section id="act" class="dark">
    <div class="wrap">
      <div class="kicker kicker-light">
        <span class="kicker-num">06</span>怎么行动
      </div>
      <h2 class="h2 h2-light">四步，把委屈变成材料</h2>

      <ol class="steps">
        <li>
          <span class="step-n">1</span>
          <div>
            <h3>要一份书面依据</h3>
            <p>
              向 HR 或直属上级书面（邮件 / 企业微信 / 书面申请）要求出具：本期绩效考核结果、评分明细、扣分项说明、所依据的考核制度文本。<strong>保留发送记录</strong>。
            </p>
          </div>
        </li>
        <li>
          <span class="step-n">2</span>
          <div>
            <h3>固定三类证据</h3>
            <p>
              ① 工资条与银行流水（证明“应发”和“实发”的差额）；② 考核结果页面与制度文件截图（带上时间与系统名）；③ 与上级、HR 的沟通记录。<strong>在职期间就要导，离职后系统权限会被收回</strong>。
            </p>
          </div>
        </li>
        <li>
          <span class="step-n">3</span>
          <div>
            <h3>书面异议 + 催告补发</h3>
            <p>
              写明月份、应发金额、实发金额、差额合计，要求限期补发。可用 EMS 邮寄并保留寄件单，或使用企业邮箱发送。<strong>这一步是证明“公司明知而不付”的关键</strong>。
            </p>
          </div>
        </li>
        <li>
          <span class="step-n">4</span>
          <div>
            <h3>投诉与仲裁</h3>
            <p>
              拨打 <b>12333</b> 或通过全国根治欠薪线索反映平台投诉，由劳动保障监察责令限期支付；仍不支付则申请劳动仲裁，请求补发被克扣的绩效工资。<strong>仲裁不收费</strong>，十人以上有共同请求的可推举代表集体申请。
            </p>
          </div>
        </li>
      </ol>

      <div class="warn">
        <strong>时效提醒：</strong>劳动关系存续期间因拖欠劳动报酬发生争议，申请仲裁不受一年时效限制；但<strong>劳动关系终止的，应当自终止之日起一年内提出</strong>。已经离职的同事请优先处理这一条。
      </div>
    </div>
  </section>

  <section id="proof" class="paper">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">07</span>证据清单
      </div>
      <h2 class="h2">这 12 项，勾完就能去主张</h2>
      <p class="lede">勾选状态只保存在你自己的浏览器里，不会上传到任何服务器。</p>

      <div class="proof-bar">
        <div class="bar-track">
          <span id="barFill" :style="{ width: `${proofProgress}%` }"></span>
        </div>
        <span
          id="barText"
          class="bar-text"
          :class="{ complete: proofComplete }"
        >
          {{ completedProofs }} / {{ proofs.length }}
        </span>
        <button id="reset" class="btn btn-mini" type="button" @click="resetProofs">
          重置
        </button>
      </div>

      <div id="proofGrid" class="proof-grid">
        <label v-for="item in proofs" :key="item.id" class="pf">
          <input
            v-model="proofState[item.id]"
            type="checkbox"
            :data-id="item.id"
            @change="saveProofs"
          />
          <span>{{ item.label }}</span>
        </label>
      </div>

      <div class="proof-tip">
        <b>关键一句：</b>考核制度的公示记录、评分明细、工资发放记录，都在公司手里。按《劳动争议调解仲裁法》第六条，这些材料应当由公司提供，<strong>不提供要承担不利后果</strong>。你要做的，是证明“这些东西存在，且公司不肯给”。
      </div>
    </div>
  </section>

  <section id="voices" class="paper submissions-section">
    <div class="wrap">
      <div class="kicker">
        <span class="kicker-num">08</span>公开材料与留言
      </div>
      <h2 class="h2">把遭遇写下来，别让它只留在工资条里</h2>
      <p class="lede">
        这里只展示经过人工审核并合并进主分支的留言与材料。文字按纯文本呈现；
        图片和 PDF 来自公开仓库，提交者应事先遮盖姓名、工号、账号、二维码等个人信息。
      </p>

      <div class="submission-toolbar">
        <div class="submission-filters" role="group" aria-label="筛选公开内容">
          <button
            v-for="option in submissionTypeOptions"
            :key="option.value"
            type="button"
            :class="{ active: selectedSubmissionType === option.value }"
            :aria-pressed="selectedSubmissionType === option.value"
            @click="selectedSubmissionType = option.value"
          >
            {{ option.label }}
            <span>{{ submissionTypeCounts[option.value] }}</span>
          </button>
        </div>
        <span class="submission-total">
          已审核公开 <strong>{{ approvedSubmissions.length }}</strong> 条
        </span>
      </div>

      <div v-if="filteredSubmissions.length" class="submission-grid">
        <article
          v-for="item in filteredSubmissions"
          :key="item.id"
          class="submission-card"
        >
          <header class="submission-card-head">
            <span class="submission-type">{{ submissionTypeLabels[item.type] }}</span>
            <time :datetime="item.submittedAt">
              {{ formatSubmissionDate(item.submittedAt) }}
            </time>
          </header>

          <h3>{{ item.title }}</h3>
          <p class="submission-byline">提交者：{{ item.displayName }}</p>
          <p class="submission-body">{{ item.body }}</p>

          <div v-if="item.tags.length" class="submission-tags">
            <span v-for="tag in item.tags" :key="tag">#{{ tag }}</span>
          </div>

          <div v-if="item.evidence.length" class="submission-evidence">
            <template v-for="asset in item.evidence" :key="asset.url">
              <a
                v-if="asset.mediaType === 'image'"
                class="submission-image"
                :href="publicAssetUrl(asset.url)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  :src="publicAssetUrl(asset.url)"
                  :alt="asset.label"
                  loading="lazy"
                />
                <span>{{ asset.label }}</span>
              </a>
              <a
                v-else
                class="submission-file"
                :href="publicAssetUrl(asset.url)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <b>PDF</b>
                <span>{{ asset.label }}</span>
              </a>
            </template>
          </div>
        </article>
      </div>

      <div v-else class="submission-empty">
        <strong>
          {{ approvedSubmissions.length ? '这个分类暂时没有公开内容' : '还没有审核通过的内容' }}
        </strong>
        <p>下一份出现在这里的材料，可能就来自正在经历同样遭遇的劳动者。</p>
        <a href="#contribute">查看怎样用 Git 提交</a>
      </div>

      <div id="contribute" class="contribute-panel">
        <div class="contribute-copy">
          <span class="contribute-label">GIT · PULL REQUEST · GITHUB PAGES</span>
          <h3>不用登录表单，不给服务器塞个人信息</h3>
          <p>
            网页只负责生成公开页面。提交者通过 Git 增加一个包含
            <code>submission.json</code> 和附件的文件夹，再发起 Pull Request；
            页面中不提供直接上传，避免把未经审核的内容直接发布出去。
          </p>
        </div>

        <ol class="contribute-steps">
          <li>
            <b>01</b>
            <span>Fork 仓库并新建分支：<code>submission/你的-id</code>。</span>
          </li>
          <li>
            <b>02</b>
            <span>
              复制模板到 <code>submissions/pending/你的-id/submission.json</code>，
              把遮盖后的材料放进同一文件夹。
            </span>
          </li>
          <li>
            <b>03</b>
            <span>
              运行 <code>npm ci</code>、<code>npm run validate:submissions</code>
              和 <code>npm run build</code>，确认没有校验错误。
            </span>
          </li>
          <li>
            <b>04</b>
            <span>
              提交 Pull Request。维护者审核后把整个文件夹移到
              <code>public/submissions/approved/</code>；合并到主分支后自动上线。
            </span>
          </li>
        </ol>

        <div class="contribute-actions">
          <a
            class="btn btn-solid"
            :href="submissionTemplateUrl"
            download="submission-template.json"
          >
            下载 JSON 模板
          </a>
          <a
            v-if="contributionGuideUrl"
            class="btn btn-line"
            :href="contributionGuideUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            阅读提交规范
          </a>
          <a
            v-if="contributeUrl"
            class="btn btn-line"
            :href="contributeUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            前往 GitHub 提交
          </a>
        </div>

        <p class="contribute-warning">
          <strong>公开仓库不等于匿名：</strong>
          提交前请删除或不可逆遮盖姓名、工号、手机号、邮箱、身份证号、银行卡号、聊天头像、
          二维码和可识别的客户信息。不要把未遮盖的原件留在 Git 历史中。
        </p>
      </div>
    </div>
  </section>

  <section id="call" class="dark">
    <div class="wrap">
      <div class="kicker kicker-light">
        <span class="kicker-num">09</span>打这几个电话
      </div>
      <h2 class="h2 h2-light">现在就能打的号码</h2>

      <div class="phones">
        <a
          v-for="phone in phones"
          :key="phone.number"
          class="phone"
          :href="`tel:${phone.number}`"
        >
          <strong>{{ phone.number }}</strong>
          <span>{{ phone.title }}<br />{{ phone.detail }}</span>
        </a>
      </div>

      <p class="phones-note">
        另外两条：<b>全国根治欠薪线索反映平台</b>（人社部官方渠道，可线上提交材料并查询处理进度）、
        <b>属地劳动人事争议仲裁委员会</b>（劳动合同履行地或用人单位所在地，仲裁不收费，受理后一般 45 日内审结）。
      </p>
    </div>
  </section>

  <section class="closing">
    <div class="wrap closing-inner">
      <h2>
        一个人去问，会被推回来。<br /><span>一群人一起问，就得给个说法。</span>
      </h2>
      <p>
        把这一页发给同样被扣绩效的同事。截图、存下来、打印出来带走——证据在你手里，才有谈判的资格。
      </p>
      <div class="closing-actions">
        <button class="btn btn-solid" type="button" @click="copyPageLink">
          复制本页链接
        </button>
        <button class="btn btn-line" type="button" @click="printPage">
          打印 / 存为 PDF
        </button>
      </div>
    </div>
  </section>

  <footer class="foot">
    <div class="wrap foot-inner">
      <p class="foot-main">绩效工资 · 克扣维权信息页</p>
      <p v-if="cloudflareMirrorUrl" class="access-mirror-note">
        如 GitHub Pages 无法访问，可切换至已配置的 Cloudflare Pages 镜像：
        <a
          :href="cloudflareMirrorUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ cloudflareMirrorUrl }}
        </a>
      </p>
      <p class="foot-note">
        本页由劳动者自发整理发布，用于普及劳动报酬相关法律规定与维权途径，不隶属于任何机构，不代表任何官方立场。
        页面所列法律条文为公开法律文本摘录，金额测算为估算，<strong>仅供维权参考，不构成法律意见</strong>；
        所涉具体事实、金额与责任认定，以当事人提供的证据及劳动保障监察、仲裁机构、人民法院的处理结果为准。
        本页不收集、不存储任何个人信息。如内容与事实不符或相关争议已依法解决，请告知，我们将及时核实更正或下架。
      </p>
    </div>
  </footer>
  </main>

  <div
    id="toast"
    class="toast"
    :class="{ show: toastVisible }"
    role="status"
    aria-live="polite"
  >
    {{ toastMessage }}
  </div>
</template>

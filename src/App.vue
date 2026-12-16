<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import CommentsPage from './components/CommentsPage.vue'
import ObjectionGuidePage from './components/ObjectionGuidePage.vue'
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
const commentSubmissionUrl = repositoryUrl
  ? `${repositoryUrl}/issues/new?template=employee-comment.yml&title=${encodeURIComponent('[员工评论] ')}`
  : ''

const employeeComments = computed(() =>
  approvedSubmissions.filter((item) => item.type === 'comment'),
)

function parseRoute(hash) {
  const raw = String(hash || '').replace(/^#\/?/, '')
  const [pagePart, sectionPart] = raw.split('/').filter(Boolean)
  const page = pagePart === 'rights'
    ? 'rights'
    : pagePart === 'objection'
      ? 'guide1'
      : 'comments'
  const section = page !== 'comments'
    ? (sectionPart || '')
    : (pagePart === 'comments' ? (sectionPart || '') : '')
  return { page, section }
}

const route = reactive(parseRoute(window.location.hash))
const isCommentsPage = computed(() => route.page === 'comments')
const isGuide1Page = computed(() => route.page === 'guide1')
const isRightsPage = computed(() => route.page === 'rights')

function syncRoute() {
  Object.assign(route, parseRoute(window.location.hash))
  nextTick(() => {
    const targetId = route.section === 'guide' ? 'comment-guide' : route.section
    const target = targetId ? document.getElementById(targetId) : null
    const root = document.documentElement
    root.style.scrollBehavior = 'auto'
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 20
      window.scrollTo(0, top)
    } else {
      window.scrollTo(0, 0)
    }
  })
}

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
  revealObserver?.disconnect()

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
  window.addEventListener('hashchange', syncRoute)
  syncRoute()
  if (isRightsPage.value) setupRevealAnimation()
})

watch(isRightsPage, async (active) => {
  if (!active) {
    revealObserver?.disconnect()
    return
  }
  await nextTick()
  setupRevealAnimation()
})

onBeforeUnmount(() => {
  revealObserver?.disconnect()
  window.removeEventListener('hashchange', syncRoute)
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
      <a class="campaign-brand" href="#/comments" aria-label="员工评论首页">
        <img src="./assets/ffcs-logo.png" alt="" />
        <span>FFCS / 绩效权益行动页</span>
      </a>
      <span class="campaign-stamp">公开信息参考</span>
      <nav class="campaign-nav" aria-label="页面导航">
        <a
          class="nav-page-link"
          href="#/comments"
          :class="{ active: isCommentsPage }"
        >
          员工评论
        </a>
        <a
          class="nav-page-link"
          href="#/objection"
          :class="{ active: isGuide1Page }"
        >
          维权指南 1
        </a>
        <a
          class="nav-page-link"
          href="#/rights"
          :class="{ active: isRightsPage }"
        >
          维权指南 2
        </a>
        <template v-if="isRightsPage">
          <span class="nav-divider" aria-hidden="true"></span>
          <a class="nav-section-link" href="#/rights/what">认定</a>
          <a class="nav-section-link" href="#/rights/calc">算账</a>
          <a class="nav-section-link" href="#/rights/laws">依据</a>
          <a class="nav-section-link" href="#/rights/act">行动</a>
          <a class="nav-section-link" href="#/rights/proof">证据</a>
          <a class="nav-section-link" href="#/rights/call">电话</a>
        </template>
      </nav>
    </div>
  </header>

  <CommentsPage
    v-if="isCommentsPage"
    :comments="employeeComments"
    :submission-url="commentSubmissionUrl"
    :format-date="formatSubmissionDate"
    :asset-url="publicAssetUrl"
  />

  <ObjectionGuidePage v-else-if="isGuide1Page" />

  <main v-else class="rights-page">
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
          <a class="btn btn-solid" href="#/rights/calc">先把账算清楚</a>
          <a class="btn btn-line" href="#/rights/ask">看他们该回答什么</a>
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
  </main>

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
        本页用于普及劳动报酬相关法律规定与维权途径，不隶属于任何机构，不代表任何官方立场。
        页面所列法律条文为公开法律文本摘录，金额测算为估算，<strong>仅供维权参考，不构成法律意见</strong>；
        所涉具体事实、金额与责任认定，以当事人提供的证据及劳动保障监察、仲裁机构、人民法院的处理结果为准。
        本页不收集、不存储任何个人信息。如内容与事实不符或相关争议已依法解决，请告知，我们将及时核实更正或下架。
      </p>
    </div>
  </footer>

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

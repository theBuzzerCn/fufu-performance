<script setup>
import { computed, reactive } from 'vue'

function localIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const objection = reactive({
  companyName: '',
  name: '',
  employeeId: '',
  entryYear: '',
  contractType: '无固定期限劳动合同',
  originalAmount: '',
  adjustedAmount: '0',
  startedMonth: '',
  adjustedMonth: '',
  hrRecipient: '公司人力资源部总经理',
  departmentRecipient: '',
  letterDate: localIsoDate(),
  responseWorkdays: 5,
})

const reminder = reactive({
  objectionSentDate: '',
  reminderDate: localIsoDate(),
  reminderWorkdays: 3,
})

const hasValue = (value) => String(value ?? '').trim().length > 0
const fallback = (value, label = '【待填写】') =>
  hasValue(value) ? String(value).trim() : label

function formatMonth(value) {
  if (!hasValue(value)) return '【年月待填写】'
  const [year, month] = String(value).split('-')
  return `${year}年${Number(month)}月`
}

function formatDate(value, fallbackText = '【日期待填写】') {
  if (!hasValue(value)) return fallbackText
  const [year, month, day] = String(value).split('-')
  return `${year}年${Number(month)}月${Number(day)}日`
}

function formatAmount(value, fallbackText = '【金额待填写】') {
  if (!hasValue(value) || !Number.isFinite(Number(value))) return fallbackText
  return Number(value).toLocaleString('zh-CN')
}

const monthlyDifference = computed(() => {
  const original = Number(objection.originalAmount)
  const adjusted = Number(objection.adjustedAmount || 0)
  if (!Number.isFinite(original)) return 0
  return Math.max(0, original - (Number.isFinite(adjusted) ? adjusted : 0))
})

const objectionReady = computed(() =>
  [
    'companyName',
    'name',
    'employeeId',
    'entryYear',
    'contractType',
    'originalAmount',
    'adjustedAmount',
    'startedMonth',
    'adjustedMonth',
    'hrRecipient',
    'departmentRecipient',
    'letterDate',
    'responseWorkdays',
  ].every((key) => hasValue(objection[key])),
)

const reminderReady = computed(() =>
  objectionReady.value
  && hasValue(reminder.objectionSentDate)
  && hasValue(reminder.reminderDate)
  && hasValue(reminder.reminderWorkdays),
)

const originalAmountText = computed(() =>
  formatAmount(objection.originalAmount),
)
const adjustedAmountText = computed(() =>
  formatAmount(objection.adjustedAmount, '0'),
)
const differenceAmountText = computed(() =>
  formatAmount(monthlyDifference.value, '【差额待计算】'),
)

const objectionTitle = computed(() =>
  `关于不同意公司单方将本人绩效工资从${originalAmountText.value}元调整为${adjustedAmountText.value}元的书面异议函`,
)

const objectionRecipients = computed(() => [
  `主送：${fallback(objection.hrRecipient, '【人力资源部收件人待填写】')}`,
  `抄送：${fallback(objection.departmentRecipient, '【抄送部门负责人待填写】')}`,
])

const objectionParagraphs = computed(() => [
  `本人${fallback(objection.name, '【姓名待填写】')}，工号${fallback(objection.employeeId, '【工号待填写】')}，于${fallback(objection.entryYear, '【年份待填写】')}年入职公司，签订${fallback(objection.contractType, '【合同类型待填写】')}。自${formatMonth(objection.startedMonth)}起，本人每月绩效工资固定为${originalAmountText.value}元，本人均正常出勤并提供劳动。本人于${formatMonth(objection.adjustedMonth)}发放工资时发现，该月绩效工资被调整为${adjustedAmountText.value}元。本人对此明确表示不同意，且从未以任何口头或书面方式同意此项调整。`,
  '理由如下：',
  `固定发放的绩效工资已构成实际履行的工资标准。自${formatMonth(objection.startedMonth)}起，${originalAmountText.value}元绩效按月规律、稳定发放，属于本人劳动报酬的组成部分。公司单方调整，实质是单方变更劳动合同核心条款。`,
  '公司未与本人协商一致，也未签订书面变更协议。根据《劳动合同法》第三十五条，变更劳动合同约定内容须协商一致并采用书面形式。',
  '本次减少劳动报酬的举证责任在公司。根据《最高人民法院关于审理劳动争议案件适用法律问题的解释（一）》第四十四条，因用人单位减少劳动报酬发生的争议，用人单位负举证责任。请公司准备并留存本次绩效调整所依据的具体制度条款、民主程序制定记录、向本人公示告知的证据，以及本人同意调整的书面材料。',
  '本人诉求：',
  `请公司在收到本函后${fallback(objection.responseWorkdays, '5')}个工作日内，以书面形式回复本人，逐项说明本次绩效调整的制度依据、计算方式及法律依据。`,
  `请公司按每月${differenceAmountText.value}元补发被扣发的绩效工资差额。`,
  '本人声明：本人将继续正常出勤、履行岗位职责。本人不接受任何口头沟通替代书面答复，亦不接受以公司业绩、多年老员工等理由劝说本人放弃异议。',
])

const reminderParagraphs = computed(() => [
  `本人于${formatDate(reminder.objectionSentDate, '【异议函发送日期待填写】')}发送的《${objectionTitle.value}》，至今未收到公司任何书面答复。`,
  `现再次催告：请公司于收到本催告后${fallback(reminder.reminderWorkdays, '3')}个工作日内，就本人异议函中的诉求给予书面回复。逾期仍未回复的，本人将视为公司拒绝沟通，并保留依法向劳动监察部门投诉或申请劳动仲裁的权利。`,
])

const stepThreeItems = [
  {
    title: '优势与时机',
    body: '劳动监察由行政部门介入，可以责令公司限期支付；逾期仍不支付的，还可能涉及加付赔偿金。催告期限届满、公司仍未回复时，就可以启动，不必继续等待。',
  },
  {
    title: '可以去的渠道',
    body: '拨打 12333 人社热线；到公司注册地或实际经营地的区、县劳动保障监察大队现场提交；也可以通过“国务院客户端”小程序中的欠薪线索反映平台线上提交。',
  },
  {
    title: '需要带的材料',
    body: '身份证、劳动合同、异议函和发送记录、催告函和发送记录，以及降薪前后的工资条或银行流水，用来说明原绩效金额和被调整的事实。',
  },
]

const stepFourEvidence = [
  '劳动关系证明：劳动合同等能够证明劳动关系的材料。',
  '工资标准证明：调整前连续数月的工资条或银行流水，用来证明绩效曾经按月稳定发放。',
  '调整事实证明：绩效被调整当月的工资条或银行流水。',
  '异议与催告记录：两份函件的全文、发送时间和送达凭证。',
  '公司提供的制度依据：如公司之后提到某项制度，应一并留存。',
]

const stepFourChannels = [
  '“闽政通”APP：“办事”中的劳动人事争议仲裁申请。',
  '“福建人社”微信公众号：服务大厅中的劳动人事争议调解仲裁服务。',
  '福建省智慧调解仲裁平台：fjzc.fjzhkj.cn。',
]

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function buildPrintDocument(kind) {
  const isObjection = kind === 'objection'
  const title = isObjection
    ? objectionTitle.value
    : `关于${fallback(objection.name, '【姓名待填写】')}绩效工资异议函的催告函`
  const recipients = isObjection
    ? `<div class="recipients">${objectionRecipients.value.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</div>`
    : ''
  const paragraphs = (isObjection ? objectionParagraphs.value : reminderParagraphs.value)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join('')
  const signature = isObjection
    ? `<div class="signature"><p>异议人：${escapeHtml(fallback(objection.name))}</p><p>日期：${escapeHtml(formatDate(objection.letterDate))}</p></div>`
    : `<div class="signature"><p>催告人：${escapeHtml(fallback(objection.name))}</p><p>日期：${escapeHtml(formatDate(reminder.reminderDate))}</p></div>`
  const company = isObjection && hasValue(objection.companyName)
    ? `<p class="company">${escapeHtml(objection.companyName)}</p>`
    : ''

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 22mm 20mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #111; font-family: "Songti SC", "SimSun", "Noto Serif CJK SC", serif; font-size: 14px; line-height: 1.85; }
    .company { margin: 0 0 22px; font-weight: 700; text-align: center; }
    h1 { margin: 0 0 26px; font-size: 20px; line-height: 1.55; text-align: center; letter-spacing: 0.02em; }
    .recipients { margin-bottom: 18px; }
    .recipients p { text-indent: 0; margin: 0; }
    p { margin: 0 0 10px; text-indent: 2em; text-align: justify; }
    .signature { margin-top: 34px; text-align: right; }
    .signature p { text-indent: 0; margin: 0; }
    @media print { body { print-color-adjust: exact; } }
  </style>
</head>
<body>
  ${company}
  <h1>${escapeHtml(title)}</h1>
  ${recipients}
  ${paragraphs}
  ${signature}
</body>
</html>`
}

function printLetter(kind) {
  if ((kind === 'objection' && !objectionReady.value) || (kind === 'reminder' && !reminderReady.value)) {
    return
  }
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    window.alert('浏览器阻止了函件打印窗口，请允许此页面打开弹出窗口后重试。')
    return
  }
  printWindow.document.open()
  printWindow.document.write(buildPrintDocument(kind))
  printWindow.document.close()
  window.setTimeout(() => {
    printWindow.focus()
    printWindow.print()
  }, 350)
}
</script>

<template>
  <main class="written-guide-page">
    <section class="objection-guide-hero">
      <div class="wrap">
        <div class="kicker"><span class="kicker-num">指南 1</span>工资书面异议操作</div>
        <h1>先发函，把不同意写进记录里。</h1>
        <p>
          按“异议函 → 催告函 → 劳动监察 → 劳动仲裁”的顺序保留书面记录。
          前两步可以在此填写关键信息并生成函件；第三、四步用于了解后续操作。
        </p>
        <div class="guide-flow" aria-label="四个操作步骤">
          <a href="#/objection/step1"><b>01</b>发异议函</a>
          <a href="#/objection/step2"><b>02</b>发送催告</a>
          <a href="#/objection/step3"><b>03</b>劳动监察</a>
          <a href="#/objection/step4"><b>04</b>申请仲裁</a>
        </div>
      </div>
    </section>

    <section class="guide-content">
      <div class="wrap guide-layout">
        <aside class="guide-rail">
          <span>操作顺序</span>
          <a href="#/objection/step1"><b>1</b>发异议函</a>
          <a href="#/objection/step2"><b>2</b>催告公司</a>
          <a href="#/objection/step3"><b>3</b>劳动监察</a>
          <a href="#/objection/step4"><b>4</b>申请仲裁</a>
          <a href="#/objection/attention"><b>!</b>留意事项</a>
        </aside>

        <div class="guide-steps">
          <article id="step1" class="guide-step">
            <header class="guide-step-head">
              <span>01</span>
              <div>
                <p>第一步</p>
                <h2>发异议函</h2>
              </div>
              <strong>重点：明确拒绝单方调整，并要求公司书面说明依据。</strong>
            </header>

            <div class="letter-workspace">
              <div class="letter-form-panel">
                <h3>填写关键信息</h3>
                <p class="form-intro">信息只保存在当前浏览器中，不会上传。</p>

                <fieldset>
                  <legend>身份与收件人</legend>
                  <div class="letter-fields">
                    <label><span>公司名称</span><input v-model.trim="objection.companyName" placeholder="例如：某某科技有限公司"></label>
                    <label><span>姓名</span><input v-model.trim="objection.name" placeholder="你的姓名"></label>
                    <label><span>工号</span><input v-model.trim="objection.employeeId" placeholder="工号"></label>
                    <label><span>入职年份</span><input v-model.trim="objection.entryYear" inputmode="numeric" placeholder="例如：2020"></label>
                    <label class="wide"><span>劳动合同类型</span><input v-model.trim="objection.contractType"></label>
                    <label><span>主送</span><input v-model.trim="objection.hrRecipient"></label>
                    <label><span>抄送</span><input v-model.trim="objection.departmentRecipient" placeholder="例如：研发部总经理 张某某"></label>
                  </div>
                </fieldset>

                <fieldset>
                  <legend>绩效金额与月份</legend>
                  <div class="letter-fields">
                    <label><span>调整前每月绩效（元）</span><input v-model.trim="objection.originalAmount" inputmode="decimal" placeholder="例如：4000"></label>
                    <label><span>调整后每月绩效（元）</span><input v-model.trim="objection.adjustedAmount" inputmode="decimal"></label>
                    <label><span>原绩效稳定发放起始年月</span><input v-model="objection.startedMonth" type="month"></label>
                    <label><span>绩效被调整的工资月份</span><input v-model="objection.adjustedMonth" type="month"></label>
                    <div class="calculated-field wide">
                      <span>每月差额</span>
                      <strong>{{ differenceAmountText }} 元</strong>
                    </div>
                  </div>
                </fieldset>

                <fieldset>
                  <legend>发函期限</legend>
                  <div class="letter-fields">
                    <label><span>异议函日期</span><input v-model="objection.letterDate" type="date"></label>
                    <label><span>要求书面回复期限（工作日）</span><input v-model.number="objection.responseWorkdays" type="number" min="1" max="30"></label>
                  </div>
                </fieldset>
              </div>

              <div class="letter-preview-panel">
                <div class="letter-actions">
                  <div>
                    <strong>{{ objectionReady ? '函件已生成' : '请补全标红的必填信息' }}</strong>
                    <span>导出 PDF 时，在打印窗口选择“另存为 PDF”。</span>
                  </div>
                  <button type="button" :disabled="!objectionReady" @click="printLetter('objection')">导出 PDF</button>
                  <button type="button" :disabled="!objectionReady" @click="printLetter('objection')">打印函件</button>
                </div>

                <div class="letter-paper">
                  <p v-if="objection.companyName" class="letter-company">{{ objection.companyName }}</p>
                  <h3>{{ objectionTitle }}</h3>
                  <p v-for="line in objectionRecipients" :key="line" class="letter-recipient">{{ line }}</p>
                  <p v-for="(paragraph, index) in objectionParagraphs" :key="index">{{ paragraph }}</p>
                  <div class="letter-signature">
                    <p>异议人：{{ fallback(objection.name) }}</p>
                    <p>日期：{{ formatDate(objection.letterDate) }}</p>
                  </div>
                </div>

                <p class="send-method">
                  <b>发送方式：</b>用公司邮箱发送给主送和抄送对象，同时抄送自己的私人邮箱，保留发送时间、正文与附件。
                </p>
              </div>
            </div>
          </article>

          <article id="step2" class="guide-step">
            <header class="guide-step-head">
              <span>02</span>
              <div>
                <p>第二步</p>
                <h2>发送催告函</h2>
              </div>
              <strong>重点：催告期限届满仍不回复，就可以进入投诉或仲裁。</strong>
            </header>

            <div class="reminder-form">
              <label><span>异议函实际发送日期</span><input v-model="reminder.objectionSentDate" type="date"></label>
              <label><span>催告函日期</span><input v-model="reminder.reminderDate" type="date"></label>
              <label><span>催告回复期限（工作日）</span><input v-model.number="reminder.reminderWorkdays" type="number" min="1" max="30"></label>
            </div>

            <div v-if="!objectionReady" class="step-dependency">
              请先完成第一步的身份与绩效金额填写，第二步会自动沿用这些信息。
            </div>

            <div class="letter-actions reminder-actions">
              <div>
                <strong>{{ reminderReady ? '催告函已生成' : '填写异议函发送日期后即可生成' }}</strong>
                <span>发送方式与异议函相同，并保留公司仍未书面回复的事实。</span>
              </div>
              <button type="button" :disabled="!reminderReady" @click="printLetter('reminder')">导出 PDF</button>
              <button type="button" :disabled="!reminderReady" @click="printLetter('reminder')">打印函件</button>
            </div>

            <div class="letter-paper reminder-letter">
              <h3>关于{{ fallback(objection.name) }}绩效工资异议函的催告函</h3>
              <p v-for="(paragraph, index) in reminderParagraphs" :key="index">{{ paragraph }}</p>
              <div class="letter-signature">
                <p>催告人：{{ fallback(objection.name) }}</p>
                <p>日期：{{ formatDate(reminder.reminderDate) }}</p>
              </div>
            </div>
          </article>

          <article id="step3" class="guide-step">
            <header class="guide-step-head">
              <span>03</span>
              <div>
                <p>第三步</p>
                <h2>向劳动监察投诉</h2>
              </div>
              <strong>重点：催告期限一过即可启动，不需要等公司答复。</strong>
            </header>

            <div class="guide-info-grid">
              <section v-for="item in stepThreeItems" :key="item.title">
                <h3>{{ item.title }}</h3>
                <p>{{ item.body }}</p>
              </section>
            </div>
            <p class="step-script">
              投诉时可明确说明：公司单方将固定发放的绩效工资调整，经书面异议和催告后仍未纠正。
            </p>
          </article>

          <article id="step4" class="guide-step">
            <header class="guide-step-head">
              <span>04</span>
              <div>
                <p>第四步</p>
                <h2>申请劳动仲裁</h2>
              </div>
              <strong>重点：核心请求是补发被扣发的绩效工资差额，仲裁不收费。</strong>
            </header>

            <div class="guide-info-grid two-columns">
              <section>
                <h3>先准备证据</h3>
                <ol class="clean-list">
                  <li v-for="item in stepFourEvidence" :key="item">{{ item }}</li>
                </ol>
              </section>
              <section>
                <h3>线上预申请</h3>
                <ol class="clean-list">
                  <li v-for="item in stepFourChannels" :key="item">{{ item }}</li>
                </ol>
                <p>提交后通常会在 3 个工作日内完成审核；收到短信后，按通知时间携带材料到指定地点确认。</p>
              </section>
            </div>

            <div class="arbitration-flow">
              <div><b>1</b><span>线上预申请</span></div>
              <i aria-hidden="true">→</i>
              <div><b>2</b><span>准备申请书、证据清单与主体材料</span></div>
              <i aria-hidden="true">→</i>
              <div><b>3</b><span>现场确认</span></div>
              <i aria-hidden="true">→</i>
              <div><b>4</b><span>5 日内决定是否受理</span></div>
            </div>

            <p class="burden-note">
              公司需要证明调整绩效经过协商一致或有合法合理的制度依据。无法提供本人签字的书面同意，也无法提供经过民主程序制定并公示的制度时，可能承担举证不能的后果。
            </p>
          </article>

          <article id="attention" class="guide-attention">
            <div class="kicker"><span class="kicker-num">!</span>最后需要留意</div>
            <h2>不要因为公司沉默，就先停下自己的工作。</h2>
            <div class="attention-grid">
              <section>
                <span>01</span>
                <h3>继续正常出勤</h3>
                <p>维权期间不要缺勤，也不要拒绝合理工作安排。公司不回复，并不意味着可以停止提供劳动。</p>
              </section>
              <section>
                <span>02</span>
                <h3>“被迫解除”是最后选项</h3>
                <p>首要目标仍是继续工作并争取补发。如果公司持续不纠正、后续确实准备离职，再核对《劳动合同法》第三十八条及经济补偿规定。</p>
              </section>
              <section>
                <span>03</span>
                <h3>每一步都留下书面记录</h3>
                <p>催告、劳动监察投诉、劳动仲裁按顺序推进。发送记录、回复期限和公司是否答复，都要完整保存。</p>
              </section>
            </div>
            <p class="guide-disclaimer">
              本页根据提供的操作步骤整理，函件由浏览器根据输入信息自动排版，仅供操作参考，不构成个案法律意见。
              涉及具体事实、时效、金额和责任认定时，请核对最新法律条文、当地办事要求或咨询专业机构。
            </p>
          </article>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.written-guide-page {
  color: #18364f;
  background: #edf6fc;
}

.objection-guide-hero {
  padding: 72px 0 58px;
  color: #fff;
  background:
    linear-gradient(135deg, rgba(0, 40, 77, 0.38), transparent 62%),
    var(--brand-strong);
  border-bottom: 5px solid #9ddcff;
}

.objection-guide-hero .kicker {
  color: #e6f5ff;
  background: rgba(0, 40, 77, 0.28);
  border-color: rgba(255, 255, 255, 0.34);
}

.objection-guide-hero .kicker-num {
  color: var(--brand-deep);
  background: #bfe6ff;
}

.objection-guide-hero h1 {
  max-width: 920px;
  margin: 18px 0 0;
  font-size: clamp(38px, 6vw, 68px);
  font-weight: 950;
  line-height: 1.18;
  letter-spacing: -0.055em;
}

.objection-guide-hero > .wrap > p {
  max-width: 820px;
  margin-top: 20px;
  color: #d7ebf9;
  font-size: 17px;
  line-height: 1.9;
}

.guide-flow {
  margin-top: 34px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: rgba(0, 39, 75, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.guide-flow a {
  min-height: 74px;
  padding: 15px 17px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  border-right: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 14px;
  font-weight: 850;
}

.guide-flow a:last-child {
  border-right: none;
}

.guide-flow a:hover {
  background: rgba(255, 255, 255, 0.11);
}

.guide-flow b {
  color: #9ddcff;
  font-family: var(--mono);
  font-size: 12px;
}

.guide-content {
  padding: 54px 0 84px;
}

.guide-layout {
  max-width: 1320px;
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

.guide-rail {
  position: sticky;
  top: 22px;
  padding: 18px;
  display: grid;
  gap: 4px;
  background: #fff;
  border: 1px solid #b8d5e7;
}

.guide-rail > span {
  margin-bottom: 7px;
  color: #658198;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.guide-rail a {
  padding: 9px 8px;
  display: flex;
  align-items: center;
  gap: 9px;
  color: #456780;
  font-size: 13px;
  font-weight: 750;
}

.guide-rail a:hover {
  color: var(--brand-strong);
  background: #eaf5fd;
}

.guide-rail b {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  color: #fff;
  background: var(--brand);
  font-family: var(--mono);
  font-size: 11px;
}

.guide-steps {
  display: grid;
  gap: 24px;
  min-width: 0;
}

.guide-step,
.guide-attention {
  scroll-margin-top: 20px;
  padding: 32px;
  background: #fff;
  border: 1px solid #b7d3e6;
}

.guide-step-head {
  padding-bottom: 22px;
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) minmax(220px, 0.85fr);
  gap: 18px;
  align-items: center;
  border-bottom: 1px solid #c8dceb;
}

.guide-step-head > span {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  color: #fff;
  background: var(--brand);
  font-family: var(--mono);
  font-size: 18px;
  font-weight: 800;
}

.guide-step-head p {
  color: var(--brand);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.guide-step-head h2 {
  margin: 3px 0 0;
  color: #153b5a;
  font-size: clamp(27px, 3.2vw, 38px);
  font-weight: 930;
  letter-spacing: -0.035em;
}

.guide-step-head strong {
  padding: 12px 15px;
  color: var(--brand-deep);
  background: #e8f5fd;
  border-left: 4px solid var(--brand);
  font-size: 13px;
  line-height: 1.75;
}

.letter-workspace {
  margin-top: 26px;
  display: grid;
  grid-template-columns: minmax(310px, 0.92fr) minmax(0, 1.15fr);
  gap: 22px;
  align-items: start;
}

.letter-form-panel {
  min-width: 0;
}

.letter-form-panel > h3,
.letter-preview-panel h3 {
  color: #1c4767;
  font-size: 19px;
  font-weight: 900;
}

.form-intro {
  margin-top: 4px;
  color: #688297;
  font-size: 12.5px;
}

.letter-form-panel fieldset {
  margin: 20px 0 0;
  padding: 17px;
  border: 1px solid #c2daeb;
}

.letter-form-panel legend {
  padding: 0 8px;
  color: var(--brand-strong);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
}

.letter-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px 12px;
}

.letter-fields label,
.reminder-form label {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.letter-fields label > span,
.reminder-form label > span,
.calculated-field > span {
  color: #4f6e87;
  font-size: 12px;
  font-weight: 800;
}

.letter-fields input,
.reminder-form input {
  width: 100%;
  min-width: 0;
  padding: 10px 11px;
  color: #173a58;
  background: #f9fcfe;
  border: 1px solid #9fc5dc;
  border-radius: 0;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.letter-fields input:focus,
.reminder-form input:focus {
  border-color: var(--brand);
  box-shadow: 0 0 0 2px rgba(0, 109, 184, 0.12);
}

.letter-fields .wide,
.calculated-field.wide {
  grid-column: 1 / -1;
}

.calculated-field {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #eaf5fd;
  border: 1px solid #b8d7ea;
}

.calculated-field strong {
  color: var(--brand-strong);
  font-family: var(--mono);
  font-size: 15px;
}

.letter-preview-panel {
  min-width: 0;
}

.letter-actions {
  margin-bottom: 14px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  background: #004980;
  color: #fff;
}

.letter-actions > div {
  flex: 1;
  min-width: 210px;
}

.letter-actions strong,
.letter-actions span {
  display: block;
}

.letter-actions strong {
  font-size: 13px;
}

.letter-actions span {
  color: #c9e4f5;
  font-size: 11.5px;
}

.letter-actions button {
  padding: 9px 12px;
  color: var(--brand-strong);
  background: #fff;
  border: 1px solid #fff;
  border-radius: 0;
  font: inherit;
  font-size: 12px;
  font-weight: 850;
  cursor: pointer;
}

.letter-actions button:last-child {
  color: #fff;
  background: transparent;
  border-color: rgba(255, 255, 255, 0.65);
}

.letter-actions button:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.letter-paper {
  padding: 34px 36px;
  color: #202b33;
  background: #fff;
  border: 1px solid #b7c9d6;
  box-shadow: 0 5px 18px rgba(0, 62, 110, 0.08);
  font-family: "Songti SC", "SimSun", "Noto Serif CJK SC", serif;
}

.letter-paper .letter-company {
  margin-bottom: 18px;
  font-weight: 800;
  text-align: center;
}

.letter-paper h3 {
  color: #17252f;
  font-family: "Songti SC", "SimSun", "Noto Serif CJK SC", serif;
  font-size: 19px;
  font-weight: 800;
  line-height: 1.55;
  text-align: center;
}

.letter-paper > p {
  margin-top: 10px;
  font-size: 13.5px;
  line-height: 1.9;
  text-indent: 2em;
  text-align: justify;
  overflow-wrap: anywhere;
}

.letter-paper .letter-recipient,
.letter-paper .letter-signature p {
  text-indent: 0;
}

.letter-recipient:first-of-type {
  margin-top: 22px;
}

.letter-signature {
  margin-top: 28px;
  text-align: right;
}

.letter-signature p {
  font-size: 13.5px;
  line-height: 1.85;
}

.send-method {
  margin-top: 14px;
  padding: 13px 15px;
  color: #476982;
  background: #e8f4fc;
  border-left: 4px solid var(--brand);
  font-size: 12.5px;
  line-height: 1.8;
}

.send-method b {
  color: #1e4868;
}

.reminder-form {
  margin-top: 24px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 13px;
}

.step-dependency {
  margin-top: 18px;
  padding: 13px 15px;
  color: #6b4b00;
  background: #fff5d9;
  border-left: 4px solid #e0a800;
  font-size: 13px;
}

.reminder-actions {
  margin-top: 20px;
}

.reminder-letter {
  max-width: 820px;
}

.guide-info-grid {
  margin-top: 25px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.guide-info-grid.two-columns {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.guide-info-grid > section {
  padding: 20px;
  background: #f6fbfe;
  border: 1px solid #bfd9ea;
}

.guide-info-grid h3 {
  color: #184566;
  font-size: 17px;
  font-weight: 900;
}

.guide-info-grid p,
.clean-list {
  margin-top: 10px;
  color: #4f6d84;
  font-size: 13.5px;
  line-height: 1.85;
}

.clean-list {
  padding-left: 20px;
  list-style: decimal;
}

.clean-list li + li {
  margin-top: 7px;
}

.step-script,
.burden-note {
  margin-top: 18px;
  padding: 15px 18px;
  color: #315a77;
  background: #e8f5fd;
  border-left: 4px solid var(--brand);
  font-size: 13.5px;
  line-height: 1.85;
}

.arbitration-flow {
  margin-top: 20px;
  display: flex;
  align-items: stretch;
  gap: 7px;
}

.arbitration-flow div {
  flex: 1;
  padding: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f1f8fd;
  border: 1px solid #bfd8e9;
  font-size: 12.5px;
  font-weight: 750;
}

.arbitration-flow b {
  color: var(--brand);
  font-family: var(--mono);
}

.arbitration-flow i {
  align-self: center;
  color: #7797af;
  font-style: normal;
}

.guide-attention {
  scroll-margin-top: 20px;
  background: #003f78;
  border-color: #00315d;
}

.guide-attention .kicker {
  color: #e5f4ff;
  background: rgba(0, 20, 42, 0.3);
  border-color: rgba(255, 255, 255, 0.3);
}

.guide-attention .kicker-num {
  color: #003f78;
  background: #9ddcff;
}

.guide-attention h2 {
  color: #fff;
  font-size: clamp(31px, 4.4vw, 49px);
  font-weight: 930;
  line-height: 1.25;
  letter-spacing: -0.045em;
}

.attention-grid {
  margin-top: 27px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  background: rgba(255, 255, 255, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.attention-grid section {
  padding: 22px;
  color: #e1f1fc;
  background: #004b88;
}

.attention-grid span {
  color: #9adcfc;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 800;
}

.attention-grid h3 {
  margin-top: 10px;
  color: #fff;
  font-size: 20px;
  font-weight: 900;
}

.attention-grid p {
  margin-top: 9px;
  font-size: 13.5px;
  line-height: 1.85;
}

.guide-disclaimer {
  margin-top: 22px;
  color: #bcd9ed;
  font-size: 12px;
  line-height: 1.8;
}

@media (max-width: 1050px) {
  .guide-layout {
    grid-template-columns: 1fr;
  }

  .guide-rail {
    position: static;
    display: flex;
    overflow-x: auto;
  }

  .guide-rail > span {
    display: none;
  }

  .guide-rail a {
    flex-shrink: 0;
  }

  .letter-workspace {
    grid-template-columns: 1fr;
  }

  .guide-info-grid,
  .attention-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .objection-guide-hero {
    padding: 48px 0 38px;
  }

  .objection-guide-hero h1 {
    font-size: clamp(35px, 10.5vw, 48px);
  }

  .objection-guide-hero > .wrap > p {
    font-size: 15.5px;
  }

  .guide-flow {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .guide-flow a:nth-child(2) {
    border-right: none;
  }

  .guide-flow a:nth-child(-n + 2) {
    border-bottom: 1px solid rgba(255, 255, 255, 0.24);
  }

  .guide-content {
    padding: 28px 0 60px;
  }

  .guide-step,
  .guide-attention {
    padding: 24px 20px;
  }

  .guide-step-head {
    grid-template-columns: 46px 1fr;
    gap: 12px;
  }

  .guide-step-head > span {
    width: 42px;
    height: 42px;
    font-size: 14px;
  }

  .guide-step-head strong {
    grid-column: 1 / -1;
  }

  .letter-fields,
  .reminder-form,
  .guide-info-grid.two-columns {
    grid-template-columns: 1fr;
  }

  .letter-paper {
    padding: 25px 20px;
  }

  .letter-paper h3 {
    font-size: 17px;
  }

  .letter-paper > p {
    font-size: 13px;
  }

  .arbitration-flow {
    display: grid;
    grid-template-columns: 1fr;
  }

  .arbitration-flow i {
    display: none;
  }
}
</style>

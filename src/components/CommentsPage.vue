<script setup>
defineProps({
  comments: {
    type: Array,
    required: true,
  },
  submissionUrl: {
    type: String,
    default: '',
  },
  formatDate: {
    type: Function,
    required: true,
  },
  assetUrl: {
    type: Function,
    required: true,
  },
})
</script>

<template>
  <main class="comments-page">
    <section id="voices-top" class="paper employee-voices comments-home-page">
      <div class="wrap comments-wrap">
        <div class="comments-page-heading">
          <div class="kicker">
            <span class="kicker-num">00</span>员工评论 · 首页
          </div>
          <h1 class="h2">一个人的声音会被忽略，<br />一群人的声音就是答案。</h1>
          <p class="lede">
            每一个被悄悄改低的系数、每一句说不清的“综合评定”，都不该只留在自己的工资条里。
            说出来不是逞强，而是让同样经历的人知道：你不是一个人。我们需要每个人的力量，
            需要你的那一句话。
          </p>
        </div>

        <div
          v-if="comments.length"
          class="employee-comment-grid comments-home-grid"
        >
          <article
            v-for="(comment, index) in comments"
            :key="comment.id"
            class="employee-comment-card"
            :class="{ featured: index === 0 }"
          >
            <span class="comment-quote-mark" aria-hidden="true">“</span>
            <header class="comment-meta">
              <span>{{ index === 0 ? '置顶员工评论' : '员工评论' }}</span>
              <time :datetime="comment.submittedAt">
                {{ formatDate(comment.submittedAt) }}
              </time>
            </header>

            <blockquote>
              <p>{{ comment.body }}</p>
            </blockquote>

            <div v-if="comment.evidence.length" class="comment-evidence">
              <template v-for="asset in comment.evidence" :key="asset.url">
                <a
                  v-if="asset.mediaType === 'image'"
                  :href="assetUrl(asset.url)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img
                    :src="assetUrl(asset.url)"
                    :alt="asset.label"
                    loading="lazy"
                  />
                  <span>{{ asset.label }}</span>
                </a>
                <a
                  v-else
                  class="comment-evidence-file"
                  :href="assetUrl(asset.url)"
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
            <a href="#/comments/guide">查看怎样提交评论</a>
          </div>
        </div>

        <div class="front-submit-guide comment-submit-guide" id="comment-guide">
          <div class="front-submit-title">
            <span>只需要填写 GitHub 投稿表单</span>
            <h3>你的经历，就是别人的勇气。写下一句话，让更多人听见。</h3>
            <p>
              不需要学习 Git，不需要修改代码，也不需要自己创建 JSON 文件。
              点击下面的按钮打开 GitHub 表单，填写想显示的昵称、评论正文，并直接上传图片或 PDF。
            </p>
          </div>

          <ol class="front-submit-steps">
            <li>
              <b>1</b>
              <span><strong>填写自定义昵称</strong>可以匿名，也可以使用代表自己的化名。</span>
            </li>
            <li>
              <b>2</b>
              <span><strong>写下评论正文</strong>写下一个数字、一段亲历经过，或者一句一直想问的话。</span>
            </li>
            <li>
              <b>3</b>
              <span><strong>直接上传脱敏图片</strong>在同一个表单中拖入图片或 PDF，不需要另行提交代码。</span>
            </li>
          </ol>

          <div class="front-submit-actions">
            <a
              v-if="submissionUrl"
              class="btn btn-solid"
              :href="submissionUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              打开评论投稿表单 →
            </a>
            <span v-else class="front-submit-pending">
              部署到 GitHub 后启用评论投稿表单
            </span>
          </div>

          <p class="issue-submit-note">
            <strong>提交后不会立即公开：</strong>
            仓库管理员需要先检查文字和图片，确认没有姓名、头像、工号、二维码、账号等隐私信息，
            审核通过后才会显示在本页。GitHub 投稿表单本身是公开的，上传前请务必自行遮盖。
          </p>
        </div>
      </div>
    </section>
  </main>
</template>

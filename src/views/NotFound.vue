<template>
  <div class="not-found">
    <div class="nf-card">
      <div class="nf-books" aria-hidden="true">
        <BookCover title="迷路的书" author="BookNest" color="#4f6ef7" size="md" />
        <BookCover title="404" author="Page Not Found" color="#e07a5f" size="md" />
      </div>
      <div class="nf-code">404</div>
      <h1>这一页好像被借走了</h1>
      <p>您访问的页面不存在或已被移除，不妨回到首页继续浏览馆藏。</p>
      <div class="nf-actions">
        <el-button type="primary" size="large" :icon="HomeFilled" @click="goHome">返回首页</el-button>
        <el-button size="large" @click="goBack">返回上一页</el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { HomeFilled } from '@element-plus/icons-vue'
import BookCover from '@/components/BookCover.vue'

const router = useRouter()
const goHome = () => router.replace('/dashboard')
const goBack = () => (window.history.length > 1 ? router.back() : router.replace('/dashboard'))
</script>

<style scoped>
.not-found {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px 20px;
  background:
    radial-gradient(50% 45% at 50% 0%, rgba(79, 110, 247, 0.12), transparent 70%),
    var(--bg);
}

.nf-card {
  width: 100%;
  max-width: 520px;
  padding: 44px 36px 38px;
  text-align: center;
  border-radius: 24px;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: 0 30px 60px -34px rgba(15, 23, 42, 0.35);
}

.nf-books {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin-bottom: 18px;
}

.nf-books :deep(.book-cover:first-child) {
  transform: rotate(-8deg) translateY(4px);
}

.nf-books :deep(.book-cover:last-child) {
  transform: rotate(7deg) translateY(4px);
}

.nf-code {
  font-size: 56px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -2px;
  background: linear-gradient(120deg, #4f6ef7, #8b5cf6);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.nf-card h1 {
  margin-top: 12px;
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
}

.nf-card p {
  margin: 10px auto 0;
  max-width: 360px;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--muted);
}

.nf-actions {
  margin-top: 24px;
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}
</style>

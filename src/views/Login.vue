<template>
  <div class="login-page">
    <!-- 左侧品牌区 -->
    <section class="hero">
      <div class="hero-grid"></div>
      <div class="hero-orb orb-a"></div>
      <div class="hero-orb orb-b"></div>

      <div class="hero-top">
        <span class="logo-mark">
          <svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true">
            <path d="M12 16c7-3 14-2.5 20 1.6V50c-6-3.8-13-4.3-20-1.7V16Z" fill="#fff" opacity=".96" />
            <path d="M52 16c-7-3-14-2.5-20 1.6V50c6-3.8 13-4.3 20-1.7V16Z" fill="#fff" opacity=".7" />
          </svg>
        </span>
        <div class="logo-text">
          <strong>书巢</strong>
          <span>BookNest</span>
        </div>
      </div>

      <div class="hero-main">
        <span class="hero-pill"><span class="pill-dot"></span>智慧图书馆管理系统</span>
        <h1>让每一本书<br />都有迹可循</h1>
        <p class="hero-desc">
          从馆藏编目、读者档案到借阅流通与逾期提醒，一套清晰、轻盈的图书管理方案，让图书馆的日常工作井然有序。
        </p>

        <ul class="hero-features">
          <li v-for="f in features" :key="f.title">
            <span class="f-icon"><el-icon :size="17"><component :is="f.icon" /></el-icon></span>
            <div>
              <strong>{{ f.title }}</strong>
              <em>{{ f.desc }}</em>
            </div>
          </li>
        </ul>
      </div>

      <div class="hero-art" aria-hidden="true">
        <div class="art-stage">
          <div class="art-book b1"><BookCover title="活着" author="余华" color="#e07a5f" size="md" /></div>
          <div class="art-book b2"><BookCover title="Vue.js设计与实现" author="霍春阳" color="#4f6ef7" size="md" /></div>
          <div class="art-book b3"><BookCover title="人类简史" author="尤瓦尔·赫拉利" color="#a8763e" size="md" /></div>
          <div class="float-card fc1">
            <span class="fc-icon" style="background: #eef1ff; color: #4f6ef7"><el-icon><Collection /></el-icon></span>
            <div><strong>馆藏管理</strong><em>编目 · 库存 · 检索</em></div>
          </div>
          <div class="float-card fc2">
            <span class="fc-icon" style="background: #eafaf3; color: #10b981"><el-icon><Tickets /></el-icon></span>
            <div><strong>借阅流通</strong><em>借书 · 还书 · 续借</em></div>
          </div>
        </div>
      </div>

      <footer class="hero-foot">© 2026 书巢 BookNest · 基于 Vue 3 + Vite + Element Plus 构建</footer>
    </section>

    <!-- 右侧登录表单 -->
    <section class="form-side">
      <div class="form-card">
        <div class="form-head">
          <span class="mobile-logo">
            <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true">
              <path d="M12 16c7-3 14-2.5 20 1.6V50c-6-3.8-13-4.3-20-1.7V16Z" fill="#fff" opacity=".96" />
              <path d="M52 16c-7-3-14-2.5-20 1.6V50c6-3.8 13-4.3 20-1.7V16Z" fill="#fff" opacity=".7" />
            </svg>
          </span>
          <h2>欢迎回来</h2>
          <p>请使用管理员账号登录，开启今天的图书管理工作</p>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large" @submit.prevent>
          <el-form-item label="管理员账号" prop="username">
            <el-input v-model.trim="form.username" placeholder="请输入账号" :prefix-icon="User" clearable autocomplete="username" />
          </el-form-item>
          <el-form-item label="登录密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
              @keyup.enter="submit"
            />
          </el-form-item>

          <div class="form-row">
            <el-checkbox v-model="remember">记住账号</el-checkbox>
            <button type="button" class="link-btn" @click="forgot">忘记密码？</button>
          </div>

          <el-button type="primary" class="submit-btn" :loading="loading" @click="submit">
            {{ loading ? '正在登录…' : '登 录' }}
            <el-icon v-if="!loading" class="btn-arrow"><Right /></el-icon>
          </el-button>
        </el-form>

        <div class="demo-box">
          <div class="demo-info">
            <span class="demo-badge">演示账号</span>
            <code>admin</code>
            <i>/</i>
            <code>123456</code>
          </div>
          <el-button type="primary" link @click="fillDemo">一键填入</el-button>
        </div>

        <p class="form-foot">数据仅保存在本机浏览器中，重置演示数据可在登录后的右上角菜单操作。</p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Right } from '@element-plus/icons-vue'
import BookCover from '@/components/BookCover.vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const features = [
  { icon: 'Collection', title: '馆藏全生命周期管理', desc: '图书编目、库存预警、分类维护一站完成' },
  { icon: 'Tickets', title: '借阅流通清晰可控', desc: '借书、归还、续借、逾期罚金自动核算' },
  { icon: 'DataAnalysis', title: '数据洞察辅助决策', desc: '借阅趋势、分类占比、热门图书实时呈现' }
]

const rememberedName = localStorage.getItem('booknest_remember_user') || ''
const formRef = ref(null)
const loading = ref(false)
const remember = ref(Boolean(rememberedName))
const form = reactive({
  username: rememberedName || 'admin',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入管理员账号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入登录密码', trigger: 'blur' },
    { min: 6, message: '密码长度不少于 6 位', trigger: 'blur' }
  ]
}

function fillDemo() {
  form.username = 'admin'
  form.password = '123456'
  formRef.value?.clearValidate()
}

function forgot() {
  ElMessage.info('演示系统无需找回密码，请使用 admin / 123456 登录')
}

async function submit() {
  if (loading.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    await userStore.login({ ...form })
    if (remember.value) localStorage.setItem('booknest_remember_user', form.username)
    else localStorage.removeItem('booknest_remember_user')
    ElMessage.success(`欢迎回来，${userStore.displayName}`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    router.replace(redirect.startsWith('/') ? redirect : '/dashboard')
  } catch {
    /* 错误提示已由请求拦截器统一处理 */
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  display: flex;
  min-height: 100vh;
  background: #fff;
}

/* ----------------------------- 品牌区 ----------------------------- */
.hero {
  position: relative;
  flex: 1.12;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 40px 56px 32px;
  color: #fff;
  overflow: hidden;
  background:
    radial-gradient(90% 70% at 8% 0%, #25378f 0%, transparent 55%),
    radial-gradient(70% 60% at 100% 100%, #0d5c68 0%, transparent 60%),
    linear-gradient(150deg, #0c1329 0%, #101a3a 55%, #0b1428 100%);
}

.hero-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(80% 70% at 40% 30%, #000 20%, transparent 78%);
  pointer-events: none;
}

.hero-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(10px);
  pointer-events: none;
}

.orb-a {
  width: 320px;
  height: 320px;
  right: -90px;
  top: -110px;
  background: radial-gradient(circle, rgba(109, 134, 255, 0.45), transparent 68%);
}

.orb-b {
  width: 380px;
  height: 380px;
  left: -140px;
  bottom: -180px;
  background: radial-gradient(circle, rgba(14, 165, 164, 0.32), transparent 68%);
}

.hero-top {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 11px;
}

.logo-mark {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: linear-gradient(140deg, #6d86ff, #3b4fd8);
  box-shadow: 0 12px 26px -12px rgba(79, 110, 247, 1), inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}

.logo-text {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.logo-text strong {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 3px;
}

.logo-text span {
  font-size: 12px;
  letter-spacing: 1.6px;
  color: rgba(255, 255, 255, 0.55);
  text-transform: uppercase;
}

.hero-main {
  position: relative;
  z-index: 2;
  margin-top: auto;
  margin-bottom: auto;
  max-width: 520px;
  padding: 36px 0;
}

.hero-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 13px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.4px;
  color: #cbd5ff;
  background: rgba(109, 134, 255, 0.16);
  border: 1px solid rgba(141, 161, 255, 0.3);
}

.pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7dffcf;
  box-shadow: 0 0 0 4px rgba(125, 255, 207, 0.16);
}

.hero-main h1 {
  margin-top: 22px;
  font-size: clamp(38px, 4.2vw, 56px);
  line-height: 1.16;
  font-weight: 800;
  letter-spacing: -0.5px;
  background: linear-gradient(100deg, #ffffff 20%, #b9c6ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-desc {
  margin-top: 20px;
  font-size: 14.5px;
  line-height: 1.85;
  color: rgba(226, 232, 255, 0.72);
  max-width: 440px;
}

.hero-features {
  margin-top: 34px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hero-features li {
  display: flex;
  align-items: center;
  gap: 13px;
}

.f-icon {
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: #aebcff;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.11);
}

.hero-features strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #f1f4ff;
}

.hero-features em {
  display: block;
  margin-top: 3px;
  font-style: normal;
  font-size: 12px;
  color: rgba(203, 213, 245, 0.58);
}

.hero-foot {
  position: relative;
  z-index: 2;
  font-size: 11.5px;
  color: rgba(203, 213, 245, 0.4);
  letter-spacing: 0.3px;
}

/* 装饰书封与浮层卡片 */
.hero-art {
  position: absolute;
  right: 26px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 1;
  pointer-events: none;
  opacity: 0.95;
}

.art-stage {
  position: relative;
  width: 250px;
  height: 420px;
}

.art-book {
  position: absolute;
  filter: drop-shadow(0 26px 30px rgba(4, 8, 22, 0.5));
}

.art-book.b1 {
  left: 10px;
  top: 120px;
  transform: rotate(-12deg);
  opacity: 0.92;
}

.art-book.b2 {
  left: 86px;
  top: 84px;
  z-index: 2;
  transform: rotate(3deg);
}

.art-book.b3 {
  left: 56px;
  top: 160px;
  transform: rotate(13deg);
  opacity: 0.9;
}

.float-card {
  position: absolute;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px 10px 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 22px 40px -18px rgba(2, 6, 20, 0.65);
  backdrop-filter: blur(8px);
}

.float-card strong {
  display: block;
  font-size: 12.5px;
  color: #0f172a;
}

.float-card em {
  display: block;
  font-style: normal;
  margin-top: 2px;
  font-size: 10.5px;
  color: #64748b;
}

.fc-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 16px;
}

.fc1 {
  top: 18px;
  left: -6px;
}

.fc2 {
  bottom: 8px;
  right: -16px;
}

/* ----------------------------- 表单区 ----------------------------- */
.form-side {
  flex: 1;
  min-width: 0;
  display: grid;
  place-items: center;
  padding: 40px 32px;
  background:
    radial-gradient(60% 45% at 100% 0%, rgba(79, 110, 247, 0.07), transparent 70%),
    #fff;
}

.form-card {
  width: 100%;
  max-width: 388px;
}

.form-head {
  margin-bottom: 26px;
}

.mobile-logo {
  display: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  place-items: center;
  background: linear-gradient(140deg, #6d86ff, #3b4fd8);
  margin-bottom: 16px;
}

.form-head h2 {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.3px;
  color: var(--ink);
}

.form-head p {
  margin-top: 8px;
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.6;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -4px 0 20px;
}

.link-btn {
  border: none;
  background: transparent;
  color: var(--brand);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.link-btn:hover {
  color: var(--brand-deep);
}

.submit-btn {
  width: 100%;
  height: 46px !important;
  font-size: 15px;
  letter-spacing: 2px;
  border-radius: 12px !important;
}

.btn-arrow {
  margin-left: 6px;
  font-size: 14px;
}

.demo-box {
  margin-top: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #f6f8fe;
  border: 1px dashed #cfd8fa;
}

.demo-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}

.demo-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: #e8edff;
  color: var(--brand);
  font-size: 11px;
  font-weight: 700;
}

.demo-info code {
  padding: 2px 7px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid var(--line);
  color: var(--ink);
  font-weight: 700;
  font-size: 12.5px;
  font-family: 'JetBrains Mono', Consolas, monospace;
}

.demo-info i {
  font-style: normal;
  color: var(--muted-2);
}

.form-foot {
  margin-top: 22px;
  font-size: 11.5px;
  line-height: 1.7;
  color: var(--muted-2);
}

:deep(.el-form-item__label) {
  padding-bottom: 6px !important;
  font-size: 13px;
}

:deep(.el-input__wrapper) {
  padding: 2px 14px;
  border-radius: 12px;
}

@media (max-width: 1180px) {
  .hero-art {
    display: none;
  }
}

@media (max-width: 920px) {
  .hero {
    display: none;
  }
  .mobile-logo {
    display: grid;
  }
  .form-side {
    padding: 28px 20px;
  }
}
</style>

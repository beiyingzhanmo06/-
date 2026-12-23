<template>
  <div class="dashboard" v-loading="loading">
    <template v-if="data">
      <!-- 欢迎横幅 -->
      <section class="welcome">
        <div class="welcome-main">
          <span class="welcome-tag"><span class="tag-dot"></span>{{ todayText }}</span>
          <h2>{{ greeting }}，{{ userStore.displayName }}</h2>
          <p>
            今天共有 <b>{{ overview.todayBorrows }}</b> 册图书借出，<b>{{ overview.todayReturns }}</b> 册归还；
            <template v-if="overview.overdueCount > 0">
              还有 <b class="danger">{{ overview.overdueCount }}</b> 册图书已逾期，记得提醒读者及时归还。
            </template>
            <template v-else>目前没有逾期未还的图书，一切井然有序。</template>
          </p>
        </div>
        <div class="welcome-actions">
          <button class="quick-btn primary" type="button" @click="goBorrow">
            <el-icon :size="17"><Tickets /></el-icon>办理借阅
          </button>
          <button class="quick-btn ghost" type="button" @click="goCreateBook">
            <el-icon :size="17"><Plus /></el-icon>新增图书
          </button>
        </div>
        <span class="welcome-ring r1"></span>
        <span class="welcome-ring r2"></span>
      </section>

      <!-- 指标卡 -->
      <section class="stat-grid">
        <article class="stat-card tone-indigo">
          <div class="stat-top">
            <span class="stat-label">馆藏图书</span>
            <span class="stat-icon"><el-icon :size="20"><Collection /></el-icon></span>
          </div>
          <div class="stat-value">{{ overview.copies }}<em>册</em></div>
          <div class="stat-foot">
            <span>共 {{ overview.titles }} 种图书</span>
            <span class="sep"></span>
            <span>可借 {{ overview.availableCopies }} 册</span>
          </div>
        </article>

        <article class="stat-card tone-teal">
          <div class="stat-top">
            <span class="stat-label">注册读者</span>
            <span class="stat-icon"><el-icon :size="20"><User /></el-icon></span>
          </div>
          <div class="stat-value">{{ overview.readers }}<em>人</em></div>
          <div class="stat-foot">
            <span>有效借阅证 {{ overview.activeReaders }} 张</span>
            <span class="sep"></span>
            <span>停用 {{ overview.readers - overview.activeReaders }} 张</span>
          </div>
        </article>

        <article class="stat-card tone-amber">
          <div class="stat-top">
            <span class="stat-label">当前借出</span>
            <span class="stat-icon"><el-icon :size="20"><Tickets /></el-icon></span>
          </div>
          <div class="stat-value">{{ overview.activeBorrows }}<em>册</em></div>
          <div class="stat-foot">
            <span>今日借出 {{ overview.todayBorrows }} 册</span>
            <span class="sep"></span>
            <span>累计流通 {{ overview.totalBorrows }} 次</span>
          </div>
        </article>

        <article class="stat-card" :class="overview.overdueCount > 0 ? 'tone-rose' : 'tone-green'">
          <div class="stat-top">
            <span class="stat-label">逾期未还</span>
            <span class="stat-icon">
              <el-icon :size="20"><Warning v-if="overview.overdueCount > 0" /><CircleCheck v-else /></el-icon>
            </span>
          </div>
          <div class="stat-value">{{ overview.overdueCount }}<em>册</em></div>
          <div class="stat-foot">
            <template v-if="overview.overdueCount > 0">
              <span>3 天内到期 {{ data.reminders.dueSoon }} 册</span>
              <span class="sep"></span>
              <span>罚金 {{ FINE_PER_DAY }} 元/天</span>
            </template>
            <template v-else>
              <span>全部图书均按时归还中</span>
            </template>
          </div>
        </article>
      </section>

      <!-- 图表区 -->
      <section class="chart-grid">
        <div class="panel trend-panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">近 7 日借阅趋势</div>
              <div class="panel-sub">每日借出与归还册数对比</div>
            </div>
            <div class="legend">
              <span class="legend-item"><i style="background: #4f6ef7"></i>借出</span>
              <span class="legend-item"><i style="background: #f59e0b"></i>归还</span>
            </div>
          </div>
          <div class="trend-body">
            <TrendChart :data="data.trend" />
          </div>
        </div>

        <div class="panel donut-panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">馆藏分类分布</div>
              <div class="panel-sub">按分类统计馆藏册数</div>
            </div>
          </div>
          <div class="donut-body">
            <DonutChart :items="donutItems" :size="184" label="馆藏总量（册）" />
            <ul class="cat-legend">
              <li v-for="c in categoryStats" :key="c.code">
                <span class="cat-dot" :style="{ background: c.color }"></span>
                <span class="cat-name">{{ c.name }}</span>
                <span class="cat-val">{{ c.value }} 册</span>
                <span class="cat-pct">{{ percent(c.value) }}%</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- 底部列表区 -->
      <section class="bottom-grid">
        <div class="panel recent-panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">最近借阅动态</div>
              <div class="panel-sub">最新的借出与归还记录</div>
            </div>
            <router-link to="/borrows" class="more-link">查看全部<el-icon :size="12"><ArrowRight /></el-icon></router-link>
          </div>
          <ul class="recent-list">
            <li v-for="item in data.recentBorrows" :key="item.id">
              <BookCover :title="item.book?.title" :author="item.book?.author" :color="item.book?.color" size="sm" />
              <div class="recent-main">
                <div class="recent-title">{{ item.book?.title }}</div>
                <div class="recent-meta">
                  {{ item.reader?.name }}
                  <span class="meta-dot">·</span>
                  {{ item.reader?.cardNo }}
                  <span class="meta-dot">·</span>
                  {{ formatShortCn(item.borrowDate) }} 借出
                </div>
              </div>
              <el-tag :type="BORROW_STATUS[item.status].type" size="small" effect="light" round>
                {{ BORROW_STATUS[item.status].label }}
              </el-tag>
            </li>
            <li v-if="!data.recentBorrows.length" class="empty-row">暂无借阅记录</li>
          </ul>
        </div>

        <div class="side-stack">
          <div class="panel popular-panel">
            <div class="panel-head">
              <div>
                <div class="panel-title">热门图书排行</div>
                <div class="panel-sub">按历史借阅热度排序</div>
              </div>
              <router-link to="/books?sort=popular" class="more-link">全部图书<el-icon :size="12"><ArrowRight /></el-icon></router-link>
            </div>
            <ul class="popular-list">
              <li v-for="book in data.popularBooks" :key="book.id" @click="goBook(book.id)">
                <span class="rank" :class="{ top: book.rank <= 3 }">{{ book.rank }}</span>
                <BookCover :title="book.title" :author="book.author" :color="book.color" size="sm" />
                <div class="pop-main">
                  <div class="pop-title">{{ book.title }}</div>
                  <div class="pop-bar-row">
                    <div class="pop-bar"><span :style="{ width: `${(book.borrowCount / popularMax) * 100}%`, background: book.color }"></span></div>
                    <span class="pop-count">{{ book.borrowCount }} 次</span>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          <div class="panel overdue-panel">
            <div class="panel-head">
              <div>
                <div class="panel-title">逾期提醒</div>
                <div class="panel-sub">需要尽快联系读者归还</div>
              </div>
              <router-link :to="{ path: '/borrows', query: { status: 'overdue' } }" class="more-link">去处理<el-icon :size="12"><ArrowRight /></el-icon></router-link>
            </div>
            <ul v-if="data.overdueList.length" class="overdue-list">
              <li v-for="item in data.overdueList" :key="item.id">
                <span class="od-avatar">{{ item.reader?.name?.slice(0, 1) }}</span>
                <div class="od-main">
                  <div class="od-title">{{ item.reader?.name }} · 《{{ item.book?.title }}》</div>
                  <div class="od-meta">应还 {{ item.dueDate }}，已逾期 {{ item.overdueDays }} 天</div>
                </div>
                <span class="od-days">-{{ item.overdueDays }} 天</span>
              </li>
            </ul>
            <div v-else class="od-empty">
              <el-icon :size="26"><CircleCheck /></el-icon>
              <span>太棒了，当前没有逾期未还的图书</span>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BookCover from '@/components/BookCover.vue'
import TrendChart from '@/components/TrendChart.vue'
import DonutChart from '@/components/DonutChart.vue'
import { getDashboardApi } from '@/api/library'
import { useUserStore } from '@/stores/user'
import { useAppStore } from '@/stores/app'
import { formatFullCn, formatShortCn, todayStr } from '@/utils/date'
import { BORROW_STATUS, FINE_PER_DAY } from '@/utils/dictionary'

const router = useRouter()
const userStore = useUserStore()
const appStore = useAppStore()

const loading = ref(true)
const data = ref(null)

const overview = computed(() => data.value?.overview || {})
const categoryStats = computed(() => data.value?.categoryStats || [])
const donutItems = computed(() => categoryStats.value.map((c) => ({ name: c.name, value: c.value, color: c.color })))
const popularMax = computed(() => Math.max(1, data.value?.popularBooks?.[0]?.borrowCount || 1))

const todayText = computed(() => formatFullCn(todayStr()))
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

function percent(value) {
  const total = categoryStats.value.reduce((s, c) => s + c.value, 0) || 1
  return ((value / total) * 100).toFixed(1)
}

function goBorrow() {
  router.push({ path: '/borrows', query: { action: 'borrow' } })
}

function goCreateBook() {
  router.push({ path: '/books', query: { action: 'create' } })
}

function goBook(id) {
  router.push({ path: '/books', query: { keyword: '' , bookId: id } })
}

async function load() {
  loading.value = true
  try {
    data.value = await getDashboardApi()
    appStore.reminders = data.value.reminders
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.dashboard {
  min-height: 320px;
}

/* ----------------------------- 欢迎横幅 ----------------------------- */
.welcome {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  flex-wrap: wrap;
  padding: 26px 30px;
  margin-bottom: 18px;
  border-radius: 20px;
  color: #fff;
  background:
    radial-gradient(60% 120% at 100% 0%, rgba(109, 134, 255, 0.55), transparent 60%),
    linear-gradient(120deg, #131d42 0%, #1f2f73 48%, #3348c9 100%);
  box-shadow: 0 26px 46px -30px rgba(27, 42, 110, 0.95);
}

.welcome-main {
  position: relative;
  z-index: 2;
  min-width: 0;
}

.welcome-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(219, 227, 255, 0.82);
  letter-spacing: 0.3px;
}

.tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7dffcf;
  box-shadow: 0 0 0 4px rgba(125, 255, 207, 0.16);
}

.welcome h2 {
  margin-top: 9px;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: 0.2px;
}

.welcome p {
  margin-top: 9px;
  max-width: 620px;
  font-size: 13.5px;
  line-height: 1.7;
  color: rgba(224, 231, 255, 0.76);
}

.welcome p b {
  color: #fff;
  font-weight: 700;
  padding: 0 1px;
}

.welcome p b.danger {
  color: #ffb4b4;
}

.welcome-actions {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.quick-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 42px;
  padding: 0 18px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  transition: transform 0.18s, box-shadow 0.18s, background 0.18s;
}

.quick-btn:hover {
  transform: translateY(-1px);
}

.quick-btn.primary {
  background: #fff;
  color: #2c40b8;
  box-shadow: 0 14px 26px -14px rgba(2, 6, 23, 0.65);
}

.quick-btn.ghost {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.quick-btn.ghost:hover {
  background: rgba(255, 255, 255, 0.2);
}

.welcome-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.13);
  pointer-events: none;
}

.r1 {
  width: 250px;
  height: 250px;
  right: 120px;
  top: -140px;
}

.r2 {
  width: 180px;
  height: 180px;
  right: -40px;
  bottom: -110px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
}

/* ----------------------------- 指标卡 ----------------------------- */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
}

.stat-card {
  position: relative;
  overflow: hidden;
  padding: 19px 20px 17px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 36px -22px rgba(15, 23, 42, 0.35);
}

.stat-card::after {
  content: '';
  position: absolute;
  right: -34px;
  top: -44px;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: var(--tone-soft);
  opacity: 0.75;
}

.stat-top {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
  letter-spacing: 0.3px;
}

.stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: var(--tone);
  background: var(--tone-soft);
}

.stat-value {
  position: relative;
  z-index: 1;
  margin-top: 12px;
  font-size: 32px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -1px;
  color: var(--ink);
}

.stat-value em {
  margin-left: 5px;
  font-style: normal;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  letter-spacing: 0;
}

.stat-foot {
  position: relative;
  z-index: 1;
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
}

.stat-foot .sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #cbd5e1;
}

.tone-indigo { --tone: #4f6ef7; --tone-soft: #eef1ff; }
.tone-teal { --tone: #0ea5a4; --tone-soft: #e6f7f6; }
.tone-amber { --tone: #d98a04; --tone-soft: #fff4e0; }
.tone-rose { --tone: #ef4444; --tone-soft: #ffeded; }
.tone-green { --tone: #10b981; --tone-soft: #e8f9f2; }

/* ----------------------------- 图表区 ----------------------------- */
.chart-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 18px;
  margin-bottom: 18px;
}

.trend-panel,
.donut-panel {
  padding-bottom: 14px;
  min-width: 0;
}

.legend {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 12.5px;
  color: var(--muted);
  font-weight: 600;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-item i {
  width: 9px;
  height: 9px;
  border-radius: 3px;
}

.trend-body {
  padding: 18px 18px 6px 10px;
}

.donut-body {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 20px 22px 6px;
}

.cat-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.cat-legend li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--ink-2);
}

.cat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}

.cat-name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
}

.cat-val {
  color: var(--ink);
  font-weight: 700;
  white-space: nowrap;
}

.cat-pct {
  width: 46px;
  text-align: right;
  color: var(--muted-2);
  font-weight: 600;
  font-size: 11.5px;
}

/* ----------------------------- 底部区 ----------------------------- */
.bottom-grid {
  display: grid;
  grid-template-columns: 1.32fr 1fr;
  gap: 18px;
  align-items: start;
}

.recent-panel {
  padding-bottom: 12px;
  min-width: 0;
}

.more-link {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand);
  white-space: nowrap;
  transition: gap 0.18s;
}

.more-link:hover {
  gap: 6px;
  color: var(--brand-deep);
}

.recent-list {
  padding: 14px 20px 4px;
}

.recent-list li {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line-soft);
}

.recent-list li:last-child {
  border-bottom: none;
}

.recent-main {
  flex: 1;
  min-width: 0;
}

.recent-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recent-meta {
  margin-top: 5px;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta-dot {
  margin: 0 4px;
  color: var(--muted-2);
}

.empty-row {
  justify-content: center;
  color: var(--muted);
  font-size: 13px;
  padding: 24px 0 !important;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}

.popular-panel,
.overdue-panel {
  padding-bottom: 12px;
  min-width: 0;
}

.popular-list {
  padding: 10px 18px 2px;
}

.popular-list li {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 4px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.18s;
}

.popular-list li:hover {
  background: #f8f9ff;
}

.rank {
  width: 22px;
  height: 22px;
  flex: none;
  border-radius: 7px;
  display: grid;
  place-items: center;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--muted);
  background: var(--line-soft);
}

.rank.top {
  color: #fff;
  background: linear-gradient(135deg, #4f6ef7, #7c93fa);
  box-shadow: 0 6px 12px -6px rgba(79, 110, 247, 0.8);
}

.pop-main {
  flex: 1;
  min-width: 0;
}

.pop-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pop-bar-row {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 7px;
}

.pop-bar {
  flex: 1;
  height: 5px;
  border-radius: 999px;
  background: #eef1f8;
  overflow: hidden;
}

.pop-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  opacity: 0.85;
  transition: width 0.4s ease;
}

.pop-count {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--muted);
  white-space: nowrap;
}

.overdue-list {
  padding: 10px 18px 4px;
}

.overdue-list li {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line-soft);
}

.overdue-list li:last-child {
  border-bottom: none;
}

.od-avatar {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 12.5px;
  font-weight: 800;
  color: #d63c3c;
  background: #ffeded;
}

.od-main {
  flex: 1;
  min-width: 0;
}

.od-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.od-meta {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.od-days {
  flex: none;
  padding: 3px 8px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 700;
  color: #d63c3c;
  background: #fff1f1;
  white-space: nowrap;
}

.od-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 26px 16px 18px;
  color: #10b981;
  font-size: 13px;
  font-weight: 600;
}

/* ----------------------------- 响应式 ----------------------------- */
@media (max-width: 1200px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .chart-grid,
  .bottom-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .stat-grid {
    grid-template-columns: 1fr;
  }
  .welcome {
    padding: 22px 20px;
  }
  .donut-body {
    flex-direction: column;
    align-items: center;
  }
  .cat-legend {
    width: 100%;
  }
  .cat-legend li {
    justify-content: space-between;
  }
}
</style>

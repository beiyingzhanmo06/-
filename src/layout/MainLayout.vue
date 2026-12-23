<template>
  <div class="layout" :class="{ collapsed: appStore.sidebarCollapsed }">
    <!-- 侧边导航 -->
    <aside class="sidebar">
      <router-link to="/dashboard" class="brand">
        <span class="brand-mark">
          <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true">
            <path d="M12 16c7-3 14-2.5 20 1.6V50c-6-3.8-13-4.3-20-1.7V16Z" fill="#fff" opacity=".96" />
            <path d="M52 16c-7-3-14-2.5-20 1.6V50c6-3.8 13-4.3 20-1.7V16Z" fill="#fff" opacity=".7" />
          </svg>
        </span>
        <span v-if="!appStore.sidebarCollapsed" class="brand-text">
          <strong>书巢</strong>
          <em>BookNest 图书管理</em>
        </span>
      </router-link>

      <div v-if="!appStore.sidebarCollapsed" class="nav-label">工作台</div>
      <nav class="nav">
        <router-link
          v-for="item in menus"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: route.path === item.path }"
          :title="item.label"
        >
          <el-icon :size="18"><component :is="item.icon" /></el-icon>
          <span v-if="!appStore.sidebarCollapsed" class="nav-text">{{ item.label }}</span>
          <span v-if="!appStore.sidebarCollapsed && item.badge && appStore.reminders.overdue > 0" class="nav-badge">
            {{ appStore.reminders.overdue }}
          </span>
        </router-link>
      </nav>

      <div class="sidebar-foot">
        <div v-if="!appStore.sidebarCollapsed" class="tips">
          <div class="tips-head">
            <el-icon><Sunny /></el-icon>
            <span>今日开放时间</span>
          </div>
          <strong>08:00 – 22:00</strong>
          <p>还书请前往一楼总服务台</p>
        </div>
        <button class="collapse-btn" type="button" :title="appStore.sidebarCollapsed ? '展开侧栏' : '收起侧栏'" @click="appStore.toggleSidebar()">
          <el-icon :size="17"><Expand v-if="appStore.sidebarCollapsed" /><Fold v-else /></el-icon>
          <span v-if="!appStore.sidebarCollapsed">收起侧栏</span>
        </button>
      </div>
    </aside>

    <!-- 主区域 -->
    <div class="main">
      <header class="topbar">
        <div class="crumb">
          <span class="crumb-root">书巢工作台</span>
          <el-icon :size="12" class="crumb-sep"><ArrowRight /></el-icon>
          <span class="crumb-current">{{ route.meta.title || '首页' }}</span>
        </div>

        <div class="topbar-right">
          <div class="today-chip">
            <el-icon><Calendar /></el-icon>
            <span>{{ todayText }}</span>
          </div>

          <el-tooltip content="查看逾期未还提醒" placement="bottom">
            <button class="icon-btn" type="button" @click="goOverdue">
              <el-icon :size="18"><Bell /></el-icon>
              <span v-if="appStore.reminders.overdue > 0" class="bell-badge">
                {{ appStore.reminders.overdue > 9 ? '9+' : appStore.reminders.overdue }}
              </span>
            </button>
          </el-tooltip>

          <span class="divider"></span>

          <el-dropdown trigger="click" @command="onCommand">
            <div class="user-chip">
              <span class="avatar">{{ initials }}</span>
              <span class="user-meta">
                <strong>{{ userStore.displayName }}</strong>
                <em>{{ userStore.role }}</em>
              </span>
              <el-icon :size="12" class="chip-arrow"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="reset">
                  <el-icon><RefreshLeft /></el-icon>重置演示数据
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade-slide" mode="out-in">
            <component :is="Component" :key="route.path" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import { formatFullCn, todayStr } from '@/utils/date'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()

const menus = [
  { path: '/dashboard', label: '数据概览', icon: 'Odometer' },
  { path: '/books', label: '图书管理', icon: 'Reading' },
  { path: '/categories', label: '分类管理', icon: 'Collection' },
  { path: '/readers', label: '读者管理', icon: 'User' },
  { path: '/borrows', label: '借阅管理', icon: 'Tickets', badge: true }
]

const todayText = computed(() => formatFullCn(todayStr()))
const initials = computed(() => (userStore.displayName || '管').slice(0, 1))

function goOverdue() {
  router.push({ path: '/borrows', query: { status: 'overdue' } })
}

async function onCommand(command) {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('退出后需要重新登录才能继续使用系统，确定退出吗？', '退出登录', {
        confirmButtonText: '退出登录',
        cancelButtonText: '再想想',
        type: 'warning'
      })
    } catch {
      return
    }
    userStore.logout()
    ElMessage.success('已安全退出')
    router.replace('/login')
    return
  }
  if (command === 'reset') {
    try {
      await ElMessageBox.confirm('将清空您在本机所做的全部修改，并恢复为初始演示数据，是否继续？', '重置演示数据', {
        confirmButtonText: '确认重置',
        cancelButtonText: '取消',
        type: 'warning'
      })
    } catch {
      return
    }
    await userStore.resetDemoData()
    ElMessage.success('演示数据已重置')
    window.location.reload()
  }
}

onMounted(() => {
  appStore.loadReminders()
})
</script>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
}

/* ----------------------------- 侧栏 ----------------------------- */
.sidebar {
  position: sticky;
  top: 0;
  z-index: 30;
  width: 236px;
  height: 100vh;
  flex: none;
  display: flex;
  flex-direction: column;
  padding: 22px 14px 18px;
  color: #c7d0e4;
  background:
    radial-gradient(120% 55% at 0% 0%, rgba(79, 110, 247, 0.28), transparent 60%),
    radial-gradient(90% 40% at 100% 100%, rgba(14, 165, 164, 0.14), transparent 65%),
    var(--sidebar-bg);
  transition: width 0.24s ease, padding 0.24s ease;
  overflow: hidden;
}

.collapsed .sidebar {
  width: 78px;
  padding-left: 12px;
  padding-right: 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 2px 8px 22px;
  color: #fff;
}

.brand-mark {
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: linear-gradient(140deg, #6d86ff, #3b4fd8);
  box-shadow: 0 10px 22px -10px rgba(79, 110, 247, 0.9), inset 0 0 0 1px rgba(255, 255, 255, 0.2);
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  white-space: nowrap;
}

.brand-text strong {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 2px;
}

.brand-text em {
  margin-top: 3px;
  font-style: normal;
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: #8f9dbb;
}

.nav-label {
  padding: 0 12px 10px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 2px;
  color: #5f6f91;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  height: 44px;
  padding: 0 13px;
  border-radius: 12px;
  color: #9aa7c4;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transition: background 0.18s, color 0.18s, transform 0.18s;
}

.collapsed .nav-item {
  justify-content: center;
  padding: 0;
}

.nav-item:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.06);
}

.nav-item.active {
  color: #fff;
  background: linear-gradient(135deg, #4f6ef7, #6c84ff);
  box-shadow: 0 12px 24px -12px rgba(79, 110, 247, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.nav-text {
  flex: 1;
}

.nav-badge {
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  display: inline-grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: #ef4444;
  box-shadow: 0 4px 10px -4px rgba(239, 68, 68, 0.8);
}

.sidebar-foot {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tips {
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.tips-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: #93a2c0;
  margin-bottom: 8px;
}

.tips-head .el-icon {
  color: #fbbf24;
}

.tips strong {
  display: block;
  font-size: 15px;
  color: #fff;
  letter-spacing: 0.4px;
}

.tips p {
  margin-top: 5px;
  font-size: 11px;
  color: #7c8bab;
}

.collapse-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  width: 100%;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #8292b1;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s, color 0.18s;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
}

/* ----------------------------- 主区域 ----------------------------- */
.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 68px;
  padding: 0 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: rgba(244, 246, 251, 0.86);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(226, 231, 243, 0.9);
}

.crumb {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  min-width: 0;
}

.crumb-root {
  color: var(--muted);
  white-space: nowrap;
}

.crumb-sep {
  color: var(--muted-2);
}

.crumb-current {
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.today-chip {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 13px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid var(--line);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
  white-space: nowrap;
}

.today-chip .el-icon {
  color: var(--brand);
}

.icon-btn {
  position: relative;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
  cursor: pointer;
  transition: border-color 0.18s, color 0.18s, box-shadow 0.18s;
}

.icon-btn:hover {
  color: var(--brand);
  border-color: #c9d3fd;
  box-shadow: 0 8px 18px -12px rgba(79, 110, 247, 0.7);
}

.bell-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 800;
  color: #fff;
  background: #ef4444;
  border: 2px solid var(--bg);
}

.divider {
  width: 1px;
  height: 24px;
  background: var(--line);
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 8px 4px 4px;
  border-radius: 12px;
  cursor: pointer;
  outline: none;
  transition: background 0.18s;
}

.user-chip:hover {
  background: rgba(255, 255, 255, 0.8);
}

.avatar {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 11px;
  display: grid;
  place-items: center;
  color: #fff;
  font-weight: 800;
  font-size: 15px;
  background: linear-gradient(140deg, #4f6ef7, #8b5cf6);
  box-shadow: 0 8px 18px -10px rgba(79, 110, 247, 0.9);
}

.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  white-space: nowrap;
}

.user-meta strong {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}

.user-meta em {
  font-style: normal;
  font-size: 11px;
  color: var(--muted);
}

.chip-arrow {
  color: var(--muted-2);
}

.content {
  flex: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 26px 30px 44px;
}

/* 窄屏：自动折叠为图标栏 */
@media (max-width: 1080px) {
  .today-chip {
    display: none;
  }
}

@media (max-width: 900px) {
  .sidebar {
    width: 78px;
    padding-left: 12px;
    padding-right: 12px;
  }
  .brand {
    justify-content: center;
    padding-left: 0;
    padding-right: 0;
  }
  .brand-text,
  .nav-label,
  .nav-text,
  .nav-badge,
  .tips,
  .collapse-btn span {
    display: none !important;
  }
  .nav-item {
    justify-content: center;
    padding: 0;
  }
  .topbar {
    padding: 0 16px;
  }
  .content {
    padding: 18px 16px 32px;
  }
  .user-meta {
    display: none;
  }
}
</style>

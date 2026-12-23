<template>
  <div class="borrows-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">流通业务</div>
        <h1>借阅管理</h1>
        <p class="desc">办理图书借出、归还与续借，系统自动核算应还日期、逾期天数与罚金。</p>
      </div>
      <div class="actions">
        <el-button :icon="Refresh" @click="load">刷新数据</el-button>
        <el-button type="primary" :icon="Tickets" @click="openBorrow()">办理借阅</el-button>
      </div>
    </div>

    <!-- 业务指标 -->
    <div class="flow-grid">
      <div class="flow-card tone-indigo">
        <span class="flow-icon"><el-icon :size="19"><Tickets /></el-icon></span>
        <div>
          <span class="flow-label">借阅中</span>
          <b>{{ counts.borrowed }}<em>册</em></b>
        </div>
      </div>
      <div class="flow-card" :class="counts.overdue > 0 ? 'tone-rose' : 'tone-green'">
        <span class="flow-icon"><el-icon :size="19"><Warning v-if="counts.overdue > 0" /><CircleCheck v-else /></el-icon></span>
        <div>
          <span class="flow-label">逾期未还</span>
          <b>{{ counts.overdue }}<em>册</em></b>
        </div>
      </div>
      <div class="flow-card tone-amber">
        <span class="flow-icon"><el-icon :size="19"><Upload /></el-icon></span>
        <div>
          <span class="flow-label">今日借出</span>
          <b>{{ counts.todayBorrows }}<em>册</em></b>
        </div>
      </div>
      <div class="flow-card tone-teal">
        <span class="flow-icon"><el-icon :size="19"><Download /></el-icon></span>
        <div>
          <span class="flow-label">今日归还</span>
          <b>{{ counts.todayReturns }}<em>册</em></b>
        </div>
      </div>
    </div>

    <!-- 列表 -->
    <div class="panel table-panel borrow-panel">
      <div class="panel-toolbar">
        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="tab"
            :class="{ active: activeStatus === tab.key }"
            @click="setTab(tab.key)"
          >
            {{ tab.label }}
            <span class="tab-count" :class="{ danger: tab.key === 'overdue' && counts.overdue > 0 }">{{ tab.count }}</span>
          </button>
        </div>
        <div class="toolbar-right">
          <el-input
            v-model="keyword"
            placeholder="搜索书名、读者姓名或读者证号"
            :prefix-icon="Search"
            clearable
            class="search-input"
            @keyup.enter="handleSearch"
            @clear="handleSearch"
          />
          <el-button @click="handleSearch">查询</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="list" row-key="id" style="width: 100%" :row-class-name="rowClassName">
        <el-table-column label="图书" min-width="250">
          <template #default="{ row }">
            <div class="book-cell">
              <BookCover :title="row.book?.title" :author="row.book?.author" :color="row.book?.color" size="sm" />
              <div class="book-meta">
                <div class="book-title">{{ row.book?.title || '图书已删除' }}</div>
                <div class="book-sub">{{ row.book?.author }} · {{ row.book?.categoryName }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="读者" width="150">
          <template #default="{ row }">
            <div class="reader-meta">
              <b>{{ row.reader?.name || '读者已删除' }}</b>
              <span class="mono">{{ row.reader?.cardNo }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="借阅日期" width="116">
          <template #default="{ row }">
            <span class="date-text">{{ row.borrowDate }}</span>
          </template>
        </el-table-column>

        <el-table-column label="应还日期" width="142">
          <template #default="{ row }">
            <div class="due-cell">
              <span class="date-text" :class="{ 'text-danger': row.status === 'overdue' }">{{ row.dueDate }}</span>
              <span v-if="row.status === 'borrowed'" class="due-hint">
                {{ dueHint(row) }}
              </span>
              <span v-else-if="row.status === 'overdue'" class="due-hint danger">已逾期 {{ row.overdueDays }} 天</span>
              <span v-else-if="row.renewCount > 0" class="due-hint">已续借 {{ row.renewCount }} 次</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="归还日期" width="130">
          <template #default="{ row }">
            <div class="due-cell">
              <span v-if="row.returnDate" class="date-text">{{ row.returnDate }}</span>
              <span v-else class="date-empty">尚未归还</span>
              <span v-if="row.status === 'returned' && row.fine > 0" class="fine-chip">罚金 ¥{{ row.fine.toFixed(2) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="102">
          <template #default="{ row }">
            <el-tag :type="BORROW_STATUS[row.status].type" size="small" effect="light" round>
              <span class="dot"></span>{{ BORROW_STATUS[row.status].label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="154" fixed="right" align="right">
          <template #default="{ row }">
            <template v-if="row.status !== 'returned'">
              <el-button link type="primary" size="small" :loading="returningId === row.id" @click="handleReturn(row)">归还</el-button>
              <el-tooltip
                v-if="row.status === 'borrowed'"
                :disabled="canRenew(row).ok"
                :content="canRenew(row).reason"
                placement="top"
              >
                <span>
                  <el-button
                    link
                    type="primary"
                    size="small"
                    :disabled="!canRenew(row).ok"
                    :loading="renewingId === row.id"
                    @click="handleRenew(row)"
                  >续借</el-button>
                </span>
              </el-tooltip>
            </template>
            <span v-else class="done-text">已完成</span>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty :description="emptyText">
            <el-button v-if="keyword" @click="clearKeyword">清空搜索</el-button>
          </el-empty>
        </template>
      </el-table>

      <div class="table-footer">
        <span class="hint">
          共 <b>{{ total }}</b> 条记录
          <template v-if="counts.overdue > 0"> · 逾期罚金按 ¥{{ FINE_PER_DAY }}/天 计算</template>
        </span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[8, 12, 20]"
          layout="sizes, prev, pager, next"
          background
          @size-change="handleSizeChange"
          @current-change="load"
        />
      </div>
    </div>

    <!-- 办理借阅弹窗 -->
    <el-dialog v-model="borrowDialog" title="办理借阅" width="600px" destroy-on-close :close-on-click-modal="false">
      <el-form ref="borrowFormRef" :model="borrowForm" :rules="borrowRules" label-position="top">
        <el-form-item label="选择读者" prop="readerId">
          <el-select
            v-model="borrowForm.readerId"
            filterable
            placeholder="按姓名或读者证号搜索读者"
            style="width: 100%"
            :loading="optionsLoading"
          >
            <el-option
              v-for="r in readerOptions"
              :key="r.id"
              :label="`${r.name}（${r.cardNo}）`"
              :value="r.id"
              :disabled="r.activeCount >= MAX_ACTIVE_PER_READER || r.overdueCount > 0"
            >
              <div class="opt-row">
                <span class="opt-main">{{ r.name }}<em>{{ r.cardNo }} · {{ r.department }}</em></span>
                <span class="opt-state" :class="{ warn: r.activeCount >= MAX_ACTIVE_PER_READER || r.overdueCount > 0 }">
                  <template v-if="r.overdueCount > 0">有逾期未还</template>
                  <template v-else-if="r.activeCount >= MAX_ACTIVE_PER_READER">已达借阅上限</template>
                  <template v-else>在借 {{ r.activeCount }}/{{ MAX_ACTIVE_PER_READER }}</template>
                </span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="选择图书" prop="bookId">
          <el-select
            v-model="borrowForm.bookId"
            filterable
            placeholder="按书名或作者搜索可借图书"
            style="width: 100%"
            :loading="optionsLoading"
          >
            <el-option
              v-for="b in bookOptions"
              :key="b.id"
              :label="`《${b.title}》 ${b.author}`"
              :value="b.id"
              :disabled="b.available <= 0"
            >
              <div class="opt-row">
                <span class="opt-main">《{{ b.title }}》<em>{{ b.author }} · {{ b.categoryName }}</em></span>
                <span class="opt-state" :class="{ warn: b.available <= 0 }">
                  {{ b.available > 0 ? `可借 ${b.available} 册` : '已借完' }}
                </span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="借阅期限">
          <el-radio-group v-model="borrowForm.days">
            <el-radio-button v-for="d in BORROW_DAYS_OPTIONS" :key="d" :value="d">{{ d }} 天</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <div class="due-box">
          <div class="due-main">
            <span>预计应还日期</span>
            <b>{{ dueDatePreview }}</b>
            <em>{{ borrowForm.days }} 天后到期</em>
          </div>
          <ul class="rule-list">
            <li>每位读者最多可同时借阅 {{ MAX_ACTIVE_PER_READER }} 册图书</li>
            <li>借期届满前可续借 {{ MAX_RENEW }} 次，每次延长 {{ RENEW_DAYS }} 天</li>
            <li>逾期归还按 ¥{{ FINE_PER_DAY }}/天 计收罚金，逾期期间不可续借</li>
          </ul>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="borrowDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitBorrow">确认借出</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Tickets, Refresh, Upload, Download } from '@element-plus/icons-vue'
import BookCover from '@/components/BookCover.vue'
import {
  getBorrowsApi,
  borrowBookApi,
  returnBookApi,
  renewBookApi,
  getReadersApi,
  getBooksApi
} from '@/api/library'
import { useAppStore } from '@/stores/app'
import {
  BORROW_STATUS,
  BORROW_DAYS_OPTIONS,
  FINE_PER_DAY,
  MAX_ACTIVE_PER_READER,
  MAX_RENEW,
  RENEW_DAYS
} from '@/utils/dictionary'
import { addDays, diffDays, todayStr } from '@/utils/date'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const loading = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(8)
const keyword = ref('')
const activeStatus = ref('all')
const counts = ref({ all: 0, borrowed: 0, overdue: 0, returned: 0, todayBorrows: 0, todayReturns: 0 })

const tabs = computed(() => [
  { key: 'all', label: '全部记录', count: counts.value.all },
  { key: 'borrowed', label: '借阅中', count: counts.value.borrowed },
  { key: 'overdue', label: '已逾期', count: counts.value.overdue },
  { key: 'returned', label: '已归还', count: counts.value.returned }
])

const emptyText = computed(() => {
  if (keyword.value) return '没有找到匹配的借阅记录'
  if (activeStatus.value === 'overdue') return '当前没有逾期未还的图书'
  if (activeStatus.value === 'returned') return '还没有已归还的记录'
  if (activeStatus.value === 'borrowed') return '当前没有借阅中的记录'
  return '暂无借阅记录'
})

/* ----------------------------- 列表 ----------------------------- */

async function load() {
  loading.value = true
  try {
    const data = await getBorrowsApi({
      keyword: keyword.value,
      status: activeStatus.value === 'all' ? '' : activeStatus.value,
      page: page.value,
      pageSize: pageSize.value
    })
    list.value = data.list
    total.value = data.total
    counts.value = data.counts
    if (!data.list.length && page.value > 1 && data.total > 0) {
      page.value -= 1
      await load()
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  load()
}

function handleSizeChange() {
  page.value = 1
  load()
}

function clearKeyword() {
  keyword.value = ''
  handleSearch()
}

function setTab(key) {
  if (activeStatus.value === key) return
  activeStatus.value = key
  page.value = 1
  load()
  router.replace({ path: '/borrows', query: key === 'all' ? {} : { status: key } })
}

function rowClassName({ row }) {
  return row.status === 'overdue' ? 'row-overdue' : ''
}

function dueHint(row) {
  const left = diffDays(row.dueDate, todayStr())
  if (left === 0) return '今天到期'
  if (left === 1) return '明天到期'
  if (left <= 3) return `还剩 ${left} 天`
  return `还剩 ${left} 天`
}

function canRenew(row) {
  if (row.status === 'overdue') return { ok: false, reason: '图书已逾期，不能续借' }
  if (row.renewCount >= MAX_RENEW) return { ok: false, reason: `每本图书仅可续借 ${MAX_RENEW} 次` }
  return { ok: true, reason: '' }
}

/* ----------------------------- 归还 / 续借 ----------------------------- */

const renewingId = ref(null)
const returningId = ref(null)

async function handleReturn(row) {
  if (returningId.value) return
  const overdue = row.status === 'overdue'
  try {
    await ElMessageBox.confirm(
      overdue
        ? `《${row.book?.title}》已逾期 ${row.overdueDays} 天，需收取罚金 ¥${row.fine.toFixed(2)}（¥${FINE_PER_DAY}/天）。确认办理归还吗？`
        : `确认归还《${row.book?.title}》吗？归还后该书的可借库存将自动加一。`,
      '办理归还',
      {
        type: overdue ? 'warning' : 'info',
        confirmButtonText: '确认归还',
        cancelButtonText: '取消'
      }
    )
  } catch {
    return
  }
  returningId.value = row.id
  try {
    const res = await returnBookApi(row.id)
    if (res.returnedFine > 0) {
      ElMessage.success(`归还成功：逾期 ${res.overdueDays} 天，已登记罚金 ¥${res.returnedFine.toFixed(2)}`)
    } else {
      ElMessage.success(`《${res.book?.title}》已归还，感谢按时还书`)
    }
    await Promise.all([load(), appStore.loadReminders()])
  } finally {
    returningId.value = null
  }
}

async function handleRenew(row) {
  if (renewingId.value || !canRenew(row).ok) return
  try {
    await ElMessageBox.confirm(
      `续借后《${row.book?.title}》的应还日期将从 ${row.dueDate} 延长至 ${addDays(row.dueDate, RENEW_DAYS)}（共 ${RENEW_DAYS} 天），每本图书仅可续借 ${MAX_RENEW} 次。确认续借吗？`,
      '办理续借',
      { type: 'info', confirmButtonText: '确认续借', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  renewingId.value = row.id
  try {
    const res = await renewBookApi(row.id)
    ElMessage.success(`续借成功，新的应还日期为 ${res.dueDate}`)
    await Promise.all([load(), appStore.loadReminders()])
  } finally {
    renewingId.value = null
  }
}

/* ----------------------------- 办理借阅 ----------------------------- */

const borrowDialog = ref(false)
const borrowFormRef = ref(null)
const submitting = ref(false)
const optionsLoading = ref(false)
const readerOptions = ref([])
const bookOptions = ref([])

const borrowForm = reactive({ readerId: '', bookId: '', days: 30 })
const borrowRules = {
  readerId: [{ required: true, message: '请选择借阅读者', trigger: 'change' }],
  bookId: [{ required: true, message: '请选择要借阅的图书', trigger: 'change' }]
}

const dueDatePreview = computed(() => addDays(todayStr(), Number(borrowForm.days) || 30))

async function prepareOptions() {
  optionsLoading.value = true
  try {
    const [readersData, booksData] = await Promise.all([
      getReadersApi({ status: 'active', page: 1, pageSize: 999 }),
      getBooksApi({ page: 1, pageSize: 999 })
    ])
    readerOptions.value = readersData.list
    bookOptions.value = booksData.list
  } finally {
    optionsLoading.value = false
  }
}

async function openBorrow(preset = {}) {
  Object.assign(borrowForm, { readerId: '', bookId: '', days: 30 })
  borrowDialog.value = true
  await prepareOptions()
  const readerId = Number(preset.readerId) || null
  const bookId = Number(preset.bookId) || null
  if (readerId) {
    const r = readerOptions.value.find((x) => x.id === readerId)
    if (r && r.activeCount < MAX_ACTIVE_PER_READER && r.overdueCount === 0) borrowForm.readerId = readerId
    else if (r) ElMessage.warning(`${r.name} 暂不符合借阅条件，请先处理逾期或超限图书`)
  }
  if (bookId) {
    const b = bookOptions.value.find((x) => x.id === bookId)
    if (b && b.available > 0) borrowForm.bookId = bookId
    else if (b) ElMessage.warning(`《${b.title}》当前没有可借库存`)
  }
}

async function submitBorrow() {
  if (!borrowFormRef.value) return
  try {
    await borrowFormRef.value.validate()
  } catch {
    return
  }
  submitting.value = true
  try {
    const res = await borrowBookApi({ ...borrowForm })
    ElMessage.success(`《${res.book?.title}》借阅成功，应还日期为 ${res.dueDate}`)
    borrowDialog.value = false
    if (activeStatus.value === 'returned') activeStatus.value = 'all'
    page.value = 1
    await Promise.all([load(), appStore.loadReminders()])
  } finally {
    submitting.value = false
  }
}

/* ----------------------------- 初始化与路由联动 ----------------------------- */

const validStatus = ['all', 'borrowed', 'overdue', 'returned']

watch(
  () => route.query.status,
  (val) => {
    const next = validStatus.includes(val) ? val : 'all'
    if (next !== activeStatus.value) {
      activeStatus.value = next
      page.value = 1
      load()
    }
  }
)

onMounted(async () => {
  if (validStatus.includes(route.query.status)) activeStatus.value = route.query.status
  await load()
  if (route.query.action === 'borrow') {
    await openBorrow({ readerId: route.query.readerId, bookId: route.query.bookId })
    router.replace({ path: '/borrows', query: activeStatus.value === 'all' ? {} : { status: activeStatus.value } })
  }
})
</script>

<style scoped>
.flow-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 16px;
}

.flow-card {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 16px 18px;
  border-radius: 15px;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
  transition: transform 0.2s ease;
}

.flow-card:hover {
  transform: translateY(-2px);
}

.flow-icon {
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: var(--tone);
  background: var(--tone-soft);
}

.flow-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
}

.flow-card b {
  display: block;
  margin-top: 3px;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--ink);
  letter-spacing: -0.5px;
}

.flow-card b em {
  margin-left: 4px;
  font-style: normal;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  letter-spacing: 0;
}

.tone-indigo { --tone: #4f6ef7; --tone-soft: #eef1ff; }
.tone-teal { --tone: #0ea5a4; --tone-soft: #e6f7f6; }
.tone-amber { --tone: #d98a04; --tone-soft: #fff4e0; }
.tone-rose { --tone: #ef4444; --tone-soft: #ffeded; }
.tone-green { --tone: #10b981; --tone-soft: #e8f9f2; }

.borrow-panel {
  padding-top: 0;
}

.panel-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 16px 16px 12px;
}

.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: #f3f5fb;
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 13px;
  border: none;
  border-radius: 9px;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s, color 0.18s, box-shadow 0.18s;
}

.tab:hover {
  color: var(--ink);
}

.tab.active {
  background: #fff;
  color: var(--ink);
  box-shadow: 0 4px 12px -6px rgba(15, 23, 42, 0.3);
}

.tab-count {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 19px;
  padding: 0 6px;
  border-radius: 999px;
  background: #e9edf7;
  color: var(--muted);
  font-size: 11px;
  font-weight: 700;
}

.tab.active .tab-count {
  background: var(--brand-soft);
  color: var(--brand);
}

.tab-count.danger {
  background: #ffe9e9;
  color: #dc3c3c;
}

.tab.active .tab-count.danger {
  background: #ffe0e0;
  color: #dc3c3c;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-input {
  width: 250px;
}

.book-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.book-meta {
  min-width: 0;
}

.book-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.book-sub {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.reader-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.reader-meta b {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.mono {
  font-family: 'JetBrains Mono', Consolas, 'Courier New', monospace;
  font-size: 11.5px;
  color: var(--muted);
  letter-spacing: 0.2px;
}

.date-text {
  font-size: 13px;
  color: var(--ink-2);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.date-text.text-danger {
  color: #dc3c3c;
}

.date-empty {
  font-size: 12.5px;
  color: var(--muted-2);
}

.due-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.due-hint {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}

.due-hint.danger {
  color: #dc3c3c;
  background: #fff1f1;
  padding: 1px 6px;
  border-radius: 5px;
}

.fine-chip {
  font-size: 11px;
  font-weight: 700;
  color: #dc3c3c;
  background: #fff1f1;
  padding: 1px 6px;
  border-radius: 5px;
}

.done-text {
  font-size: 12.5px;
  color: var(--muted-2);
}

.table-footer .hint b {
  color: var(--ink);
}

:deep(.el-table .row-overdue td.el-table__cell) {
  background: #fffbfb;
}

:deep(.el-table .row-overdue:hover td.el-table__cell) {
  background: #fff6f6 !important;
}

/* 弹窗内 */
.opt-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-width: 0;
}

.opt-main {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.opt-main em {
  margin-left: 6px;
  font-style: normal;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--muted-2);
}

.opt-state {
  flex: none;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--emerald);
  background: #eafaf3;
  padding: 2px 8px;
  border-radius: 6px;
}

.opt-state.warn {
  color: #c2410c;
  background: #fff1e6;
}

.due-box {
  display: flex;
  gap: 18px;
  margin-top: 4px;
  padding: 15px 16px;
  border-radius: 13px;
  background: linear-gradient(135deg, #f5f7ff, #fbfcff);
  border: 1px dashed #cdd6fa;
}

.due-main {
  flex: none;
  min-width: 122px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-right: 16px;
  border-right: 1px solid #e1e7fa;
}

.due-main span {
  font-size: 11.5px;
  color: var(--muted);
  font-weight: 600;
}

.due-main b {
  font-size: 18px;
  font-weight: 800;
  color: var(--brand);
  letter-spacing: 0.2px;
}

.due-main em {
  font-style: normal;
  font-size: 11.5px;
  color: var(--muted-2);
}

.rule-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
  justify-content: center;
}

.rule-list li {
  position: relative;
  padding-left: 12px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-2);
}

.rule-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--brand);
  opacity: 0.6;
}

@media (max-width: 1100px) {
  .flow-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .search-input {
    width: 100%;
  }
  .due-box {
    flex-direction: column;
    gap: 12px;
  }
  .due-main {
    border-right: none;
    border-bottom: 1px solid #e1e7fa;
    padding-right: 0;
    padding-bottom: 10px;
  }
}
</style>

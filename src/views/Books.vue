<template>
  <div class="books-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">馆藏管理</div>
        <h1>图书管理</h1>
        <p class="desc">维护馆藏图书的基础信息与库存数量，支持检索、筛选、导出与详情查看。</p>
      </div>
      <div class="actions">
        <el-button :icon="Download" :loading="exporting" @click="exportCsv">导出清单</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增图书</el-button>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="panel toolbar">
      <div class="toolbar-left">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索书名、作者、ISBN 或出版社"
          :prefix-icon="Search"
          clearable
          class="search-input"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.categoryId" placeholder="全部分类" clearable class="filter-select" @change="handleSearch">
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-select v-model="filters.status" placeholder="全部状态" clearable class="filter-select" @change="handleSearch">
          <el-option label="在馆可借" value="normal" />
          <el-option label="库存紧张" value="low" />
          <el-option label="已借完" value="out" />
        </el-select>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
      </div>
      <div class="toolbar-right">
        <el-select v-model="filters.sort" class="sort-select" @change="handleSearch">
          <el-option label="按馆藏编号排序" value="default" />
          <el-option label="按借阅热度排序" value="popular" />
        </el-select>
      </div>
    </div>

    <!-- 列表 -->
    <div class="panel table-panel">
      <el-table v-loading="loading" :data="list" row-key="id" style="width: 100%">
        <el-table-column label="图书信息" min-width="300">
          <template #default="{ row }">
            <div class="book-cell">
              <BookCover :title="row.title" :author="row.author" :color="row.color" size="sm" />
              <div class="book-meta">
                <div class="book-title">{{ row.title }}</div>
                <div class="book-sub">{{ row.author }} · {{ row.publisher }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="ISBN" width="150">
          <template #default="{ row }">
            <span class="mono">{{ row.isbn }}</span>
          </template>
        </el-table-column>

        <el-table-column label="分类" width="112">
          <template #default="{ row }">
            <span class="cat-tag" :style="{ background: softColor(row.color, 0.12), color: row.color }">{{ row.categoryName }}</span>
          </template>
        </el-table-column>

        <el-table-column label="馆藏 / 可借" width="160">
          <template #default="{ row }">
            <div class="stock-cell">
              <div class="stock-num">
                <b :class="{ zero: row.available === 0 }">{{ row.available }}</b>
                <span>/ {{ row.total }} 册可借</span>
              </div>
              <div class="stock-bar">
                <span :style="{ width: `${Math.round((row.available / row.total) * 100)}%`, background: row.color }"></span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="104">
          <template #default="{ row }">
            <el-tag :type="BOOK_STATUS[row.status].type" size="small" effect="light" round>{{ BOOK_STATUS[row.status].label }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="178" fixed="right" align="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row.id)">详情</el-button>
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="没有找到符合条件的图书">
            <el-button v-if="hasFilter" @click="resetFilters">清空筛选条件</el-button>
          </el-empty>
        </template>
      </el-table>

      <div class="table-footer">
        <span class="hint">
          共 <b>{{ total }}</b> 条记录
          <template v-if="summary"> · 全馆 {{ summary.titles }} 种 / {{ summary.copies }} 册，当前可借 {{ summary.available }} 册</template>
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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增图书' : '编辑图书'"
      width="700px"
      top="6vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="book-form">
        <el-form-item label="书名" prop="title">
          <el-input v-model.trim="form.title" placeholder="请输入书名，例如：Vue.js设计与实现" maxlength="60" show-word-limit />
        </el-form-item>

        <div class="form-grid-2">
          <el-form-item label="作者" prop="author">
            <el-input v-model.trim="form.author" placeholder="请输入作者" maxlength="40" />
          </el-form-item>
          <el-form-item label="ISBN" prop="isbn">
            <el-input v-model.trim="form.isbn" placeholder="10 位或 13 位 ISBN" maxlength="13" />
          </el-form-item>
        </div>

        <div class="form-grid-2">
          <el-form-item label="图书分类" prop="categoryId">
            <el-select v-model="form.categoryId" placeholder="请选择分类" style="width: 100%">
              <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id">
                <span class="opt-dot" :style="{ background: c.color }"></span>{{ c.name }}
              </el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="出版社" prop="publisher">
            <el-input v-model.trim="form.publisher" placeholder="请输入出版社" maxlength="40" />
          </el-form-item>
        </div>

        <div class="form-grid-3">
          <el-form-item label="出版年份" prop="publishYear">
            <el-input-number v-model="form.publishYear" :min="1900" :max="new Date().getFullYear() + 1" :controls="false" style="width: 100%" placeholder="2024" />
          </el-form-item>
          <el-form-item label="定价（元）" prop="price">
            <el-input-number v-model="form.price" :min="0" :max="99999" :precision="2" :step="1" :controls="false" style="width: 100%" placeholder="0.00" />
          </el-form-item>
          <el-form-item label="馆藏册数" prop="total">
            <el-input-number v-model="form.total" :min="1" :max="999" :step="1" step-strictly :controls="false" style="width: 100%" placeholder="1" />
            <div v-if="dialog.mode === 'edit'" class="field-tip">当前在借 {{ editingActive }} 册，册数不可少于在借数量</div>
          </el-form-item>
        </div>

        <el-form-item label="馆藏位置" prop="location">
          <el-input v-model.trim="form.location" placeholder="例如：计算机区 B1-02" maxlength="30" />
        </el-form-item>

        <el-form-item label="内容简介" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="用一两句话介绍这本书的主要内容与特色" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">{{ dialog.mode === 'create' ? '确认新增' : '保存修改' }}</el-button>
      </template>
    </el-dialog>

    <!-- 图书详情抽屉 -->
    <el-drawer v-model="drawer.visible" title="图书详情" size="540px" destroy-on-close>
      <div v-loading="drawer.loading" class="detail-wrap">
        <template v-if="detail">
          <div class="detail-hero" :style="{ background: `linear-gradient(135deg, ${softColor(detail.color, 0.14)}, #ffffff 70%)` }">
            <BookCover :title="detail.title" :author="detail.author" :color="detail.color" size="lg" />
            <div class="detail-info">
              <span class="cat-tag" :style="{ background: softColor(detail.color, 0.12), color: detail.color }">{{ detail.categoryName }}</span>
              <h2>{{ detail.title }}</h2>
              <p class="detail-author">{{ detail.author }}</p>
              <p class="detail-pub">{{ detail.publisher }} · {{ detail.publishYear }} 年</p>
              <div class="detail-tags">
                <el-tag :type="BOOK_STATUS[detail.status].type" size="small" effect="light" round>{{ BOOK_STATUS[detail.status].label }}</el-tag>
                <span class="loc-chip"><el-icon :size="12"><Location /></el-icon>{{ detail.location }}</span>
              </div>
              <div class="detail-actions">
                <el-button type="primary" size="small" :icon="Tickets" :disabled="detail.available <= 0" @click="borrowThis">借阅此书</el-button>
                <el-button size="small" :icon="EditPen" @click="openEdit(detail)">编辑资料</el-button>
              </div>
            </div>
          </div>

          <div class="detail-stats">
            <div><b>{{ detail.total }}</b><span>馆藏册数</span></div>
            <div><b class="c-green">{{ detail.available }}</b><span>当前可借</span></div>
            <div><b class="c-amber">{{ detail.activeCount }}</b><span>在借册数</span></div>
            <div><b class="c-indigo">{{ detail.totalBorrowCount }}</b><span>累计借阅</span></div>
          </div>

          <div class="detail-section">
            <h4>基本信息</h4>
            <div class="info-grid">
              <div><span>ISBN</span><b class="mono">{{ detail.isbn }}</b></div>
              <div><span>定价</span><b>¥ {{ detail.price.toFixed(2) }}</b></div>
              <div><span>出版年份</span><b>{{ detail.publishYear }}</b></div>
              <div><span>出版社</span><b>{{ detail.publisher }}</b></div>
              <div><span>馆藏位置</span><b>{{ detail.location }}</b></div>
              <div><span>上架日期</span><b>{{ detail.createdAt }}</b></div>
            </div>
          </div>

          <div class="detail-section">
            <h4>内容简介</h4>
            <p class="desc-text">{{ detail.description || '暂无简介' }}</p>
          </div>

          <div class="detail-section">
            <h4>最近借阅记录</h4>
            <ul v-if="detail.recentBorrows.length" class="mini-records">
              <li v-for="r in detail.recentBorrows" :key="r.id">
                <span class="rec-avatar">{{ r.reader?.name?.slice(0, 1) }}</span>
                <div class="rec-main">
                  <b>{{ r.reader?.name }}</b>
                  <span>{{ r.borrowDate }} 借出 · 应还 {{ r.dueDate }}</span>
                </div>
                <el-tag :type="BORROW_STATUS[r.status].type" size="small" effect="light" round>{{ BORROW_STATUS[r.status].label }}</el-tag>
              </li>
            </ul>
            <p v-else class="desc-text">这本书还没有借阅记录，等待第一位读者。</p>
          </div>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Download, RefreshLeft, EditPen, Tickets, Location } from '@element-plus/icons-vue'
import BookCover from '@/components/BookCover.vue'
import {
  getBooksApi,
  getBookApi,
  createBookApi,
  updateBookApi,
  deleteBookApi,
  getCategoriesApi
} from '@/api/library'
import { useAppStore } from '@/stores/app'
import { BOOK_STATUS, BORROW_STATUS, softColor } from '@/utils/dictionary'
import { todayStr } from '@/utils/date'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const loading = ref(false)
const exporting = ref(false)
const list = ref([])
const total = ref(0)
const summary = ref(null)
const categories = ref([])
const page = ref(1)
const pageSize = ref(8)

const filters = reactive({
  keyword: '',
  categoryId: '',
  status: '',
  sort: 'default'
})

const hasFilter = computed(() => Boolean(filters.keyword || filters.categoryId || filters.status))

/* ----------------------------- 列表加载 ----------------------------- */

async function load() {
  loading.value = true
  try {
    const data = await getBooksApi({
      keyword: filters.keyword,
      categoryId: filters.categoryId || '',
      status: filters.status,
      sort: filters.sort,
      page: page.value,
      pageSize: pageSize.value
    })
    list.value = data.list
    total.value = data.total
    summary.value = data.summary
    // 删除最后一页的最后一条后自动回退一页
    if (!data.list.length && page.value > 1 && data.total > 0) {
      page.value -= 1
      await load()
    }
  } finally {
    loading.value = false
  }
}

async function loadCategories() {
  categories.value = await getCategoriesApi()
}

function handleSearch() {
  page.value = 1
  load()
}

function handleSizeChange() {
  page.value = 1
  load()
}

function resetFilters() {
  filters.keyword = ''
  filters.categoryId = ''
  filters.status = ''
  filters.sort = 'default'
  page.value = 1
  load()
}

/* ----------------------------- 新增 / 编辑 ----------------------------- */

const formRef = ref(null)
const saving = ref(false)
const editingActive = ref(0)
const dialog = reactive({ visible: false, mode: 'create' })

const defaultForm = () => ({
  id: null,
  title: '',
  author: '',
  isbn: '',
  categoryId: '',
  publisher: '',
  publishYear: new Date().getFullYear(),
  price: 0,
  total: 1,
  location: '',
  description: ''
})

const form = reactive(defaultForm())

const rules = {
  title: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  isbn: [
    { required: true, message: '请输入 ISBN', trigger: 'blur' },
    { pattern: /^(97[89])?\d{9}[\dXx]$/, message: 'ISBN 应为 10 位或 13 位数字', trigger: 'blur' }
  ],
  categoryId: [{ required: true, message: '请选择图书分类', trigger: 'change' }],
  total: [{ required: true, message: '请输入馆藏册数', trigger: 'change' }],
  price: [{ required: true, message: '请输入定价', trigger: 'change' }]
}

function fillForm(source) {
  Object.assign(form, {
    id: source.id ?? null,
    title: source.title || '',
    author: source.author || '',
    isbn: source.isbn || '',
    categoryId: source.categoryId || '',
    publisher: source.publisher || '',
    publishYear: source.publishYear || new Date().getFullYear(),
    price: source.price ?? 0,
    total: source.total ?? 1,
    location: source.location || '',
    description: source.description || ''
  })
}

function openCreate() {
  dialog.mode = 'create'
  editingActive.value = 0
  Object.assign(form, defaultForm())
  if (!form.categoryId && categories.value.length) form.categoryId = categories.value[0].id
  dialog.visible = true
}

function openEdit(row) {
  dialog.mode = 'edit'
  fillForm(row)
  editingActive.value = Math.max(0, (row.total || 0) - (row.available || 0))
  dialog.visible = true
}

async function submitForm() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload = { ...form }
    if (dialog.mode === 'create') {
      const created = await createBookApi(payload)
      ElMessage.success(`《${created.title}》已入库`)
      dialog.visible = false
      // 跳到最后一页，让新入库的图书立即可见
      page.value = Math.max(1, Math.ceil((total.value + 1) / pageSize.value))
      await load()
      await loadCategories()
    } else {
      const updated = await updateBookApi(form.id, payload)
      ElMessage.success(`《${updated.title}》信息已更新`)
      dialog.visible = false
      await load()
      if (drawer.visible) openDetail(updated.id, true)
    }
  } finally {
    saving.value = false
  }
}

/* ----------------------------- 删除 ----------------------------- */

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `确定要删除《${row.title}》吗？该图书的历史借阅记录将一并移除，此操作不可恢复。`,
      '删除图书',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  await deleteBookApi(row.id)
  ElMessage.success('图书已删除')
  await load()
  await loadCategories()
  appStore.loadReminders()
}

/* ----------------------------- 详情抽屉 ----------------------------- */

const drawer = reactive({ visible: false, loading: false })
const detail = ref(null)

async function openDetail(id, silent = false) {
  drawer.visible = true
  if (!silent) detail.value = null
  drawer.loading = true
  try {
    detail.value = await getBookApi(id)
  } catch {
    drawer.visible = false
  } finally {
    drawer.loading = false
  }
}

function borrowThis() {
  if (!detail.value) return
  drawer.visible = false
  router.push({ path: '/borrows', query: { action: 'borrow', bookId: detail.value.id } })
}

/* ----------------------------- 导出 CSV ----------------------------- */

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

async function exportCsv() {
  exporting.value = true
  try {
    const data = await getBooksApi({
      keyword: filters.keyword,
      categoryId: filters.categoryId || '',
      status: filters.status,
      sort: filters.sort,
      page: 1,
      pageSize: 9999
    })
    if (!data.list.length) {
      ElMessage.warning('当前筛选条件下没有可导出的图书')
      return
    }
    const header = ['书名', '作者', 'ISBN', '分类', '出版社', '出版年份', '定价(元)', '馆藏册数', '可借册数', '馆藏位置']
    const rows = data.list.map((b) =>
      [b.title, b.author, b.isbn, b.categoryName, b.publisher, b.publishYear, b.price.toFixed(2), b.total, b.available, b.location].map(csvCell).join(',')
    )
    const csv = `\uFEFF${[header.map(csvCell).join(','), ...rows].join('\r\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `图书清单_${todayStr().replace(/-/g, '')}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ElMessage.success(`已导出 ${data.list.length} 条图书数据`)
  } finally {
    exporting.value = false
  }
}

/* ----------------------------- 初始化 ----------------------------- */

onMounted(async () => {
  await Promise.all([loadCategories(), load()])
  // 支持从其他页面携带参数跳转：新增图书 / 查看详情 / 按热度排序
  const { action, bookId, sort } = route.query
  if (sort === 'popular') {
    filters.sort = 'popular'
    await load()
  }
  if (action === 'create') openCreate()
  if (bookId) openDetail(Number(bookId))
  if (action === 'create' || bookId) router.replace({ path: '/books' })
})
</script>

<style scoped>
.search-input {
  width: 270px;
}

.filter-select {
  width: 132px;
}

.sort-select {
  width: 158px;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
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
  max-width: 240px;
}

.book-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 240px;
}

.mono {
  font-family: 'JetBrains Mono', Consolas, 'Courier New', monospace;
  font-size: 12.5px;
  color: var(--ink-2);
  letter-spacing: 0.2px;
}

.cat-tag {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 9px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.stock-cell {
  min-width: 0;
}

.stock-num {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.stock-num b {
  font-size: 15px;
  font-weight: 800;
  color: var(--emerald);
}

.stock-num b.zero {
  color: var(--rose);
}

.stock-num span {
  font-size: 11.5px;
  color: var(--muted);
}

.stock-bar {
  margin-top: 6px;
  height: 4px;
  width: 88px;
  border-radius: 999px;
  background: #eef1f8;
  overflow: hidden;
}

.stock-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  opacity: 0.8;
}

.table-footer .hint b {
  color: var(--ink);
}

/* 表单 */
.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 0 16px;
}

.book-form :deep(.el-form-item) {
  margin-bottom: 16px;
}

.book-form :deep(.el-input-number .el-input__inner) {
  text-align: left;
}

.field-tip {
  margin-top: 5px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--amber);
}

.opt-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 7px;
}

/* 详情抽屉 */
.detail-wrap {
  min-height: 240px;
}

.detail-hero {
  display: flex;
  gap: 20px;
  align-items: center;
  padding: 20px;
  border-radius: 16px;
  border: 1px solid var(--line);
}

.detail-info {
  min-width: 0;
  flex: 1;
}

.detail-info h2 {
  margin-top: 10px;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--ink);
}

.detail-author {
  margin-top: 7px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-2);
}

.detail-pub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--muted);
}

.detail-tags {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.loc-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 7px;
  background: #f1f4fb;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 600;
}

.detail-actions {
  margin-top: 14px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 16px;
}

.detail-stats > div {
  padding: 13px 10px;
  border-radius: 12px;
  background: #f7f9fe;
  border: 1px solid var(--line-soft);
  text-align: center;
}

.detail-stats b {
  display: block;
  font-size: 21px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}

.detail-stats b.c-green { color: var(--emerald); }
.detail-stats b.c-amber { color: #d98a04; }
.detail-stats b.c-indigo { color: var(--brand); }

.detail-stats span {
  display: block;
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted);
}

.detail-section {
  margin-top: 22px;
}

.detail-section h4 {
  position: relative;
  padding-left: 11px;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 800;
  color: var(--ink);
}

.detail-section h4::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 14px;
  border-radius: 3px;
  background: var(--brand);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.info-grid > div {
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8f9fd;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.info-grid span {
  font-size: 11.5px;
  color: var(--muted);
}

.info-grid b {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.desc-text {
  font-size: 13px;
  line-height: 1.8;
  color: var(--ink-2);
}

.mini-records li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line-soft);
}

.mini-records li:last-child {
  border-bottom: none;
}

.rec-avatar {
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 9px;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 800;
  color: var(--brand);
  background: var(--brand-soft);
}

.rec-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.rec-main b {
  font-size: 13px;
  color: var(--ink);
}

.rec-main span {
  font-size: 11.5px;
  color: var(--muted);
}

@media (max-width: 720px) {
  .form-grid-2,
  .form-grid-3 {
    grid-template-columns: 1fr;
  }
  .search-input {
    width: 100%;
  }
  .detail-hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .detail-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>

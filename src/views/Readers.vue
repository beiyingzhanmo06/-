<template>
  <div class="readers-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">读者服务</div>
        <h1>读者管理</h1>
        <p class="desc">管理读者档案与借阅证状态，随时查看每位读者的在借图书与借阅历史。</p>
      </div>
      <div class="actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">新增读者</el-button>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="panel toolbar">
      <div class="toolbar-left">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索姓名、读者证号、手机或院系"
          :prefix-icon="Search"
          clearable
          class="search-input"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="filters.type" placeholder="全部类型" clearable class="filter-select" @change="handleSearch">
          <el-option label="学生" value="学生" />
          <el-option label="教师" value="教师" />
        </el-select>
        <el-select v-model="filters.status" placeholder="全部状态" clearable class="filter-select" @change="handleSearch">
          <el-option label="正常" value="active" />
          <el-option label="停用" value="disabled" />
        </el-select>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
      </div>
      <div class="type-chips">
        <span class="chip"><i style="background: #4f6ef7"></i>学生 {{ counts.student }}</span>
        <span class="chip"><i style="background: #8b5cf6"></i>教师 {{ counts.teacher }}</span>
        <span class="chip"><i style="background: #94a3b8"></i>停用 {{ counts.disabled }}</span>
      </div>
    </div>

    <!-- 列表 -->
    <div class="panel table-panel">
      <el-table v-loading="loading" :data="list" row-key="id" style="width: 100%">
        <el-table-column label="读者" min-width="190">
          <template #default="{ row }">
            <div class="reader-cell">
              <span class="reader-avatar" :style="{ background: avatarColor(row.id) }">{{ row.name.slice(0, 1) }}</span>
              <div class="reader-meta">
                <div class="reader-name">{{ row.name }}</div>
                <div class="reader-card mono">{{ row.cardNo }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="类型" width="86">
          <template #default="{ row }">
            <span class="type-tag" :class="row.type === '教师' ? 'teacher' : 'student'">{{ row.type }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="department" label="院系" min-width="170" show-overflow-tooltip />

        <el-table-column label="联系方式" min-width="175">
          <template #default="{ row }">
            <div class="contact">
              <span class="phone">{{ row.phone }}</span>
              <span class="email">{{ row.email || '未填写邮箱' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="借阅情况" width="160">
          <template #default="{ row }">
            <div class="borrow-stat">
              <span class="in-borrow">在借 <b>{{ row.activeCount }}</b> 册</span>
              <span class="total">累计 {{ row.totalCount }} 次</span>
              <span v-if="row.overdueCount > 0" class="overdue-flag">逾期 {{ row.overdueCount }} 册</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="86">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small" effect="light" round>
              {{ row.status === 'active' ? '正常' : '停用' }}
            </el-tag>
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
          <el-empty description="没有找到符合条件的读者">
            <el-button v-if="hasFilter" @click="resetFilters">清空筛选条件</el-button>
          </el-empty>
        </template>
      </el-table>

      <div class="table-footer">
        <span class="hint">共 <b>{{ total }}</b> 位读者，每位读者最多可同时借阅 {{ MAX_ACTIVE_PER_READER }} 册</span>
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

    <!-- 新增 / 编辑读者弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增读者' : '编辑读者档案'"
      width="620px"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <div class="form-grid-2">
          <el-form-item label="姓名" prop="name">
            <el-input v-model.trim="form.name" placeholder="请输入读者姓名" maxlength="20" />
          </el-form-item>
          <el-form-item label="性别" prop="gender">
            <el-radio-group v-model="form.gender">
              <el-radio-button value="男">男</el-radio-button>
              <el-radio-button value="女">女</el-radio-button>
            </el-radio-group>
          </el-form-item>
        </div>

        <div class="form-grid-2">
          <el-form-item label="读者类型" prop="type">
            <el-radio-group v-model="form.type">
              <el-radio-button value="学生">学生</el-radio-button>
              <el-radio-button value="教师">教师</el-radio-button>
            </el-radio-group>
            <div class="field-tip">{{ dialog.mode === 'create' ? '读者证号将自动生成（学生 R 开头 / 教师 T 开头）' : `证号：${form.cardNo}` }}</div>
          </el-form-item>
          <el-form-item label="借阅证状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio-button value="active">正常</el-radio-button>
              <el-radio-button value="disabled">停用</el-radio-button>
            </el-radio-group>
          </el-form-item>
        </div>

        <el-form-item label="所属院系" prop="department">
          <el-select v-model="form.department" filterable allow-create default-first-option placeholder="请选择或输入院系" style="width: 100%">
            <el-option v-for="d in DEPARTMENTS" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>

        <div class="form-grid-2">
          <el-form-item label="手机号码" prop="phone">
            <el-input v-model.trim="form.phone" placeholder="11 位手机号" maxlength="11" />
          </el-form-item>
          <el-form-item label="电子邮箱" prop="email">
            <el-input v-model.trim="form.email" placeholder="选填，如 name@stu.edu.cn" maxlength="50" />
          </el-form-item>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">{{ dialog.mode === 'create' ? '确认新增' : '保存修改' }}</el-button>
      </template>
    </el-dialog>

    <!-- 读者详情抽屉 -->
    <el-drawer v-model="drawer.visible" title="读者档案" size="560px" destroy-on-close>
      <div v-loading="drawer.loading" class="detail-wrap">
        <template v-if="detail">
          <div class="profile">
            <span class="profile-avatar" :style="{ background: avatarColor(detail.id) }">{{ detail.name.slice(0, 1) }}</span>
            <div class="profile-main">
              <div class="profile-name">
                {{ detail.name }}
                <span class="type-tag" :class="detail.type === '教师' ? 'teacher' : 'student'">{{ detail.type }}</span>
                <el-tag :type="detail.status === 'active' ? 'success' : 'info'" size="small" effect="light" round>
                  {{ detail.status === 'active' ? '借阅证正常' : '借阅证已停用' }}
                </el-tag>
              </div>
              <div class="profile-meta">
                <span class="mono">{{ detail.cardNo }}</span>
                <span class="dot-sep">·</span>
                <span>{{ detail.department }}</span>
              </div>
              <div class="profile-actions">
                <el-button
                  type="primary"
                  size="small"
                  :icon="Tickets"
                  :disabled="detail.status !== 'active' || detail.activeCount >= MAX_ACTIVE_PER_READER"
                  @click="borrowForReader"
                >办理借阅</el-button>
                <el-button size="small" :icon="EditPen" @click="openEdit(detail)">编辑档案</el-button>
              </div>
            </div>
          </div>

          <div class="detail-stats">
            <div><b class="c-indigo">{{ detail.activeCount }}</b><span>当前在借</span></div>
            <div><b class="c-amber">{{ Math.max(0, MAX_ACTIVE_PER_READER - detail.activeCount) }}</b><span>剩余可借</span></div>
            <div><b :class="detail.overdueCount > 0 ? 'c-rose' : 'c-green'">{{ detail.overdueCount }}</b><span>逾期未还</span></div>
            <div><b>{{ detail.totalCount }}</b><span>累计借阅</span></div>
          </div>

          <div class="detail-section">
            <h4>联系方式</h4>
            <div class="info-grid">
              <div><span>手机号码</span><b>{{ detail.phone }}</b></div>
              <div><span>电子邮箱</span><b>{{ detail.email || '未填写' }}</b></div>
              <div><span>性别</span><b>{{ detail.gender }}</b></div>
              <div><span>注册日期</span><b>{{ detail.createdAt }}</b></div>
            </div>
          </div>

          <div class="detail-section">
            <h4>当前在借（{{ detail.activeList.length }}）</h4>
            <ul v-if="detail.activeList.length" class="active-list">
              <li v-for="r in detail.activeList" :key="r.id">
                <BookCover :title="r.book?.title" :author="r.book?.author" :color="r.book?.color" size="sm" />
                <div class="rec-main">
                  <b>{{ r.book?.title }}</b>
                  <span>借于 {{ r.borrowDate }} · 应还 {{ r.dueDate }}</span>
                  <span v-if="r.status === 'overdue'" class="overdue-text">已逾期 {{ r.overdueDays }} 天，应缴罚金 ¥{{ r.fine.toFixed(2) }}</span>
                </div>
                <el-button
                  size="small"
                  :type="r.status === 'overdue' ? 'danger' : 'primary'"
                  plain
                  :loading="returningId === r.id"
                  @click="quickReturn(r)"
                >归还</el-button>
              </li>
            </ul>
            <p v-else class="empty-text">当前没有在借图书，可以去借阅管理为其办理借书。</p>
          </div>

          <div class="detail-section">
            <h4>借阅历史（{{ detail.totalCount }}）</h4>
            <ul v-if="detail.borrows.length" class="history-list">
              <li v-for="r in detail.borrows" :key="r.id">
                <span class="history-dot" :style="{ background: r.book?.color || '#4f6ef7' }"></span>
                <div class="rec-main">
                  <b>{{ r.book?.title }}</b>
                  <span>{{ r.borrowDate }} 借出 · {{ r.returnDate ? `${r.returnDate} 归还` : `应还 ${r.dueDate}` }}</span>
                </div>
                <el-tag :type="BORROW_STATUS[r.status].type" size="small" effect="light" round>{{ BORROW_STATUS[r.status].label }}</el-tag>
              </li>
            </ul>
            <p v-else class="empty-text">暂无借阅历史</p>
          </div>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, RefreshLeft, EditPen, Tickets } from '@element-plus/icons-vue'
import BookCover from '@/components/BookCover.vue'
import {
  getReadersApi,
  getReaderApi,
  createReaderApi,
  updateReaderApi,
  deleteReaderApi,
  returnBookApi
} from '@/api/library'
import { useAppStore } from '@/stores/app'
import { BORROW_STATUS, DEPARTMENTS, FINE_PER_DAY, MAX_ACTIVE_PER_READER } from '@/utils/dictionary'
import { todayStr } from '@/utils/date'

const router = useRouter()
const appStore = useAppStore()

const loading = ref(false)
const list = ref([])
const total = ref(0)
const counts = ref({ all: 0, student: 0, teacher: 0, disabled: 0 })
const page = ref(1)
const pageSize = ref(8)

const filters = reactive({ keyword: '', type: '', status: '' })
const hasFilter = computed(() => Boolean(filters.keyword || filters.type || filters.status))

const avatarPalette = ['#4f6ef7', '#e07a5f', '#0ea5a4', '#8b5cf6', '#d98a04', '#d9538f', '#2f9e6e', '#a8763e']
const avatarColor = (id) => avatarPalette[(Number(id) - 1) % avatarPalette.length]

/* ----------------------------- 列表 ----------------------------- */

async function load() {
  loading.value = true
  try {
    const data = await getReadersApi({
      keyword: filters.keyword,
      type: filters.type,
      status: filters.status,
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

function resetFilters() {
  filters.keyword = ''
  filters.type = ''
  filters.status = ''
  page.value = 1
  load()
}

/* ----------------------------- 表单 ----------------------------- */

const formRef = ref(null)
const saving = ref(false)
const dialog = reactive({ visible: false, mode: 'create' })
const emptyForm = () => ({
  id: null,
  cardNo: '',
  name: '',
  gender: '男',
  type: '学生',
  department: '',
  phone: '',
  email: '',
  status: 'active'
})
const form = reactive(emptyForm())

const rules = {
  name: [
    { required: true, message: '请输入读者姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度应为 2~20 个字符', trigger: 'blur' }
  ],
  department: [{ required: true, message: '请选择或输入所属院系', trigger: 'change' }],
  phone: [
    { required: true, message: '请输入手机号码', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的 11 位手机号码', trigger: 'blur' }
  ],
  email: [{ pattern: /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/, message: '邮箱格式不正确', trigger: 'blur' }]
}

function openCreate() {
  dialog.mode = 'create'
  Object.assign(form, emptyForm())
  dialog.visible = true
}

function openEdit(row) {
  dialog.mode = 'edit'
  Object.assign(form, {
    id: row.id,
    cardNo: row.cardNo,
    name: row.name,
    gender: row.gender || '男',
    type: row.type === '教师' ? '教师' : '学生',
    department: row.department || '',
    phone: row.phone || '',
    email: row.email || '',
    status: row.status === 'disabled' ? 'disabled' : 'active'
  })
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
    if (dialog.mode === 'create') {
      const created = await createReaderApi({ ...form })
      ElMessage.success(`读者 ${created.name} 已建档，证号 ${created.cardNo}`)
      dialog.visible = false
      // 跳到最后一页，让新读者立即可见
      page.value = Math.max(1, Math.ceil((total.value + 1) / pageSize.value))
      await load()
    } else {
      await updateReaderApi(form.id, { ...form })
      ElMessage.success('读者档案已更新')
      dialog.visible = false
      await load()
      if (drawer.visible && detail.value?.id === form.id) openDetail(form.id, true)
    }
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  if (row.activeCount > 0) {
    ElMessage.warning(`${row.name} 还有 ${row.activeCount} 册图书未归还，归还后才能删除`)
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定要删除读者「${row.name}」（${row.cardNo}）吗？其历史借阅记录将一并移除，此操作不可恢复。`,
      '删除读者',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  await deleteReaderApi(row.id)
  ElMessage.success('读者已删除')
  await load()
  appStore.loadReminders()
}

/* ----------------------------- 详情抽屉 ----------------------------- */

const drawer = reactive({ visible: false, loading: false })
const detail = ref(null)
const returningId = ref(null)

async function openDetail(id, silent = false) {
  drawer.visible = true
  if (!silent) detail.value = null
  drawer.loading = true
  try {
    detail.value = await getReaderApi(id)
  } catch {
    drawer.visible = false
  } finally {
    drawer.loading = false
  }
}

function borrowForReader() {
  if (!detail.value) return
  drawer.visible = false
  router.push({ path: '/borrows', query: { action: 'borrow', readerId: detail.value.id } })
}

async function quickReturn(r) {
  const today = todayStr()
  const overdue = r.status === 'overdue' ? r.overdueDays : 0
  try {
    await ElMessageBox.confirm(
      overdue > 0
        ? `《${r.book?.title}》已逾期 ${overdue} 天，归还时需收取罚金 ¥${r.fine.toFixed(2)}（${FINE_PER_DAY} 元/天），确认办理归还吗？`
        : `确认归还《${r.book?.title}》吗？归还后库存将自动加一。`,
      '办理归还',
      { type: overdue > 0 ? 'warning' : 'info', confirmButtonText: '确认归还', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  returningId.value = r.id
  try {
    const res = await returnBookApi(r.id)
    if (res.returnedFine > 0) {
      ElMessage.success(`归还成功，逾期 ${res.overdueDays} 天，已登记罚金 ¥${res.returnedFine.toFixed(2)}`)
    } else {
      ElMessage.success('归还成功，感谢按时还书')
    }
    await Promise.all([load(), openDetail(detail.value.id, true), appStore.loadReminders()])
  } finally {
    returningId.value = null
  }
}

onMounted(load)
</script>

<style scoped>
.search-input {
  width: 270px;
}

.filter-select {
  width: 124px;
}

.type-chips {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  background: #f4f6fc;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
}

.chip i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.reader-cell {
  display: flex;
  align-items: center;
  gap: 11px;
}

.reader-avatar {
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 11px;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 14px;
  font-weight: 800;
}

.reader-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.reader-card {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.mono {
  font-family: 'JetBrains Mono', Consolas, 'Courier New', monospace;
  letter-spacing: 0.2px;
}

.type-tag {
  display: inline-flex;
  align-items: center;
  height: 23px;
  padding: 0 9px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 700;
}

.type-tag.student {
  background: #eef1ff;
  color: #4f6ef7;
}

.type-tag.teacher {
  background: #f3edff;
  color: #7c4ddb;
}

.contact {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.phone {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
}

.email {
  font-size: 11.5px;
  color: var(--muted-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 165px;
}

.borrow-stat {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--muted);
}

.borrow-stat .in-borrow b {
  color: var(--brand);
  font-size: 13.5px;
  font-weight: 800;
}

.overdue-flag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 6px;
  border-radius: 6px;
  background: #fff1f1;
  color: #dc3c3c;
  font-size: 11px;
  font-weight: 700;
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

.field-tip {
  margin-top: 5px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted-2);
}

/* 详情 */
.detail-wrap {
  min-height: 240px;
}

.profile {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 18px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: linear-gradient(135deg, #f6f8ff, #ffffff 70%);
}

.profile-avatar {
  width: 60px;
  height: 60px;
  flex: none;
  border-radius: 17px;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 24px;
  font-weight: 800;
  box-shadow: 0 12px 22px -14px rgba(15, 23, 42, 0.5);
}

.profile-main {
  flex: 1;
  min-width: 0;
}

.profile-name {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
}

.profile-meta {
  margin-top: 7px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--muted);
}

.dot-sep {
  color: var(--muted-2);
}

.profile-actions {
  margin-top: 13px;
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
  padding: 13px 8px;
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

.detail-stats b.c-indigo { color: var(--brand); }
.detail-stats b.c-amber { color: #d98a04; }
.detail-stats b.c-green { color: var(--emerald); }
.detail-stats b.c-rose { color: var(--rose); }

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

.active-list li,
.history-list li {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line-soft);
}

.active-list li:last-child,
.history-list li:last-child {
  border-bottom: none;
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
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rec-main span {
  font-size: 11.5px;
  color: var(--muted);
}

.rec-main .overdue-text {
  color: #dc3c3c;
  font-weight: 700;
}

.history-list {
  max-height: 280px;
  overflow-y: auto;
  padding-right: 4px;
}

.history-dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
}

.empty-text {
  padding: 12px 0 4px;
  font-size: 12.5px;
  color: var(--muted-2);
}

@media (max-width: 720px) {
  .form-grid-2 {
    grid-template-columns: 1fr;
  }
  .search-input {
    width: 100%;
  }
  .detail-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .info-grid {
    grid-template-columns: 1fr;
  }
}
</style>

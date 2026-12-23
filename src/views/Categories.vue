<template>
  <div class="categories-page">
    <div class="page-head">
      <div>
        <div class="eyebrow">馆藏体系</div>
        <h1>分类管理</h1>
        <p class="desc">按学科与主题维护图书分类，清晰的分类体系能让读者更快找到想读的书。</p>
      </div>
      <div class="actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">新增分类</el-button>
      </div>
    </div>

    <!-- 概览条 -->
    <div class="panel overview-bar">
      <div class="ov-item">
        <span class="ov-icon" style="background: #eef1ff; color: #4f6ef7"><el-icon :size="18"><Collection /></el-icon></span>
        <div><b>{{ categories.length }}</b><span>个分类</span></div>
      </div>
      <div class="ov-item">
        <span class="ov-icon" style="background: #e6f7f6; color: #0ea5a4"><el-icon :size="18"><Reading /></el-icon></span>
        <div><b>{{ totals.titles }}</b><span>种图书</span></div>
      </div>
      <div class="ov-item">
        <span class="ov-icon" style="background: #fff4e0; color: #d98a04"><el-icon :size="18"><Files /></el-icon></span>
        <div><b>{{ totals.copies }}</b><span>册馆藏</span></div>
      </div>
      <div class="ov-item">
        <span class="ov-icon" style="background: #e8f9f2; color: #10b981"><el-icon :size="18"><CircleCheck /></el-icon></span>
        <div><b>{{ totals.available }}</b><span>册可借</span></div>
      </div>
    </div>

    <!-- 分类卡片 -->
    <div v-loading="loading" class="cat-grid">
      <article v-for="c in categories" :key="c.id" class="cat-card" :style="{ '--c': c.color }">
        <div class="card-top">
          <span class="cat-icon" :style="{ background: softColor(c.color, 0.13), color: c.color }">
            <el-icon :size="22"><component :is="categoryIcon(c.code)" /></el-icon>
          </span>
          <span class="code-chip" :style="{ background: softColor(c.color, 0.1), color: c.color }">{{ c.code }}</span>
        </div>

        <h3>{{ c.name }}</h3>
        <p class="cat-desc">{{ c.description || '暂无分类描述' }}</p>

        <div class="cat-stats">
          <div><b>{{ c.bookCount }}</b><span>种图书</span></div>
          <div><b>{{ c.copyCount }}</b><span>册馆藏</span></div>
          <div><b>{{ c.availableCount }}</b><span>册可借</span></div>
        </div>

        <div class="cat-bar">
          <span :style="{ width: `${c.copyCount ? Math.round((c.availableCount / c.copyCount) * 100) : 0}%`, background: c.color }"></span>
        </div>

        <div class="card-foot">
          <span class="foot-hint">可借率 {{ c.copyCount ? Math.round((c.availableCount / c.copyCount) * 100) : 0 }}%</span>
          <div class="foot-actions">
            <el-button link type="primary" size="small" :icon="EditPen" @click="openEdit(c)">编辑</el-button>
            <el-button link type="danger" size="small" :icon="Delete" @click="handleDelete(c)">删除</el-button>
          </div>
        </div>
      </article>

      <button v-if="!loading" class="cat-add" type="button" @click="openCreate">
        <span class="add-icon"><el-icon :size="20"><Plus /></el-icon></span>
        <strong>新增分类</strong>
        <em>为新的学科主题创建分类</em>
      </button>
    </div>

    <!-- 分类弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增分类' : '编辑分类'"
      width="520px"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <div class="preview-row">
          <span class="preview-tag" :style="{ background: softColor(form.color, 0.13), color: form.color }">
            <el-icon :size="16"><component :is="categoryIcon(form.code || 'NEW')" /></el-icon>
            {{ form.name || '分类名称预览' }}
          </span>
          <span class="preview-code" :style="{ background: softColor(form.color, 0.1), color: form.color }">{{ (form.code || 'CODE').toUpperCase() }}</span>
        </div>

        <div class="form-grid">
          <el-form-item label="分类名称" prop="name">
            <el-input v-model.trim="form.name" placeholder="例如：文学" maxlength="12" show-word-limit />
          </el-form-item>
          <el-form-item label="分类编码" prop="code">
            <el-input v-model.trim="form.code" placeholder="2~4 位字母，如 LIT" maxlength="4" @input="onCodeInput" />
          </el-form-item>
        </div>

        <el-form-item label="主题色" prop="color">
          <div class="swatch-row">
            <button
              v-for="color in CATEGORY_COLORS"
              :key="color"
              type="button"
              class="swatch"
              :class="{ active: form.color === color }"
              :style="{ background: color }"
              :aria-label="color"
              @click="form.color = color"
            >
              <el-icon v-if="form.color === color" :size="13"><Check /></el-icon>
            </button>
            <el-color-picker v-model="form.color" size="small" :predefine="CATEGORY_COLORS" />
          </div>
        </el-form-item>

        <el-form-item label="分类描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            maxlength="60"
            show-word-limit
            placeholder="简要说明该分类涵盖的图书主题"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">{{ dialog.mode === 'create' ? '确认新增' : '保存修改' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, EditPen, Delete, Check } from '@element-plus/icons-vue'
import {
  getCategoriesApi,
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi
} from '@/api/library'
import { CATEGORY_COLORS, categoryIcon, softColor } from '@/utils/dictionary'

const loading = ref(false)
const saving = ref(false)
const categories = ref([])

const totals = computed(() => ({
  titles: categories.value.reduce((s, c) => s + c.bookCount, 0),
  copies: categories.value.reduce((s, c) => s + c.copyCount, 0),
  available: categories.value.reduce((s, c) => s + c.availableCount, 0)
}))

async function load() {
  loading.value = true
  try {
    categories.value = await getCategoriesApi()
  } finally {
    loading.value = false
  }
}

/* ----------------------------- 表单 ----------------------------- */

const formRef = ref(null)
const dialog = reactive({ visible: false, mode: 'create' })
const form = reactive({ id: null, name: '', code: '', color: CATEGORY_COLORS[0], description: '' })

const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入分类编码', trigger: 'blur' },
    { pattern: /^[A-Za-z]{2,4}$/, message: '编码应为 2~4 位字母', trigger: 'blur' }
  ],
  color: [{ required: true, message: '请选择主题色', trigger: 'change' }]
}

function onCodeInput(value) {
  form.code = String(value || '').toUpperCase()
}

function openCreate() {
  dialog.mode = 'create'
  Object.assign(form, { id: null, name: '', code: '', color: CATEGORY_COLORS[categories.value.length % CATEGORY_COLORS.length], description: '' })
  dialog.visible = true
}

function openEdit(c) {
  dialog.mode = 'edit'
  Object.assign(form, { id: c.id, name: c.name, code: c.code, color: c.color, description: c.description || '' })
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
      await createCategoryApi({ ...form })
      ElMessage.success(`分类「${form.name}」已创建`)
    } else {
      await updateCategoryApi(form.id, { ...form })
      ElMessage.success('分类信息已更新')
    }
    dialog.visible = false
    await load()
  } finally {
    saving.value = false
  }
}

async function handleDelete(c) {
  if (c.bookCount > 0) {
    ElMessage.warning(`「${c.name}」分类下还有 ${c.bookCount} 种图书，请先在图书管理中调整这些图书的分类`)
    return
  }
  try {
    await ElMessageBox.confirm(`确定要删除分类「${c.name}」吗？删除后不可恢复。`, '删除分类', {
      type: 'warning',
      confirmButtonText: '确认删除',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  await deleteCategoryApi(c.id)
  ElMessage.success('分类已删除')
  await load()
}

onMounted(load)
</script>

<style scoped>
.overview-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding: 16px 20px;
  margin-bottom: 18px;
}

.ov-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ov-icon {
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  display: grid;
  place-items: center;
}

.ov-item div {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.ov-item b {
  font-size: 21px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: -0.4px;
}

.ov-item span {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.cat-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  min-height: 240px;
}

.cat-card {
  position: relative;
  overflow: hidden;
  padding: 20px 20px 14px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.cat-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: linear-gradient(90deg, var(--c), color-mix(in srgb, var(--c) 35%, #ffffff));
}

.cat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 20px 38px -22px rgba(15, 23, 42, 0.35);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cat-icon {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  display: grid;
  place-items: center;
}

.code-chip {
  padding: 4px 9px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 1px;
}

.cat-card h3 {
  margin-top: 14px;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
}

.cat-desc {
  margin-top: 7px;
  min-height: 40px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cat-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 15px;
  padding: 11px 8px;
  border-radius: 12px;
  background: #f8f9fd;
}

.cat-stats > div {
  text-align: center;
}

.cat-stats b {
  display: block;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}

.cat-stats span {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--muted);
}

.cat-bar {
  margin-top: 14px;
  height: 5px;
  border-radius: 999px;
  background: #eef1f8;
  overflow: hidden;
}

.cat-bar span {
  display: block;
  height: 100%;
  border-radius: 999px;
  opacity: 0.8;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 4px;
}

.foot-hint {
  font-size: 11.5px;
  color: var(--muted-2);
  font-weight: 600;
}

.foot-actions {
  display: flex;
  align-items: center;
}

.cat-add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 248px;
  padding: 22px;
  border-radius: 16px;
  border: 1.5px dashed #cbd5e8;
  background: rgba(255, 255, 255, 0.55);
  color: var(--muted);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}

.cat-add:hover {
  border-color: var(--brand);
  color: var(--brand);
  background: #f8faff;
}

.add-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: #eef1ff;
  color: var(--brand);
  margin-bottom: 4px;
}

.cat-add strong {
  font-size: 14px;
  font-weight: 700;
}

.cat-add em {
  font-style: normal;
  font-size: 12px;
  color: var(--muted-2);
}

/* 预览与表单 */
.preview-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px 14px;
  margin-bottom: 16px;
  border-radius: 12px;
  background: #f8f9fd;
  border: 1px dashed var(--line);
}

.preview-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 700;
}

.preview-code {
  padding: 4px 9px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 1px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.swatch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.swatch {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  border: 2px solid transparent;
  display: grid;
  place-items: center;
  color: #fff;
  cursor: pointer;
  padding: 0;
  transition: transform 0.15s, box-shadow 0.15s;
}

.swatch:hover {
  transform: translateY(-1px);
}

.swatch.active {
  box-shadow: 0 0 0 2px #fff, 0 0 0 4px #475569;
}

@media (max-width: 1200px) {
  .cat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .overview-bar {
    grid-template-columns: repeat(2, 1fr);
    gap: 16px 10px;
  }
  .cat-grid {
    grid-template-columns: 1fr;
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>

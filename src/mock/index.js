/**
 * Mock 服务：通过自定义 Axios Adapter 在浏览器端拦截 /api 请求，
 * 不依赖真实后端即可完整演示登录、图书、分类、读者与借还书业务。
 * 数据持久化见 ./db.js（localStorage）。
 */
import { loadDB, saveDB, resetDB } from './db'
import { addDays, diffDays, todayStr } from '@/utils/date'

export const RULES = {
  MAX_ACTIVE_PER_READER: 5,
  DEFAULT_BORROW_DAYS: 30,
  RENEW_DAYS: 15,
  MAX_RENEW: 1,
  FINE_PER_DAY: 0.5
}

class MockError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

const ok = (data) => ({ code: 0, message: 'ok', data: JSON.parse(JSON.stringify(data)) })
const fail = (message, status = 400) => {
  throw new MockError(message, status)
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function pageOf(list, page = 1, pageSize = 8) {
  const p = Math.max(1, Number(page) || 1)
  const size = Math.max(1, Number(pageSize) || 8)
  const start = (p - 1) * size
  return { list: list.slice(start, start + size), total: list.length, page: p, pageSize: size }
}

/* ----------------------------- 数据装饰 ----------------------------- */

function decorateBorrow(db, b, today = todayStr()) {
  const book = db.books.find((x) => x.id === b.bookId)
  const reader = db.readers.find((x) => x.id === b.readerId)
  const category = book ? db.categories.find((c) => c.id === book.categoryId) : null
  let status = b.status
  let overdueDays = 0
  if (b.status === 'borrowed') {
    overdueDays = Math.max(0, diffDays(today, b.dueDate))
    status = overdueDays > 0 ? 'overdue' : 'borrowed'
  }
  const fine = b.status === 'returned' ? b.fine || 0 : Number((overdueDays * RULES.FINE_PER_DAY).toFixed(2))
  return {
    ...b,
    status,
    overdueDays,
    fine,
    book: book
      ? { id: book.id, title: book.title, author: book.author, isbn: book.isbn, categoryId: book.categoryId, categoryName: category?.name || '未分类', color: category?.color || '#4f6ef7' }
      : null,
    reader: reader
      ? { id: reader.id, name: reader.name, cardNo: reader.cardNo, type: reader.type, department: reader.department, phone: reader.phone, status: reader.status }
      : null
  }
}

function bookStatus(book) {
  if (book.available <= 0) return 'out'
  if (book.available / book.total <= 0.34) return 'low'
  return 'normal'
}

function decorateBook(db, book) {
  const category = db.categories.find((c) => c.id === book.categoryId)
  return {
    ...book,
    status: bookStatus(book),
    categoryName: category?.name || '未分类',
    color: category?.color || '#4f6ef7'
  }
}

/* ----------------------------- 认证 ----------------------------- */

function login({ body }) {
  const db = loadDB()
  const username = String(body.username || '').trim()
  const password = String(body.password || '')
  const user = db.users.find((u) => u.username === username)
  if (!user || user.password !== password) fail('用户名或密码错误，请重试')
  const token = `mock-token-${user.id}-${Date.now()}`
  const { password: _pwd, ...profile } = user
  return ok({ token, user: profile })
}

function profile({ headers }) {
  const token = headers?.Authorization || headers?.authorization || ''
  const match = /mock-token-(\d+)/.exec(token)
  if (!match) fail('登录状态已失效，请重新登录', 401)
  const db = loadDB()
  const user = db.users.find((u) => u.id === Number(match[1]))
  if (!user) fail('用户不存在', 401)
  const { password: _pwd, ...safe } = user
  return ok({ user: safe })
}

/* ----------------------------- 仪表盘 ----------------------------- */

function remindersData(db, today = todayStr()) {
  let overdue = 0
  let dueSoon = 0
  let active = 0
  for (const b of db.borrows) {
    if (b.status !== 'borrowed') continue
    active++
    // 正数表示距离应还日期还有几天，负数表示已逾期几天
    const remain = diffDays(b.dueDate, today)
    if (remain < 0) overdue++
    else if (remain <= 3) dueSoon++
  }
  return { overdue, dueSoon, active }
}

function dashboard() {
  const db = loadDB()
  const today = todayStr()
  const borrows = db.borrows.map((b) => decorateBorrow(db, b, today))
  const active = borrows.filter((b) => b.status === 'borrowed' || b.status === 'overdue')
  const overdueList = borrows
    .filter((b) => b.status === 'overdue')
    .sort((a, b) => b.overdueDays - a.overdueDays)

  const overview = {
    titles: db.books.length,
    copies: db.books.reduce((s, b) => s + b.total, 0),
    availableCopies: db.books.reduce((s, b) => s + b.available, 0),
    readers: db.readers.length,
    activeReaders: db.readers.filter((r) => r.status === 'active').length,
    activeBorrows: active.length,
    overdueCount: overdueList.length,
    todayBorrows: borrows.filter((b) => b.borrowDate === today).length,
    todayReturns: borrows.filter((b) => b.returnDate === today).length,
    totalBorrows: borrows.length
  }

  // 近 7 日借阅 / 归还趋势
  const trend = []
  for (let offset = 6; offset >= 0; offset--) {
    const date = addDays(today, -offset)
    const [, m, d] = date.split('-')
    trend.push({
      date,
      label: `${Number(m)}/${Number(d)}`,
      borrow: borrows.filter((b) => b.borrowDate === date).length,
      return: borrows.filter((b) => b.returnDate === date).length
    })
  }

  // 分类馆藏分布
  const categoryStats = db.categories
    .map((c) => {
      const items = db.books.filter((b) => b.categoryId === c.id)
      return { name: c.name, code: c.code, color: c.color, value: items.reduce((s, b) => s + b.total, 0), titles: items.length }
    })
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)

  // 热门图书 Top 5
  const popularBooks = [...db.books]
    .sort((a, b) => b.borrowCount - a.borrowCount)
    .slice(0, 5)
    .map((b, index) => {
      const cat = db.categories.find((c) => c.id === b.categoryId)
      return {
        rank: index + 1,
        id: b.id,
        title: b.title,
        author: b.author,
        borrowCount: b.borrowCount,
        categoryName: cat?.name || '未分类',
        color: cat?.color || '#4f6ef7',
        available: b.available,
        total: b.total
      }
    })

  const recentBorrows = [...borrows]
    .sort((a, b) => (a.borrowDate === b.borrowDate ? b.id - a.id : a.borrowDate < b.borrowDate ? 1 : -1))
    .slice(0, 6)

  return ok({
    overview,
    trend,
    categoryStats,
    popularBooks,
    recentBorrows,
    overdueList: overdueList.slice(0, 5),
    reminders: remindersData(db, today)
  })
}

function reminders() {
  const db = loadDB()
  return ok(remindersData(db))
}

function resetSystem() {
  resetDB()
  return ok({ reset: true })
}

/* ----------------------------- 图书 ----------------------------- */

function listBooks({ params }) {
  const db = loadDB()
  const keyword = String(params.keyword || '').trim().toLowerCase()
  const categoryId = params.categoryId ? Number(params.categoryId) : null
  const status = params.status || ''
  let list = db.books.map((b) => decorateBook(db, b))
  if (keyword) {
    list = list.filter((b) =>
      [b.title, b.author, b.isbn, b.publisher].some((v) => String(v).toLowerCase().includes(keyword))
    )
  }
  if (categoryId) list = list.filter((b) => b.categoryId === categoryId)
  if (status) list = list.filter((b) => b.status === status)
  // 默认按馆藏编号排序；可按借阅热度排序
  if (params.sort === 'popular') list.sort((a, b) => b.borrowCount - a.borrowCount)
  else list.sort((a, b) => a.id - b.id)
  const paged = pageOf(list, params.page, params.pageSize || 8)
  return ok({ ...paged, summary: { titles: db.books.length, copies: db.books.reduce((s, b) => s + b.total, 0), available: db.books.reduce((s, b) => s + b.available, 0) } })
}

function validateBookPayload(db, body, id = null) {
  const title = String(body.title || '').trim()
  const author = String(body.author || '').trim()
  const isbn = String(body.isbn || '').trim()
  if (!title) fail('请输入书名')
  if (!author) fail('请输入作者')
  if (!/^(97[89])?\d{9}[\dXx]$/.test(isbn)) fail('ISBN 格式不正确，应为 10 位或 13 位数字')
  const dup = db.books.find((b) => b.isbn === isbn && b.id !== id)
  if (dup) fail(`ISBN 已被《${dup.title}》使用，请检查`)
  if (!body.categoryId || !db.categories.some((c) => c.id === Number(body.categoryId))) fail('请选择图书分类')
  const total = Number(body.total)
  if (!Number.isInteger(total) || total < 1 || total > 999) fail('馆藏册数应为 1~999 的整数')
  const price = Number(body.price)
  if (Number.isNaN(price) || price < 0) fail('请输入正确的定价')
  return {
    title,
    author,
    isbn,
    categoryId: Number(body.categoryId),
    publisher: String(body.publisher || '').trim() || '未知出版社',
    publishYear: body.publishYear ? Number(body.publishYear) : new Date().getFullYear(),
    price: Number(price.toFixed(2)),
    total,
    location: String(body.location || '').trim() || '待分配',
    description: String(body.description || '').trim()
  }
}

function createBook({ body }) {
  const db = loadDB()
  const data = validateBookPayload(db, body)
  const id = Math.max(0, ...db.books.map((b) => b.id)) + 1
  const book = { id, ...data, available: data.total, borrowCount: 0, createdAt: todayStr() }
  db.books.push(book)
  saveDB()
  return ok(decorateBook(db, book))
}

function updateBook({ params, body }) {
  const db = loadDB()
  const id = Number(params.id)
  const book = db.books.find((b) => b.id === id)
  if (!book) fail('图书不存在', 404)
  const data = validateBookPayload(db, body, id)
  const activeCount = db.borrows.filter((r) => r.bookId === id && r.status === 'borrowed').length
  if (data.total < activeCount) fail(`当前仍有 ${activeCount} 册在借，馆藏册数不能少于在借数量`)
  const diff = data.total - book.total
  Object.assign(book, data)
  book.available = Math.max(0, book.available + diff)
  saveDB()
  return ok(decorateBook(db, book))
}

function getBook({ params }) {
  const db = loadDB()
  const book = db.books.find((b) => b.id === Number(params.id))
  if (!book) fail('图书不存在', 404)
  const today = todayStr()
  const records = db.borrows
    .filter((r) => r.bookId === book.id)
    .map((r) => decorateBorrow(db, r, today))
    .sort((a, b) => (a.borrowDate === b.borrowDate ? b.id - a.id : a.borrowDate < b.borrowDate ? 1 : -1))
  return ok({
    ...decorateBook(db, book),
    activeCount: records.filter((r) => r.status !== 'returned').length,
    totalBorrowCount: records.length,
    recentBorrows: records.slice(0, 5)
  })
}

function deleteBook({ params }) {
  const db = loadDB()
  const id = Number(params.id)
  const book = db.books.find((b) => b.id === id)
  if (!book) fail('图书不存在', 404)
  const activeCount = db.borrows.filter((r) => r.bookId === id && r.status === 'borrowed').length
  if (activeCount > 0) fail(`《${book.title}》仍有 ${activeCount} 册在借，归还后才能删除`)
  db.books = db.books.filter((b) => b.id !== id)
  db.borrows = db.borrows.filter((r) => r.bookId !== id)
  saveDB()
  return ok({ id })
}

/* ----------------------------- 分类 ----------------------------- */

function categoryStatsList(db) {
  return db.categories
    .map((c) => {
      const items = db.books.filter((b) => b.categoryId === c.id)
      return {
        ...c,
        bookCount: items.length,
        copyCount: items.reduce((s, b) => s + b.total, 0),
        availableCount: items.reduce((s, b) => s + b.available, 0)
      }
    })
    .sort((a, b) => a.id - b.id)
}

function listCategories() {
  const db = loadDB()
  return ok(categoryStatsList(db))
}

function validateCategory(db, body, id = null) {
  const name = String(body.name || '').trim()
  const code = String(body.code || '').trim().toUpperCase()
  if (!name) fail('请输入分类名称')
  if (name.length > 12) fail('分类名称不超过 12 个字')
  if (!/^[A-Z]{2,4}$/.test(code)) fail('分类编码应为 2~4 位大写字母')
  if (db.categories.some((c) => c.name === name && c.id !== id)) fail('分类名称已存在')
  if (db.categories.some((c) => c.code === code && c.id !== id)) fail('分类编码已存在')
  const color = /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : '#4f6ef7'
  return { name, code, color, description: String(body.description || '').trim() }
}

function createCategory({ body }) {
  const db = loadDB()
  const data = validateCategory(db, body)
  const id = Math.max(0, ...db.categories.map((c) => c.id)) + 1
  const category = { id, ...data, createdAt: todayStr() }
  db.categories.push(category)
  saveDB()
  return ok(category)
}

function updateCategory({ params, body }) {
  const db = loadDB()
  const id = Number(params.id)
  const category = db.categories.find((c) => c.id === id)
  if (!category) fail('分类不存在', 404)
  Object.assign(category, validateCategory(db, body, id))
  saveDB()
  return ok(category)
}

function deleteCategory({ params }) {
  const db = loadDB()
  const id = Number(params.id)
  const category = db.categories.find((c) => c.id === id)
  if (!category) fail('分类不存在', 404)
  const count = db.books.filter((b) => b.categoryId === id).length
  if (count > 0) fail(`「${category.name}」分类下还有 ${count} 种图书，请先调整图书分类`)
  db.categories = db.categories.filter((c) => c.id !== id)
  saveDB()
  return ok({ id })
}

/* ----------------------------- 读者 ----------------------------- */

function readerStats(db, readerId, today = todayStr()) {
  const records = db.borrows.filter((b) => b.readerId === readerId)
  let activeCount = 0
  let overdueCount = 0
  for (const r of records) {
    if (r.status !== 'borrowed') continue
    activeCount++
    if (diffDays(today, r.dueDate) > 0) overdueCount++
  }
  return { activeCount, overdueCount, totalCount: records.length }
}

function listReaders({ params }) {
  const db = loadDB()
  const today = todayStr()
  const keyword = String(params.keyword || '').trim().toLowerCase()
  const type = params.type || ''
  const status = params.status || ''
  let list = db.readers.map((r) => ({
    ...r,
    ...readerStats(db, r.id, today),
    activeBorrows: db.borrows
      .filter((b) => b.readerId === r.id && b.status === 'borrowed')
      .map((b) => decorateBorrow(db, b, today))
      .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
  }))
  if (keyword) {
    list = list.filter((r) =>
      [r.name, r.cardNo, r.phone, r.department].some((v) => String(v).toLowerCase().includes(keyword))
    )
  }
  if (type) list = list.filter((r) => r.type === type)
  if (status) list = list.filter((r) => r.status === status)
  list.sort((a, b) => a.id - b.id)
  const paged = pageOf(list, params.page, params.pageSize || 8)
  const counts = {
    all: db.readers.length,
    student: db.readers.filter((r) => r.type === '学生').length,
    teacher: db.readers.filter((r) => r.type === '教师').length,
    disabled: db.readers.filter((r) => r.status === 'disabled').length
  }
  return ok({ ...paged, counts })
}

function validateReader(db, body, id = null) {
  const name = String(body.name || '').trim()
  if (!name) fail('请输入读者姓名')
  if (name.length < 2 || name.length > 20) fail('姓名长度应为 2~20 个字符')
  const phone = String(body.phone || '').trim()
  if (!/^1[3-9]\d{9}$/.test(phone)) fail('请输入正确的 11 位手机号码')
  if (db.readers.some((r) => r.phone === phone && r.id !== id)) fail('该手机号已被其他读者使用')
  const email = String(body.email || '').trim()
  if (email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(email)) fail('邮箱格式不正确')
  const type = body.type === '教师' ? '教师' : '学生'
  const status = body.status === 'disabled' ? 'disabled' : 'active'
  const gender = body.gender === '女' ? '女' : '男'
  return {
    name,
    gender,
    type,
    department: String(body.department || '').trim() || '未填写院系',
    phone,
    email,
    status
  }
}

function createReader({ body }) {
  const db = loadDB()
  const data = validateReader(db, body)
  const id = Math.max(0, ...db.readers.map((r) => r.id)) + 1
  const prefix = data.type === '教师' ? 'T' : 'R'
  const year = new Date().getFullYear()
  // 生成不重复的读者证号
  let seq = 1
  let cardNo = ''
  do {
    cardNo = `${prefix}${year}${String(seq).padStart(3, '0')}`
    seq++
  } while (db.readers.some((r) => r.cardNo === cardNo || r.phone === data.phone))
  const reader = { id, cardNo, ...data, createdAt: todayStr() }
  db.readers.push(reader)
  saveDB()
  return ok({ ...reader, ...readerStats(db, id) })
}

function updateReader({ params, body }) {
  const db = loadDB()
  const id = Number(params.id)
  const reader = db.readers.find((r) => r.id === id)
  if (!reader) fail('读者不存在', 404)
  Object.assign(reader, validateReader(db, body, id))
  saveDB()
  const today = todayStr()
  return ok({ ...reader, ...readerStats(db, id, today) })
}

function getReader({ params }) {
  const db = loadDB()
  const today = todayStr()
  const reader = db.readers.find((r) => r.id === Number(params.id))
  if (!reader) fail('读者不存在', 404)
  const borrows = db.borrows
    .filter((b) => b.readerId === reader.id)
    .map((b) => decorateBorrow(db, b, today))
    .sort((a, b) => (a.borrowDate === b.borrowDate ? b.id - a.id : a.borrowDate < b.borrowDate ? 1 : -1))
  return ok({
    ...reader,
    ...readerStats(db, reader.id, today),
    borrows,
    activeList: borrows.filter((b) => b.status !== 'returned')
  })
}

function deleteReader({ params }) {
  const db = loadDB()
  const id = Number(params.id)
  const reader = db.readers.find((r) => r.id === id)
  if (!reader) fail('读者不存在', 404)
  const active = db.borrows.filter((b) => b.readerId === id && b.status === 'borrowed').length
  if (active > 0) fail(`${reader.name} 还有 ${active} 本图书未归还，无法删除`)
  db.readers = db.readers.filter((r) => r.id !== id)
  db.borrows = db.borrows.filter((b) => b.readerId !== id)
  saveDB()
  return ok({ id })
}

/* ----------------------------- 借阅 ----------------------------- */

function listBorrows({ params }) {
  const db = loadDB()
  const today = todayStr()
  const keyword = String(params.keyword || '').trim().toLowerCase()
  const status = params.status || ''

  const all = db.borrows.map((b) => decorateBorrow(db, b, today))
  const counts = {
    all: all.length,
    borrowed: all.filter((b) => b.status === 'borrowed').length,
    overdue: all.filter((b) => b.status === 'overdue').length,
    returned: all.filter((b) => b.status === 'returned').length,
    todayBorrows: all.filter((b) => b.borrowDate === today).length,
    todayReturns: all.filter((b) => b.returnDate === today).length
  }

  let list = all
  if (keyword) {
    list = list.filter((b) =>
      [b.book?.title, b.reader?.name, b.reader?.cardNo].filter(Boolean).some((v) => String(v).toLowerCase().includes(keyword))
    )
  }
  if (status) list = list.filter((b) => b.status === status)
  list.sort((a, b) => (a.borrowDate === b.borrowDate ? b.id - a.id : a.borrowDate < b.borrowDate ? 1 : -1))
  const paged = pageOf(list, params.page, params.pageSize || 8)
  return ok({ ...paged, counts })
}

function borrowBook({ body }) {
  const db = loadDB()
  const today = todayStr()
  const readerId = Number(body.readerId)
  const bookId = Number(body.bookId)
  const days = Number(body.days) || RULES.DEFAULT_BORROW_DAYS

  const reader = db.readers.find((r) => r.id === readerId)
  if (!reader) fail('请选择借阅读者')
  if (reader.status !== 'active') fail(`${reader.name} 的借阅证已停用，无法办理借阅`)
  const book = db.books.find((b) => b.id === bookId)
  if (!book) fail('请选择要借阅的图书')
  if (book.available <= 0) fail(`《${book.title}》当前已全部借出，暂无可借库存`)

  const readerActive = db.borrows.filter((b) => b.readerId === readerId && b.status === 'borrowed')
  const overdue = readerActive.find((b) => diffDays(today, b.dueDate) > 0)
  if (overdue) fail(`${reader.name} 有逾期未还图书，请先归还后再借阅`)
  if (readerActive.length >= RULES.MAX_ACTIVE_PER_READER) {
    fail(`${reader.name} 当前在借 ${readerActive.length} 册，已达可借上限（${RULES.MAX_ACTIVE_PER_READER} 册）`)
  }
  if (readerActive.some((b) => b.bookId === bookId)) fail(`${reader.name} 已借阅《${book.title}》且尚未归还`)

  const record = {
    id: Math.max(0, ...db.borrows.map((b) => b.id)) + 1,
    bookId,
    readerId,
    borrowDate: today,
    dueDate: addDays(today, days),
    returnDate: null,
    status: 'borrowed',
    renewCount: 0,
    fine: 0
  }
  db.borrows.push(record)
  book.available = Math.max(0, book.available - 1)
  book.borrowCount += 1
  saveDB()
  return ok(decorateBorrow(db, record, today))
}

function returnBook({ params }) {
  const db = loadDB()
  const today = todayStr()
  const id = Number(params.id)
  const record = db.borrows.find((b) => b.id === id)
  if (!record) fail('借阅记录不存在', 404)
  if (record.status !== 'borrowed') fail('该借阅记录已归还，请勿重复操作')
  const overdueDays = Math.max(0, diffDays(today, record.dueDate))
  const fine = Number((overdueDays * RULES.FINE_PER_DAY).toFixed(2))
  record.status = 'returned'
  record.returnDate = today
  record.fine = fine
  const book = db.books.find((b) => b.id === record.bookId)
  if (book) book.available = Math.min(book.total, book.available + 1)
  saveDB()
  return ok({ ...decorateBorrow(db, record, today), returnedFine: fine, overdueDays })
}

function renewBook({ params }) {
  const db = loadDB()
  const today = todayStr()
  const id = Number(params.id)
  const record = db.borrows.find((b) => b.id === id)
  if (!record) fail('借阅记录不存在', 404)
  if (record.status !== 'borrowed') fail('已归还的图书不能续借')
  if (diffDays(today, record.dueDate) > 0) fail('图书已逾期，请先办理归还，不能续借')
  if (record.renewCount >= RULES.MAX_RENEW) fail(`每本图书仅可续借 ${RULES.MAX_RENEW} 次`)
  record.dueDate = addDays(record.dueDate, RULES.RENEW_DAYS)
  record.renewCount += 1
  saveDB()
  return ok(decorateBorrow(db, record, today))
}

/* ----------------------------- 路由表 ----------------------------- */

const routes = [
  ['POST', /^\/auth\/login$/, login, true],
  ['GET', /^\/auth\/profile$/, profile],
  ['GET', /^\/dashboard$/, dashboard],
  ['GET', /^\/system\/reminders$/, reminders],
  ['POST', /^\/system\/reset$/, resetSystem],
  ['GET', /^\/books$/, listBooks],
  ['POST', /^\/books$/, createBook],
  ['GET', /^\/books\/(\d+)$/, getBook],
  ['PUT', /^\/books\/(\d+)$/, updateBook],
  ['DELETE', /^\/books\/(\d+)$/, deleteBook],
  ['GET', /^\/categories$/, listCategories],
  ['POST', /^\/categories$/, createCategory],
  ['PUT', /^\/categories\/(\d+)$/, updateCategory],
  ['DELETE', /^\/categories\/(\d+)$/, deleteCategory],
  ['GET', /^\/readers$/, listReaders],
  ['POST', /^\/readers$/, createReader],
  ['GET', /^\/readers\/(\d+)$/, getReader],
  ['PUT', /^\/readers\/(\d+)$/, updateReader],
  ['DELETE', /^\/readers\/(\d+)$/, deleteReader],
  ['GET', /^\/borrows$/, listBorrows],
  ['POST', /^\/borrows$/, borrowBook],
  ['POST', /^\/borrows\/(\d+)\/return$/, returnBook],
  ['POST', /^\/borrows\/(\d+)\/renew$/, renewBook]
]

function parseBody(data) {
  if (!data) return {}
  if (typeof data === 'string') {
    try {
      return JSON.parse(data)
    } catch {
      return {}
    }
  }
  return data
}

/** 将 Mock 处理逻辑挂载到 Axios 实例上 */
export function setupMock(instance) {
  instance.defaults.adapter = async (config) => {
    await delay(120 + Math.random() * 180)
    const method = (config.method || 'get').toUpperCase()
    const url = (config.url || '').split('?')[0]
    const headers = config.headers || {}
    const isPublic = routes.some(([m, re, , pub]) => m === method && re.test(url) && pub)
    try {
      if (!isPublic && !headers.Authorization && !headers.authorization) {
        throw new MockError('登录状态已失效，请重新登录', 401)
      }
      for (const [m, re, handler] of routes) {
        if (m !== method) continue
        const match = re.exec(url)
        if (!match) continue
        const params = { ...(config.params || {}), ...(match[1] ? { id: match[1] } : {}) }
        const result = handler({ params, body: parseBody(config.data), headers })
        return {
          data: result,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: {}
        }
      }
      throw new MockError(`接口不存在：${method} ${url}`, 404)
    } catch (err) {
      const status = err instanceof MockError ? err.status : 500
      const message = err instanceof MockError ? err.message : '服务器开小差了，请稍后重试'
      if (!(err instanceof MockError)) console.error('[mock] handler error', err)
      return Promise.reject({
        isMockError: true,
        message,
        config,
        response: {
          status,
          statusText: status === 401 ? 'Unauthorized' : 'Error',
          headers: {},
          config,
          data: { code: status, message, data: null }
        }
      })
    }
  }
}

/**
 * 模拟数据层：在浏览器本地生成一套完整的图书馆业务数据，
 * 并通过 localStorage 持久化，刷新页面数据不丢失。
 * 首次访问时以「今天」为基准动态生成借阅记录，保证演示数据始终新鲜。
 */
import { addDays, formatDate, todayStr } from '@/utils/date'

const STORAGE_KEY = 'booknest_db_v1'

/** 可复现的伪随机数（保证每次重置得到一致的演示数据） */
function mulberry32(seed) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATEGORY_SEED = [
  { name: '文学', code: 'LIT', color: '#e07a5f', description: '小说、散文、诗歌与科幻文学，涵养性情的文学角落。' },
  { name: '计算机', code: 'CS', color: '#4f6ef7', description: '编程语言、前端开发、算法与软件工程等技术类图书。' },
  { name: '历史', code: 'HIS', color: '#a8763e', description: '通史、断代史与历史人物，读史使人明智。' },
  { name: '哲学', code: 'PHI', color: '#8b5cf6', description: '中西哲学经典与思想史，追问世界的本质。' },
  { name: '科学', code: 'SCI', color: '#0ea5a4', description: '物理、天文与自然科学普及读物，探索万物之理。' },
  { name: '经济管理', code: 'ECO', color: '#b7791f', description: '经济学原理、管理学与商业思维。' },
  { name: '艺术', code: 'ART', color: '#d9538f', description: '艺术史、设计美学与创意表达。' },
  { name: '教育', code: 'EDU', color: '#2f9e6e', description: '教育理论、教学方法与家庭教育。' }
]

const BOOK_SEED = [
  // 文学
  { title: '活着', author: '余华', isbn: '9787506365437', cat: 'LIT', publisher: '作家出版社', publishYear: 2012, price: 28, total: 6, location: '文学区 A1-01', description: '讲述了农村人福贵悲惨的人生遭遇，在苦难中展现生命的韧性与尊严。' },
  { title: '百年孤独', author: '[哥伦比亚] 加西亚·马尔克斯', isbn: '9787544253994', cat: 'LIT', publisher: '南海出版公司', publishYear: 2011, price: 39.5, total: 5, location: '文学区 A1-02', description: '魔幻现实主义文学代表作，描写布恩迪亚家族七代人的传奇故事。' },
  { title: '围城', author: '钱钟书', isbn: '9787020024759', cat: 'LIT', publisher: '人民文学出版社', publishYear: 1991, price: 19, total: 4, location: '文学区 A1-03', description: '以幽默讽刺的笔调描绘抗战初期知识分子的群像，“城外的人想冲进去”。' },
  { title: '平凡的世界', author: '路遥', isbn: '9787530216781', cat: 'LIT', publisher: '北京十月文艺出版社', publishYear: 2017, price: 108, total: 5, location: '文学区 A1-04', description: '全景式表现中国当代城乡社会生活的长篇小说，激励了一代又一代青年。' },
  { title: '三体', author: '刘慈欣', isbn: '9787536692930', cat: 'LIT', publisher: '重庆出版社', publishYear: 2008, price: 23, total: 6, location: '文学区 A2-01', description: '中国科幻文学的里程碑之作，讲述人类文明与三体文明的信息交流与博弈。' },
  // 计算机
  { title: 'JavaScript高级程序设计（第4版）', author: '马特·弗里斯比', isbn: '9787115545381', cat: 'CS', publisher: '人民邮电出版社', publishYear: 2020, price: 129, total: 6, location: '计算机区 B1-01', description: '前端开发经典“红宝书”，全面深入地讲解 JavaScript 语言核心与浏览器 API。' },
  { title: 'Vue.js设计与实现', author: '霍春阳', isbn: '9787115583864', cat: 'CS', publisher: '人民邮电出版社', publishYear: 2022, price: 89, total: 5, location: '计算机区 B1-02', description: '深入剖析 Vue.js 3 的设计思路与实现原理，涵盖响应式系统、渲染器与编译器。' },
  { title: '深入浅出Node.js', author: '朴灵', isbn: '9787115335500', cat: 'CS', publisher: '人民邮电出版社', publishYear: 2013, price: 69, total: 4, location: '计算机区 B1-03', description: '从事件循环、异步 I/O 到模块机制，系统讲解 Node.js 的底层运行原理。' },
  { title: '算法导论（第3版）', author: '托马斯·科尔曼', isbn: '9787111407010', cat: 'CS', publisher: '机械工业出版社', publishYear: 2013, price: 128, total: 4, location: '计算机区 B1-04', description: '算法领域的权威教材，覆盖排序、图算法、动态规划与 NP 完全性等核心内容。' },
  { title: '代码整洁之道', author: '罗伯特·C·马丁', isbn: '9787115216878', cat: 'CS', publisher: '人民邮电出版社', publishYear: 2010, price: 59, total: 5, location: '计算机区 B1-05', description: '讲述编写可读、可维护代码的原则与实践，是软件工程师的必读之书。' },
  // 历史
  { title: '明朝那些事儿（全集）', author: '当年明月', isbn: '9787213048252', cat: 'HIS', publisher: '浙江人民出版社', publishYear: 2011, price: 198, total: 5, location: '历史区 C1-01', description: '以通俗幽默的笔法讲述明代三百年历史，让历史变得好看又耐读。' },
  { title: '万历十五年', author: '黄仁宇', isbn: '9787108009821', cat: 'HIS', publisher: '生活·读书·新知三联书店', publishYear: 1997, price: 18, total: 4, location: '历史区 C1-02', description: '从万历十五年的平凡一年切入，剖析明代政治、经济与文化的深层结构。' },
  { title: '人类简史', author: '[以色列] 尤瓦尔·赫拉利', isbn: '9787508647357', cat: 'HIS', publisher: '中信出版社', publishYear: 2014, price: 68, total: 5, location: '历史区 C1-03', description: '从认知革命到科学革命，用宏大的视角重新讲述智人如何塑造今日世界。' },
  { title: '枪炮、病菌与钢铁', author: '[美] 贾雷德·戴蒙德', isbn: '9787532771782', cat: 'HIS', publisher: '上海译文出版社', publishYear: 2016, price: 78, total: 3, location: '历史区 C1-04', description: '探讨人类社会命运差异的地理与生态根源，普利策奖获奖作品。' },
  // 哲学
  { title: '苏菲的世界', author: '[挪威] 乔斯坦·贾德', isbn: '9787506380263', cat: 'PHI', publisher: '作家出版社', publishYear: 2007, price: 38, total: 4, location: '哲学区 D1-01', description: '以小说形式串联西方哲学史，是一部风靡世界的哲学启蒙读物。' },
  { title: '中国哲学简史', author: '冯友兰', isbn: '9787301292348', cat: 'PHI', publisher: '北京大学出版社', publishYear: 2018, price: 49, total: 4, location: '哲学区 D1-02', description: '用现代语言梳理中国哲学的发展脉络，是了解中国思想的经典入门书。' },
  { title: '理想国', author: '[古希腊] 柏拉图', isbn: '9787100079921', cat: 'PHI', publisher: '商务印书馆', publishYear: 2011, price: 32, total: 3, location: '哲学区 D1-03', description: '以对话体探讨正义、城邦与教育，西方政治哲学的奠基之作。' },
  // 科学
  { title: '时间简史', author: '[英] 史蒂芬·霍金', isbn: '9787535732309', cat: 'SCI', publisher: '湖南科学技术出版社', publishYear: 2010, price: 45, total: 4, location: '科学区 E1-01', description: '从大爆炸到黑洞，用通俗的语言讲述宇宙的起源与命运。' },
  { title: '万物简史', author: '[美] 比尔·布莱森', isbn: '9787544845592', cat: 'SCI', publisher: '接力出版社', publishYear: 2005, price: 58, total: 3, location: '科学区 E1-02', description: '一本幽默风趣的科学旅行指南，讲述从宇宙诞生到人类文明的科学发现史。' },
  { title: '上帝掷骰子吗：量子物理史话', author: '曹天元', isbn: '9787550207404', cat: 'SCI', publisher: '北京联合出版公司', publishYear: 2013, price: 49.8, total: 4, location: '科学区 E1-03', description: '以史话形式讲述量子力学百年发展历程，兼具趣味性与专业性。' },
  // 经济管理
  { title: '经济学原理（第7版）', author: '[美] 曼昆', isbn: '9787301259655', cat: 'ECO', publisher: '北京大学出版社', publishYear: 2015, price: 128, total: 4, location: '经管区 F1-01', description: '广受欢迎的经济学入门教材，以十大原理贯穿微观与宏观经济学。' },
  { title: '原则', author: '[美] 瑞·达利欧', isbn: '9787508684031', cat: 'ECO', publisher: '中信出版社', publishYear: 2018, price: 98, total: 5, location: '经管区 F1-02', description: '桥水基金创始人总结的生活与工作原则，探讨如何做出更好的决策。' },
  { title: '从0到1', author: '[美] 彼得·蒂尔', isbn: '9787508649719', cat: 'ECO', publisher: '中信出版社', publishYear: 2015, price: 45, total: 3, location: '经管区 F1-03', description: '关于创新与创业的思考，强调创造新事物而非复制已有模式。' },
  // 艺术
  { title: '艺术的故事', author: '[英] 贡布里希', isbn: '9787563346848', cat: 'ART', publisher: '广西师范大学出版社', publishYear: 2008, price: 280, total: 3, location: '艺术区 G1-01', description: '从史前洞穴壁画到现代艺术，最负盛名的艺术史入门经典。' },
  { title: '设计中的设计', author: '[日] 原研哉', isbn: '9787563359398', cat: 'ART', publisher: '广西师范大学出版社', publishYear: 2006, price: 58, total: 3, location: '艺术区 G1-02', description: '无印良品艺术总监对设计本质的思考，重新审视日常之物。' },
  // 教育
  { title: '给教师的建议', author: '[苏] 苏霍姆林斯基', isbn: '9787515351470', cat: 'EDU', publisher: '中国青年出版社', publishYear: 2017, price: 39, total: 3, location: '教育区 H1-01', description: '汇集教育家给一线教师的百条建议，深入浅出地讨论教育教学方法。' },
  { title: '正面管教', author: '[美] 简·尼尔森', isbn: '9787550263417', cat: 'EDU', publisher: '北京联合出版公司', publishYear: 2016, price: 42, total: 3, location: '教育区 H1-02', description: '一种既不惩罚也不娇纵的养育方法，帮助孩子培养自律与责任感。' }
]

const READER_SEED = [
  { cardNo: 'R2024001', name: '陈思远', gender: '男', type: '学生', department: '数学与系统科学学院', phone: '13800010001', email: 'chensiyuan@stu.edu.cn' },
  { cardNo: 'R2024002', name: '林知夏', gender: '女', type: '学生', department: '计算机学院', phone: '13800010002', email: 'linzhixia@stu.edu.cn' },
  { cardNo: 'R2024003', name: '苏晚晴', gender: '女', type: '学生', department: '文学院', phone: '13800010003', email: 'suwanqing@stu.edu.cn' },
  { cardNo: 'R2024004', name: '周予安', gender: '男', type: '学生', department: '历史学院', phone: '13800010004', email: 'zhouyuan@stu.edu.cn' },
  { cardNo: 'R2024005', name: '许明哲', gender: '男', type: '学生', department: '经济管理学院', phone: '13800010005', email: 'xumingzhe@stu.edu.cn' },
  { cardNo: 'R2024006', name: '沈星遥', gender: '女', type: '学生', department: '外国语学院', phone: '13800010006', email: 'shenxingyao@stu.edu.cn' },
  { cardNo: 'R2024007', name: '顾清和', gender: '男', type: '学生', department: '物理与电子工程学院', phone: '13800010007', email: 'guqinghe@stu.edu.cn' },
  { cardNo: 'R2024008', name: '江月白', gender: '女', type: '学生', department: '美术学院', phone: '13800010008', email: 'jiangyuebai@stu.edu.cn' },
  { cardNo: 'R2024009', name: '何雨桐', gender: '女', type: '学生', department: '教育学院', phone: '13800010009', email: 'heyutong@stu.edu.cn', status: 'disabled' },
  { cardNo: 'T2023001', name: '王立群', gender: '男', type: '教师', department: '数学与系统科学学院', phone: '13900020001', email: 'wangliqun@edu.cn' },
  { cardNo: 'T2023002', name: '李静姝', gender: '女', type: '教师', department: '文学院', phone: '13900020002', email: 'lijingshu@edu.cn' },
  { cardNo: 'T2023003', name: '赵行知', gender: '男', type: '教师', department: '计算机学院', phone: '13900020003', email: 'zhaoxingzhi@edu.cn' }
]

/** 生成全套演示数据 */
export function createSeed() {
  const rand = mulberry32(20261109)
  const today = todayStr()
  const int = (min, max) => Math.floor(rand() * (max - min + 1)) + min
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]

  const categories = CATEGORY_SEED.map((c, i) => ({
    id: i + 1,
    ...c,
    createdAt: addDays(today, -180 + i * 3)
  }))
  const catIdByCode = Object.fromEntries(categories.map((c) => [c.code, c.id]))

  const books = BOOK_SEED.map((b, i) => ({
    id: i + 1,
    title: b.title,
    author: b.author,
    isbn: b.isbn,
    categoryId: catIdByCode[b.cat],
    publisher: b.publisher,
    publishYear: b.publishYear,
    price: b.price,
    total: b.total,
    available: b.total,
    location: b.location,
    description: b.description,
    borrowCount: 6 + Math.floor(rand() * 42),
    createdAt: addDays(today, -150 + i * 4)
  }))

  const readers = READER_SEED.map((r, i) => ({
    id: i + 1,
    ...r,
    status: r.status || 'active',
    createdAt: addDays(today, -140 + i * 6)
  }))

  const borrows = []
  let nextId = 1
  const activeByBook = new Map()
  const activeByReader = new Map()
  const activeOf = (map, id) => map.get(id) || 0
  const inc = (map, id) => map.set(id, activeOf(map, id) + 1)

  function addBorrow(book, reader, borrowDate, { returned = false, returnDate = null, renewCount = 0, fine = 0 } = {}) {
    borrows.push({
      id: nextId++,
      bookId: book.id,
      readerId: reader.id,
      borrowDate,
      dueDate: addDays(borrowDate, 30),
      returnDate,
      status: returned ? 'returned' : 'borrowed',
      renewCount,
      fine
    })
    if (!returned) {
      inc(activeByBook, book.id)
      inc(activeByReader, reader.id)
    }
  }

  const activeReaders = readers.filter((r) => r.status === 'active')
  const canBorrowBook = (b) => activeOf(activeByBook, b.id) < Math.min(b.total - 1, 3)
  const canBorrowReader = (r) => r.status === 'active' && activeOf(activeByReader, r.id) < 4
  const pickBook = (excludeReaderId) => {
    const pool = books.filter((b) => canBorrowBook(b))
    return pool[Math.floor(rand() * pool.length)]
  }
  const pickReader = () => {
    const pool = activeReaders.filter((r) => canBorrowReader(r))
    return pool[Math.floor(rand() * pool.length)]
  }

  // 1）历史已归还记录（两条以外的更早数据，用于充实累计借阅）
  for (let i = 0; i < 34; i++) {
    const book = pickBook()
    const reader = pickReader()
    // 保证每本书/每位读者都有一定的历史借阅量
    const book2 = books[i % books.length]
    const reader2 = activeReaders[i % activeReaders.length]
    const b = i % 3 === 0 ? book2 : book
    const r = i % 3 === 0 ? reader2 : reader
    const borrowDate = addDays(today, -int(38, 160))
    const kept = int(4, 22)
    const returnDate = addDays(borrowDate, kept)
    if (returnDate < today) {
      addBorrow(b, r, borrowDate, { returned: true, returnDate, renewCount: rand() > 0.8 ? 1 : 0 })
    }
  }

  // 2）近 7 天动态：每天 2~3 条借出，其中部分已归还，用于趋势图
  for (let offset = 6; offset >= 0; offset--) {
    const day = addDays(today, -offset)
    const count = int(2, 3)
    for (let k = 0; k < count; k++) {
      const book = pickBook()
      const reader = pickReader()
      if (!book || !reader) continue
      const willReturn = offset > 0 && rand() < 0.55
      if (willReturn) {
        const returnDate = addDays(day, offset === 0 ? 0 : int(0, offset))
        addBorrow(book, reader, day, { returned: true, returnDate })
      } else {
        addBorrow(book, reader, day)
      }
    }
  }

  // 3）当前在借且未到期（8~24 天前借出）
  for (let i = 0; i < 5; i++) {
    const book = pickBook()
    const reader = pickReader()
    if (!book || !reader) continue
    addBorrow(book, reader, addDays(today, -int(8, 24)))
  }

  // 3.5）即将到期提醒：2 条 27~28 天前借出，3 天内到期
  for (let i = 0; i < 2; i++) {
    const book = pickBook()
    const reader = pickReader()
    if (!book || !reader) continue
    addBorrow(book, reader, addDays(today, -(27 + i)))
  }

  // 4）逾期未还记录：4 条，借出 35~45 天前，应还日期已过
  const overdueReaders = activeReaders.slice(0, 4)
  for (let i = 0; i < 4; i++) {
    const book = pickBook()
    const reader = overdueReaders[i]
    if (!book || !reader || !canBorrowReader(reader)) continue
    const borrowDate = addDays(today, -int(35, 45))
    addBorrow(book, reader, borrowDate)
  }

  // 根据在借数量计算可借库存
  for (const book of books) {
    book.available = Math.max(0, book.total - activeOf(activeByBook, book.id))
  }

  return {
    version: 1,
    categories,
    books,
    readers,
    borrows,
    counters: {
      book: books.length,
      reader: readers.length,
      category: categories.length,
      // 读者证号流水（按年份+类型生成）
      readerSeq: 10
    },
    users: [
      { id: 1, username: 'admin', password: '123456', name: '林晓岚', role: '图书管理员', email: 'admin@booknest.cn' }
    ]
  }
}

let cache = null

export function loadDB() {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.version === 1 && Array.isArray(parsed.books)) {
        cache = parsed
        return cache
      }
    }
  } catch (e) {
    console.warn('[mock] 本地数据解析失败，将重新生成演示数据', e)
  }
  cache = createSeed()
  saveDB()
  return cache
}

export function saveDB() {
  if (!cache) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch (e) {
    console.warn('[mock] 本地数据保存失败', e)
  }
}

export function resetDB() {
  cache = createSeed()
  saveDB()
  return cache
}

export function formatNow() {
  const d = new Date()
  return `${formatDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

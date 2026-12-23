/** 业务字典与展示映射 */

export const CATEGORY_ICONS = {
  LIT: 'Reading',
  CS: 'Monitor',
  HIS: 'Clock',
  PHI: 'Compass',
  SCI: 'DataAnalysis',
  ECO: 'TrendCharts',
  ART: 'Brush',
  EDU: 'School'
}

export const categoryIcon = (code) => CATEGORY_ICONS[code] || 'Collection'

export const CATEGORY_COLORS = [
  '#4f6ef7',
  '#e07a5f',
  '#0ea5a4',
  '#8b5cf6',
  '#b7791f',
  '#d9538f',
  '#2f9e6e',
  '#a8763e',
  '#64748b'
]

export const BORROW_DAYS_OPTIONS = [15, 30, 60]

export const MAX_ACTIVE_PER_READER = 5
export const FINE_PER_DAY = 0.5
export const RENEW_DAYS = 15
export const MAX_RENEW = 1

export const BOOK_STATUS = {
  normal: { label: '在馆可借', type: 'success' },
  low: { label: '库存紧张', type: 'warning' },
  out: { label: '已借完', type: 'danger' }
}

export const BORROW_STATUS = {
  borrowed: { label: '借阅中', type: 'primary' },
  overdue: { label: '已逾期', type: 'danger' },
  returned: { label: '已归还', type: 'info' }
}

export const READER_TYPES = ['学生', '教师']

export const DEPARTMENTS = [
  '数学与系统科学学院',
  '计算机学院',
  '文学院',
  '历史学院',
  '经济管理学院',
  '外国语学院',
  '物理与电子工程学院',
  '美术学院',
  '教育学院'
]

/** 根据分类颜色生成柔和的浅色背景（用于标签、图标底色） */
export function softColor(hex, alpha = 0.12) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return 'rgba(79, 110, 247, 0.12)'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

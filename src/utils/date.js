/** 日期工具：全部使用本地时区的 YYYY-MM-DD 字符串，避免时区偏移问题 */

export function pad(n) {
  return String(n).padStart(2, '0')
}

export function formatDate(date) {
  const d = date instanceof Date ? date : new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayStr() {
  return formatDate(new Date())
}

/** 在日期字符串上增加天数 */
export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`)
  d.setDate(d.getDate() + days)
  return formatDate(d)
}

/** 计算 a - b 的天数差（a 晚于 b 为正） */
export function diffDays(a, b) {
  const da = new Date(`${a}T00:00:00`)
  const db = new Date(`${b}T00:00:00`)
  return Math.round((da.getTime() - db.getTime()) / 86400000)
}

/** 2026-12-23 -> 12月23日 */
export function formatShortCn(dateStr) {
  if (!dateStr) return '—'
  const [, m, d] = dateStr.split('-')
  return `${Number(m)}月${Number(d)}日`
}

/** 2026-12-23 -> 2026年12月23日 星期三 */
export function formatFullCn(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`)
  const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${week}`
}

/** 相对今天的人性化描述 */
export function relativeDay(dateStr) {
  const gap = diffDays(dateStr, todayStr())
  if (gap === 0) return '今天'
  if (gap === 1) return '昨天'
  if (gap === -1) return '明天'
  if (gap > 1) return `${gap} 天前`
  return `${-gap} 天后`
}

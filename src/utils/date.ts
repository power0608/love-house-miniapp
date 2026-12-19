// ============================================
// 日期工具函数
// ============================================

/** 格式化为 YYYY-MM-DD（本地时区） */
export function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 今天的日期字符串 */
export function getToday(): string {
  return formatDate(new Date())
}

/** 获取日期对应的星期文案 */
export function getWeekday(dateStr: string): string {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const d = new Date(dateStr.replace(/-/g, '/'))
  if (isNaN(d.getTime())) return ''
  return days[d.getDay()]
}

/** 在一起的天数（绑定当天算第 1 天） */
export function getDaysTogether(bindTime: number): number {
  if (!bindTime) return 0
  const start = new Date(bindTime)
  start.setHours(0, 0, 0, 0)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.max(1, Math.floor((today.getTime() - start.getTime()) / 86400000) + 1)
}

/** 时间戳 → HH:mm */
export function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** 时间戳 → M月D日 */
export function formatMonthDay(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

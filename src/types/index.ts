// ============================================
// 全局类型定义
// ============================================

/** 伴侣信息 */
export interface PartnerInfo {
  openid: string
  nickname: string
  avatar: string
}

/** 用户信息 */
export interface UserInfo {
  openid: string
  nickname: string
  avatar: string
  inviteCode: string
  partner: PartnerInfo | null
  /** 绑定时间戳（作为在一起纪念日的默认值） */
  bindTime: number
  /** 在一起的日期（自己填，时间戳；0 表示未设置，回退用 bindTime） */
  anniversary: number
}

/** 计划表格中的一项 */
export interface PlanItem {
  id: string
  /** 时间，如 08:00 */
  time: string
  /** 事项 */
  title: string
  /** 备注 */
  note: string
  /** 是否完成 */
  done: boolean
}

/** 一份计划表（某用户某天） */
export interface PlanDoc {
  _id: string
  openid: string
  nickname: string
  avatar: string
  /** 日期，格式 YYYY-MM-DD */
  date: string
  items: PlanItem[]
  updateTime: number
}

/** 打卡类型 */
export type CheckinType = 'morning' | 'night'

/** 早安/晚安打卡记录 */
export interface Checkin {
  _id: string
  openid: string
  nickname: string
  avatar: string
  type: CheckinType
  date: string
  createTime: number
}

/** 悄悄话 */
export interface Whisper {
  _id: string
  openid: string
  nickname: string
  avatar: string
  content: string
  createTime: number
  /** 我发出的消息：对方是否已读 */
  read?: boolean
  /** 该消息已被发送者撤回 */
  recalled?: boolean
  /** 图片表情消息的 dataURL（非空则为图片消息） */
  image?: string
}

/** 我的表情包收藏 */
export interface Sticker {
  _id: string
  image: string
}

/** 悄悄话页数据：消息列表 + 未读数 + 聊天火花 */
export interface WhisperFeed {
  list: Whisper[]
  /** 对方发给我、我还没读的数量 */
  unreadCount: number
  /** 连续互聊天数（今天已互发则含今天） */
  streak: number
  /** 今天双方是否都已互发 */
  streakToday: boolean
}

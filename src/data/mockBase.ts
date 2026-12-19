import type { UserInfo, PlanDoc, PlanItem, Checkin, Whisper } from '@/types'

// ============================================
// Mock 公共基础数据（H5 预览用，会话内共享状态）
// ============================================

export const MOCK_ME = {
  openid: 'mock_me_001',
  nickname: '小甜',
  avatar: 'https://picsum.photos/id/91/200/200'
}

export const MOCK_PARTNER = {
  openid: 'mock_partner_001',
  nickname: '大熊',
  avatar: 'https://picsum.photos/id/177/200/200'
}

export const MOCK_INVITE_CODE = 'LOVE88'
export const MOCK_BIND_TIME = new Date('2026-02-14 00:00:00').getTime()

export const MOCK_USER: UserInfo = {
  openid: MOCK_ME.openid,
  nickname: MOCK_ME.nickname,
  avatar: MOCK_ME.avatar,
  inviteCode: MOCK_INVITE_CODE,
  partner: { ...MOCK_PARTNER },
  bindTime: MOCK_BIND_TIME
}

/** 本地日期字符串（支持偏移天数） */
export function mockDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** 生成随机 id */
export function mockId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

function makeItems(list: Array<[string, string, string, boolean]>): PlanItem[] {
  return list.map(([time, title, note, done], i) => ({
    id: `mock_item_${i}`,
    time,
    title,
    note,
    done
  }))
}

export function makeMyPlan(): PlanDoc {
  return {
    _id: 'mock_plan_mine',
    openid: MOCK_ME.openid,
    nickname: MOCK_ME.nickname,
    avatar: MOCK_ME.avatar,
    date: mockDate(),
    updateTime: Date.now(),
    items: makeItems([
      ['08:00', '一起吃早餐', '全麦面包 + 热牛奶', true],
      ['10:00', '图书馆自习', '准备下周的考试', true],
      ['12:30', '午餐', '番茄牛腩饭', false],
      ['15:00', '下午茶', '楼下新开的甜品店', false],
      ['19:00', '江边散步', '走一走消消食', false],
      ['21:30', '视频通话', '分享今天的心情', false]
    ])
  }
}

export function makePartnerPlan(): PlanDoc {
  return {
    _id: 'mock_plan_partner',
    openid: MOCK_PARTNER.openid,
    nickname: MOCK_PARTNER.nickname,
    avatar: MOCK_PARTNER.avatar,
    date: mockDate(),
    updateTime: Date.now(),
    items: makeItems([
      ['07:30', '晨跑 3 公里', '', true],
      ['09:00', '项目周会', '准备汇报材料', true],
      ['12:00', '午休 30 分钟', '', false],
      ['18:30', '健身房', '练背 + 跑步机', false],
      ['22:00', '睡前阅读', '《小王子》第 3 章', false]
    ])
  }
}

export function makeCheckins(): Checkin[] {
  const records: Checkin[] = []
  // 过去 6 天：双方早晚各一条
  for (let i = 6; i >= 1; i--) {
    records.push(
      {
        _id: `mock_ck_m_${i}`,
        openid: MOCK_ME.openid,
        nickname: MOCK_ME.nickname,
        avatar: MOCK_ME.avatar,
        type: 'morning',
        date: mockDate(-i),
        createTime: new Date(`${mockDate(-i)} 08:00:00`).getTime()
      },
      {
        _id: `mock_ck_n_${i}`,
        openid: MOCK_ME.openid,
        nickname: MOCK_ME.nickname,
        avatar: MOCK_ME.avatar,
        type: 'night',
        date: mockDate(-i),
        createTime: new Date(`${mockDate(-i)} 22:30:00`).getTime()
      },
      {
        _id: `mock_ck_pm_${i}`,
        openid: MOCK_PARTNER.openid,
        nickname: MOCK_PARTNER.nickname,
        avatar: MOCK_PARTNER.avatar,
        type: 'morning',
        date: mockDate(-i),
        createTime: new Date(`${mockDate(-i)} 07:30:00`).getTime()
      },
      {
        _id: `mock_ck_pn_${i}`,
        openid: MOCK_PARTNER.openid,
        nickname: MOCK_PARTNER.nickname,
        avatar: MOCK_PARTNER.avatar,
        type: 'night',
        date: mockDate(-i),
        createTime: new Date(`${mockDate(-i)} 23:00:00`).getTime()
      }
    )
  }
  // 今天：我已发早安，TA 已发早安（晚安留空，方便预览交互）
  records.push(
    {
      _id: 'mock_ck_today_m',
      openid: MOCK_ME.openid,
      nickname: MOCK_ME.nickname,
      avatar: MOCK_ME.avatar,
      type: 'morning',
      date: mockDate(),
      createTime: new Date(`${mockDate()} 08:00:00`).getTime()
    },
    {
      _id: 'mock_ck_today_pm',
      openid: MOCK_PARTNER.openid,
      nickname: MOCK_PARTNER.nickname,
      avatar: MOCK_PARTNER.avatar,
      type: 'morning',
      date: mockDate(),
      createTime: new Date(`${mockDate()} 07:30:00`).getTime()
    }
  )
  return records
}

export function makeWhispers(): Whisper[] {
  const base = Date.now() - 5 * 86400000
  const rows: Array<[0 | 1, string, number]> = [
    [0, '今天降温了，记得多穿一件 🧥', 0],
    [1, '知道啦，你也是，别感冒了', 3600 * 1000],
    [0, '这周好累啊，感觉撑不住了', 86400 * 1000],
    [1, '抱抱你，辛苦啦 💪 周末我陪你好好休息', 86400 * 1000 + 1200 * 1000],
    [0, '谢谢你，有你在真好', 86400 * 1000 + 2400 * 1000],
    [1, '明天开会好紧张 😭', 2 * 86400 * 1000],
    [0, '别紧张，你已经准备得很充分了，我相信你！', 2 * 86400 * 1000 + 600 * 1000],
    [1, '晚安，做个好梦 🌙', 3 * 86400 * 1000],
    [0, '晚安，梦里见 ✨', 3 * 86400 * 1000 + 300 * 1000],
    [0, '今天也要加油鸭！我在呢 🐣', 4 * 86400 * 1000]
  ]
  return rows.map(([who, content, offset], i) => {
    const u = who === 0 ? MOCK_ME : MOCK_PARTNER
    return {
      _id: `mock_ws_${i}`,
      openid: u.openid,
      nickname: u.nickname,
      avatar: u.avatar,
      content,
      createTime: base + offset
    }
  })
}

// ============================================
// 会话内共享状态（mock 数据在预览期间可持续变化）
// ============================================
export const mockState = {
  myPlan: makeMyPlan(),
  partnerPlan: makePartnerPlan(),
  checkins: makeCheckins(),
  whispers: makeWhispers()
}

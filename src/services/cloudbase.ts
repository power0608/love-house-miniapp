// ============================================
// CloudBase 关系型数据库（PG）直连实现（H5 / 微信小程序共用）
// 微信端：微信号 openid 无感登录；H5 端：打开即自动注册
// 由 cloud.weapp.ts / cloud.h5.ts 平台薄壳引用，页面无感知
// ============================================
import Taro from '@tarojs/taro'
import cloudbasePkg from '@cloudbase/js-sdk'
import type {
  UserInfo,
  PlanDoc,
  PlanItem,
  Checkin,
  CheckinType,
  Whisper,
  WhisperFeed,
  Sticker
} from '@/types'

const isWx = process.env.TARO_ENV === 'weapp'

const ENV_ID = 'love-app-d9g42gaujf453fe95'
// publishable key 为公开安全的客户端密钥，可放置于前端代码
const ACCESS_KEY =
  'eyJhbGciOiJSUzI1NiIsImtpZCI6IjY3MjgzODIxLWEwYWQtNGFlYS1iZDc4LTZiOTNkMjczMWY5ZiJ9.eyJpc3MiOiJodHRwczovL2xvdmUtYXBwLWQ5ZzQyZ2F1amY0NTNmZTk1LmFwLXNoYW5naGFpLnRjYi1hcGkudGVuY2VudGNsb3VkYXBpLmNvbSIsInN1YiI6ImFub24iLCJhdWQiOiJsb3ZlLWFwcC1kOWc0MmdhdWpmNDUzZmU5NSIsImV4cCI6NDA5NTkxNjc3MSwiaWF0IjoxNzkyMjMzNTcxLCJub25jZSI6ImF3YldGaG5PVEZpd1BtTVFCQUxHOGciLCJhdF9oYXNoIjoiYXdiV0Zobk9URml3UG1NUUJBTEc4ZyIsIm5hbWUiOiJBbm9ueW1vdXMiLCJzY29wZSI6ImFub255bW91cyIsInByb2plY3RfaWQiOiJsb3ZlLWFwcC1kOWc0MmdhdWpmNDUzZmU5NSIsIm1ldGEiOnsicGxhdGZvcm0iOiJQdWJsaXNoYWJsZUtleSJ9LCJyb2xlIjoiYW5vbiIsImlzX2Fub255bW91cyI6dHJ1ZSwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoiYW5vbnltb3VzIiwicHJvdmlkZXJzIjpbImFub255bW91cyJdfSwidXNlcl9tZXRhZGF0YSI6eyJuYW1lIjoiQW5vbnltb3VzIn0sInVzZXJfdHlwZSI6IiIsImNsaWVudF90eXBlIjoiY2xpZW50X3VzZXIiLCJpc19zeXN0ZW1fYWRtaW4iOmZhbHNlfQ.n3AOzwiZm2qzIhM96w9QRTgVBOLc25nNVenoBkSJNNvx_ZB-ECjwoZ1Nw_e5eKVxQ7iJO0t7EnwySThQLOgcLFWEXXFMUwGXKj9fQ_p-a8Q-xlvJrPQ4wrJn6mC8PWFKawJy3hqO72clpklMDDVxl4PEspQgdtWPCNJ2S1vAODje-tky7R1srqkbQjqk7TLS0k5DgcDIi5FQjSAZKK15g3fl0vdejF-5Az_gMXivVmXrPh-elW9c97YlOkSq-xXDuDMjHcTEVEEYMHtGDjLXECBesM6qFM6sZqBKVefm9m9UlUBeuINvUAVpDaLZ7LTLwHMmdPvpuSagxZyNYBDBjw'

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

type Row = Record<string, any>

// ---------- SDK 懒加载 ----------
let sdkPromise: Promise<{ auth: any; rdb: any }> | null = null

function loadSdk() {
  if (!sdkPromise) {
    sdkPromise = Promise.resolve().then(() => {
      const app = cloudbasePkg.init({ env: ENV_ID, accessKey: ACCESS_KEY })
      return { auth: app.auth(), rdb: app.rdb() }
    })
  }
  return sdkPromise
}

// ---------- 本地存储 ----------
const UID_KEY = 'love_h5_uid'

function readJson<T>(key: string): T | null {
  try {
    const raw = Taro.getStorageSync(key)
    return raw ? (JSON.parse(raw as string) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, val: any) {
  try {
    Taro.setStorageSync(key, JSON.stringify(val))
  } catch {
    /* 忽略 */
  }
}

// ---------- 工具 ----------
function randomStr(len: number, chars = 'abcdefghijklmnopqrstuvwxyz0123456789'): string {
  let s = ''
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

function fmtDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function ts(v: any): number {
  const t = new Date(v).getTime()
  return Number.isNaN(t) ? 0 : t
}

function avatarOf(uid: string): string {
  return `https://picsum.photos/seed/${uid}/200/200`
}

function decodeJwtSub(token: string): string | null {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      Array.prototype.map
        .call(atob(b64), (c: string) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    const payload = JSON.parse(json)
    const sub = payload && (payload.sub || payload.user_id || payload.userId)
    return sub && sub !== 'anon' ? String(sub) : null
  } catch {
    return null
  }
}

/** 尝试从会话令牌解析当前用户 uid */
async function getUidFromSession(): Promise<string | null> {
  try {
    const { auth } = await loadSdk()
    const res = await auth.getSession()
    const session = res && res.data && res.data.session
    if (!session) return null
    if (typeof session === 'string') return decodeJwtSub(session)
    if (session.user) {
      const u = session.user.id || session.user.userId || session.user.sub
      if (u) return String(u)
    }
    const token =
      session.access_token || session.token || session.id_token
    if (typeof token === 'string') return decodeJwtSub(token)
    if (typeof session.getToken === 'function') {
      const t = await session.getToken()
      if (typeof t === 'string') return decodeJwtSub(t)
    }
    return null
  } catch {
    return null
  }
}

// ---------- 认证：无感登录链 ----------
async function ensureAuth(): Promise<void> {
  const { auth } = await loadSdk()
  // 微信小程序：微信号（openid）无感登录
  if (isWx) {
    try {
      const res = await auth.getSession()
      if (res && res.data && res.data.session) return
    } catch {
      /* 忽略，走登录 */
    }
    // useWxCloud:false 走 wx.request 直连认证网关（仅需配置 request 合法域名，不依赖微信云开发联动）
    const res = await auth.signInWithOpenId({ useWxCloud: false })
    if (res && res.error) throw new Error('微信登录失败，请稍后重试')
    return
  }
  // 1) 已有会话直接使用（匿名会话由 SDK 持久化保存，刷新后保持同一身份）
  try {
    const res = await auth.getSession()
    if (res && res.data && res.data.session) return
  } catch {
    /* 忽略，走登录 */
  }
  // 2) 无会话：匿名登录（CloudBase 不支持用户名直接注册）
  await auth.signInAnonymously()
}

// ---------- 用户资料 ----------
let meProfile: Row | null = null

async function genUniqueCode(): Promise<string> {
  const { rdb } = await loadSdk()
  for (let i = 0; i < 5; i++) {
    const code = randomStr(6, CODE_CHARS)
    const { data } = await rdb.from('profiles').select('uid').eq('couple_code', code).limit(1)
    if (!data || !data[0]) return code
  }
  return randomStr(8, CODE_CHARS)
}

/** 确保存在登录态，并返回自己在 profiles 中的行 */
async function fetchMe(): Promise<Row> {
  if (meProfile) return meProfile
  const { rdb } = await loadSdk()
  await ensureAuth()
  // 依次尝试：本地缓存 uid → 会话令牌解析 uid
  let uid = readJson<string>(UID_KEY) || (await getUidFromSession())
  if (uid) {
    const { data } = await rdb.from('profiles').select('*').eq('uid', uid).limit(1)
    if (data && data[0]) {
      meProfile = data[0]
      writeJson(UID_KEY, uid)
      return meProfile
    }
  }
  // 首次进入：创建自己的资料行（未显式传 uid 时由数据库默认值 auth.uid() 填充）
  const insertData: Row = {
    username: `anon_${randomStr(10)}`,
    nickname: '亲爱的',
    couple_code: await genUniqueCode()
  }
  if (uid) insertData.uid = uid
  let created: Row | null = null
  try {
    const ins = await rdb.from('profiles').insert(insertData).select()
    if (ins.data && ins.data[0]) created = ins.data[0]
  } catch {
    /* 走下方兜底 */
  }
  if (!created && !uid) {
    uid = await getUidFromSession()
    if (uid) {
      const sel = await rdb.from('profiles').select('*').eq('uid', uid).limit(1)
      if (sel.data && sel.data[0]) created = sel.data[0]
    }
  }
  if (!created) throw new Error('初始化用户失败，请刷新重试')
  meProfile = created
  writeJson(UID_KEY, meProfile.uid)
  return meProfile
}

async function fetchPartner(): Promise<Row | null> {
  const me = await fetchMe()
  if (!me.partner_uid) return null
  const { rdb } = await loadSdk()
  const { data } = await rdb.from('profiles').select('*').eq('uid', me.partner_uid).limit(1)
  return (data && data[0]) || null
}

function toUserInfo(me: Row, partner: Row | null): UserInfo {
  return {
    openid: me.uid,
    nickname: me.nickname || '亲爱的',
    avatar: me.avatar || avatarOf(me.uid),
    inviteCode: me.couple_code || '',
    partner: partner
      ? {
          openid: partner.uid,
          // 我给对方的备注优先于对方昵称
          nickname: me.partner_remark || partner.nickname || '亲爱的',
          avatar: partner.avatar || avatarOf(partner.uid)
        }
      : null,
    bindTime: me.bound_at ? ts(me.bound_at) : 0,
    anniversary: me.anniversary ? ts(me.anniversary) : 0
  }
}

function toPlanDoc(row: Row, profile: Row | null, remark?: string): PlanDoc {
  return {
    _id: String(row.id),
    openid: row.owner_uid,
    nickname: remark || (profile && profile.nickname) || '亲爱的',
    avatar: (profile && profile.avatar) || avatarOf(row.owner_uid),
    date: row.plan_date,
    items: Array.isArray(row.items) ? row.items : [],
    updateTime: ts(row.created_at)
  }
}

function toCheckin(row: Row, profile: Row | null, remark?: string): Checkin {
  return {
    _id: String(row.id),
    openid: row.uid,
    nickname: remark || (profile && profile.nickname) || '亲爱的',
    avatar: (profile && profile.avatar) || avatarOf(row.uid),
    type: row.checkin_type as CheckinType,
    date: row.checkin_date,
    createTime: ts(row.created_at)
  }
}

function toWhisper(row: Row, profile: Row | null, remark?: string, read?: boolean): Whisper {
  const w: Whisper = {
    _id: String(row.id),
    openid: row.sender_uid,
    nickname: remark || (profile && profile.nickname) || '亲爱的',
    avatar: (profile && profile.avatar) || avatarOf(row.sender_uid),
    content: row.content,
    createTime: ts(row.created_at)
  }
  if (read !== undefined) w.read = read
  return w
}

// ---------- 业务实现 ----------
let loginPromise: Promise<UserInfo> | null = null

async function doLogin(): Promise<UserInfo> {
  if (!loginPromise) {
    // 每次 login 都重新拉取资料：对方可能刚完成绑定/修改了资料，不能用旧缓存
    meProfile = null
    loginPromise = (async () => {
      const me = await fetchMe()
      let partner: Row | null = null
      try {
        partner = await fetchPartner()
      } catch {
        partner = null
      }
      return toUserInfo(me, partner)
    })()
    const p = loginPromise
    p.catch(() => {})
    p.finally(() => {
      if (loginPromise === p) loginPromise = null
    })
  }
  return loginPromise
}

async function doUpdateProfile(nickname: string, anniversary?: string): Promise<UserInfo> {
  const name = (nickname || '').trim()
  const date = (anniversary || '').trim()
  if (!name && !date) throw new Error('请提供要更新的内容')
  if (name && name.length > 12) throw new Error('昵称需为 1-12 个字符')
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('日期格式不正确')
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const payload: Row = {}
  if (name) payload.nickname = name
  if (date) payload.anniversary = date
  const { error } = await rdb.from('profiles').update(payload).eq('uid', me.uid)
  if (error) throw new Error(error.message || '保存失败')
  meProfile = { ...me, ...payload }
  let partner: Row | null = null
  try {
    partner = await fetchPartner()
  } catch {
    partner = null
  }
  return toUserInfo(meProfile, partner)
}

/** 更新自己的头像（dataURL，base64 存 profiles.avatar 列） */
async function doUpdateAvatar(avatarDataUrl: string): Promise<UserInfo> {
  const a = (avatarDataUrl || '').trim()
  if (a.indexOf('data:image/') !== 0 || a.indexOf('base64,') < 0) {
    throw new Error('头像数据格式不正确')
  }
  if (a.length > 260 * 1024) throw new Error('头像图片过大，请换一张小一点的')
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const { error } = await rdb.from('profiles').update({ avatar: a }).eq('uid', me.uid)
  if (error) throw new Error(error.message || '头像保存失败')
  meProfile = { ...me, avatar: a }
  let partner: Row | null = null
  try {
    partner = await fetchPartner()
  } catch {
    partner = null
  }
  return toUserInfo(meProfile, partner)
}

async function doBindPartner(code: string): Promise<UserInfo> {
  const c = (code || '').trim().toUpperCase()
  if (!c) throw new Error('请输入邀请码')
  const me = await fetchMe()
  if (me.couple_code === c) throw new Error('不能绑定自己哦')
  const { rdb } = await loadSdk()
  const { error } = await rdb.rpc('bind_partner', { p_couple_code: c })
  if (error) {
    const msg = String(error.message || '')
    if (msg.indexOf('CODE_NOT_FOUND') >= 0) throw new Error('邀请码不存在，请确认后再试')
    if (msg.indexOf('ALREADY_BOUND') >= 0) throw new Error('你们已经绑定过啦')
    if (msg.indexOf('NOT_AUTHENTICATED') >= 0) throw new Error('登录状态失效，请刷新重试')
    throw new Error(msg || '绑定失败')
  }
  // 绑定成功后刷新自己与伴侣的资料
  meProfile = null
  const me2 = await fetchMe()
  const partner = await fetchPartner()
  return toUserInfo(me2, partner)
}

async function doGetPlans(
  date: string
): Promise<{ mine: PlanDoc | null; partner: PlanDoc | null }> {
  if (!date) throw new Error('缺少日期参数')
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const mineRes = await rdb
    .from('plans')
    .select('*')
    .eq('owner_uid', me.uid)
    .eq('plan_date', date)
    .limit(1)
  let partnerDoc: PlanDoc | null = null
  if (me.partner_uid) {
    const pRes = await rdb
      .from('plans')
      .select('*')
      .eq('owner_uid', me.partner_uid)
      .eq('plan_date', date)
      .limit(1)
    if (pRes.data && pRes.data[0]) {
      const partnerProfile = await fetchPartner()
      partnerDoc = toPlanDoc(pRes.data[0], partnerProfile, me.partner_remark)
    }
  }
  return {
    mine: mineRes.data && mineRes.data[0] ? toPlanDoc(mineRes.data[0], me) : null,
    partner: partnerDoc
  }
}

async function doSavePlan(date: string, items: PlanItem[]): Promise<PlanDoc> {
  if (!date || !Array.isArray(items)) throw new Error('参数不完整')
  if (items.length === 0) throw new Error('计划不能为空')
  if (items.length > 20) throw new Error('计划项最多 20 条')
  for (const it of items) {
    if (!it || typeof it.title !== 'string' || !it.title.trim()) {
      throw new Error('存在未填写内容的计划项')
    }
  }
  const me = await fetchMe()
  if (!me.partner_uid) throw new Error('请先绑定另一半再发送计划')
  const { rdb } = await loadSdk()
  const existRes = await rdb
    .from('plans')
    .select('id')
    .eq('owner_uid', me.uid)
    .eq('plan_date', date)
    .limit(1)
  if (existRes.data && existRes.data[0]) {
    const upd = await rdb.from('plans').update({ items }).eq('id', existRes.data[0].id).select()
    if (upd.error) throw new Error(upd.error.message || '保存失败')
    return toPlanDoc(upd.data[0], me)
  }
  const ins = await rdb
    .from('plans')
    .insert({ owner_uid: me.uid, plan_date: date, title: '', items })
    .select()
  if (ins.error || !ins.data || !ins.data[0]) {
    throw new Error((ins.error && ins.error.message) || '保存失败')
  }
  return toPlanDoc(ins.data[0], me)
}

async function doTogglePlanItem(
  planId: string,
  itemId: string,
  done: boolean
): Promise<{ success: boolean }> {
  if (!planId || !itemId || typeof done !== 'boolean') throw new Error('参数不完整')
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const res = await rdb.from('plans').select('*').eq('id', planId).limit(1)
  const plan = res.data && res.data[0]
  if (!plan) throw new Error('计划不存在')
  if (plan.owner_uid !== me.uid) throw new Error('只能操作自己的计划')
  const items = (plan.items || []).map((it: PlanItem) =>
    it && it.id === itemId ? { ...it, done } : it
  )
  const upd = await rdb.from('plans').update({ items }).eq('id', planId)
  if (upd.error) throw new Error(upd.error.message || '操作失败')
  return { success: true }
}

async function doSendCheckin(type: CheckinType, date: string): Promise<Checkin> {
  if ((type !== 'morning' && type !== 'night') || !date) throw new Error('参数不完整')
  const me = await fetchMe()
  if (!me.partner_uid) throw new Error('请先绑定另一半')
  const { rdb } = await loadSdk()
  // 同一天同一类型只允许一次
  const existRes = await rdb
    .from('checkins')
    .select('*')
    .eq('uid', me.uid)
    .eq('checkin_type', type)
    .eq('checkin_date', date)
    .limit(1)
  if (existRes.data && existRes.data[0]) return toCheckin(existRes.data[0], me)
  const ins = await rdb
    .from('checkins')
    .insert({ uid: me.uid, checkin_type: type, checkin_date: date, message: '' })
    .select()
  if (ins.error || !ins.data || !ins.data[0]) {
    throw new Error((ins.error && ins.error.message) || '打卡失败')
  }
  return toCheckin(ins.data[0], me)
}

async function doGetCheckins(days: number): Promise<{ records: Checkin[] }> {
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const start = new Date()
  start.setDate(start.getDate() - ((days || 7) - 1))
  const startDate = fmtDate(start)
  const profiles: Record<string, Row> = { [me.uid]: me }
  const uids = [me.uid]
  if (me.partner_uid) {
    uids.push(me.partner_uid)
    try {
      const p = await fetchPartner()
      if (p) profiles[p.uid] = p
    } catch {
      /* 忽略 */
    }
  }
  const rows: Row[] = []
  for (const uid of uids) {
    const res = await rdb
      .from('checkins')
      .select('*')
      .eq('uid', uid)
      .order('created_at', { ascending: false })
      .limit(200)
    for (const row of res.data || []) {
      if (row.checkin_date >= startDate) rows.push(row)
    }
  }
  rows.sort((a, b) => ts(a.created_at) - ts(b.created_at))
  return {
    records: rows.map(r =>
      toCheckin(r, profiles[r.uid], r.uid === me.partner_uid ? me.partner_remark : undefined)
    )
  }
}

/** 火花：连续 N 天「双方都有互发悄悄话」；today 表示今天是否已续上火苗 */
function computeStreak(rows: Row[], aUid: string, bUid: string): { streak: number; today: boolean } {
  const aDays = new Set<string>()
  const bDays = new Set<string>()
  for (const r of rows) {
    const d = fmtDate(new Date(r.created_at))
    if (r.sender_uid === aUid) aDays.add(d)
    else if (r.sender_uid === bUid) bDays.add(d)
  }
  const todayStr = fmtDate(new Date())
  const today = aDays.has(todayStr) && bDays.has(todayStr)
  const cursor = new Date()
  if (!today) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (streak < 366) {
    const d = fmtDate(cursor)
    if (aDays.has(d) && bDays.has(d)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else break
  }
  return { streak, today }
}

async function doGetWhispers(): Promise<WhisperFeed> {
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  if (!me.partner_uid) return { list: [], unreadCount: 0, streak: 0, streakToday: false }
  const profiles: Record<string, Row> = { [me.uid]: me }
  try {
    const p = await fetchPartner()
    if (p) profiles[p.uid] = p
  } catch {
    /* 忽略 */
  }
  const a = await rdb
    .from('whispers')
    .select('*')
    .eq('sender_uid', me.uid)
    .eq('receiver_uid', me.partner_uid)
    .order('created_at', { ascending: true })
    .limit(200)
  const b = await rdb
    .from('whispers')
    .select('*')
    .eq('sender_uid', me.partner_uid)
    .eq('receiver_uid', me.uid)
    .order('created_at', { ascending: true })
    .limit(200)
  const rows = [...((a.data || []) as Row[]), ...((b.data || []) as Row[])].sort(
    (x, y) => ts(x.created_at) - ts(y.created_at)
  )
  const unreadCount = rows.filter(r => r.sender_uid === me.partner_uid && !r.read_at).length
  const { streak, today } = computeStreak(rows, me.uid, me.partner_uid)
  return {
    list: rows.map(r => {
      const w = toWhisper(
        r,
        profiles[r.sender_uid],
        r.sender_uid === me.partner_uid ? me.partner_remark : undefined,
        r.sender_uid === me.uid ? !!r.read_at : undefined
      )
      if (r.recalled_at) w.recalled = true
      if (r.image) w.image = r.image
      return w
    }),
    unreadCount,
    streak,
    streakToday: today
  }
}

/** 撤回自己发的悄悄话（5 分钟内） */
async function doRecallWhisper(id: string): Promise<void> {
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const q = await rdb
    .from('whispers')
    .select('*')
    .eq('id', Number(id))
    .limit(1)
  const row = q.data && q.data[0]
  if (!row) throw new Error('消息不存在')
  if (row.sender_uid !== me.uid) throw new Error('只能撤回自己发的消息')
  if (row.recalled_at) return
  if (Date.now() - ts(row.created_at) > 5 * 60 * 1000) {
    throw new Error('超过 5 分钟，无法撤回')
  }
  const upd = await rdb
    .from('whispers')
    .update({ recalled_at: new Date().toISOString() })
    .eq('id', Number(id))
  if (upd.error) throw new Error(upd.error.message || '撤回失败')
}

/** 把对方发给我的未读悄悄话标记为已读（RLS 仅允许接收方写 read_at 列） */
async function doMarkWhispersRead(): Promise<void> {
  const me = await fetchMe()
  if (!me.partner_uid) return
  const { rdb } = await loadSdk()
  const q = await rdb
    .from('whispers')
    .select('id, read_at')
    .eq('sender_uid', me.partner_uid)
    .eq('receiver_uid', me.uid)
    .order('created_at', { ascending: false })
    .limit(50)
  const unread = ((q.data || []) as Row[]).filter(r => !r.read_at)
  for (const r of unread) {
    await rdb.from('whispers').update({ read_at: new Date().toISOString() }).eq('id', r.id)
  }
}

async function doSendWhisper(content: string, image?: string): Promise<Whisper> {
  const text = (content || '').trim()
  const img = (image || '').trim()
  if (!text && !img) throw new Error('内容不能为空')
  if (text.length > 500) throw new Error('内容最长 500 字')
  const me = await fetchMe()
  if (!me.partner_uid) throw new Error('请先绑定另一半')
  const { rdb } = await loadSdk()
  const payload: Row = { sender_uid: me.uid, receiver_uid: me.partner_uid, content: text }
  if (img) payload.image = img
  const ins = await rdb
    .from('whispers')
    .insert(payload)
    .select()
  if (ins.error || !ins.data || !ins.data[0]) {
    throw new Error((ins.error && ins.error.message) || '发送失败')
  }
  return toWhisper(ins.data[0], me)
}

async function doGetWhisperUnread(): Promise<number> {
  const me = await fetchMe()
  if (!me.partner_uid) return 0
  const { rdb } = await loadSdk()
  const res = await rdb
    .from('whispers')
    .select('id, read_at')
    .eq('receiver_uid', me.uid)
    .eq('sender_uid', me.partner_uid)
    .order('created_at', { ascending: false })
    .limit(100)
  const rows = (res.data || []) as Row[]
  return rows.filter(r => !r.read_at).length
}

// ---------- 表情包收藏 ----------
async function doGetStickers(): Promise<Sticker[]> {
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const res = await rdb
    .from('stickers')
    .select('*')
    .eq('uid', me.uid)
    .order('created_at', { ascending: false })
    .limit(30)
  return ((res.data || []) as Row[]).map(r => ({ _id: String(r.id), image: r.image }))
}

async function doAddSticker(image: string): Promise<Sticker> {
  const img = (image || '').trim()
  if (!img.startsWith('data:image/')) throw new Error('图片格式不正确')
  if (img.length > 200 * 1024) throw new Error('图片过大，请换一张小一点的')
  const me = await fetchMe()
  const { rdb } = await loadSdk()
  const ins = await rdb
    .from('stickers')
    .insert({ uid: me.uid, image: img })
    .select()
  if (ins.error || !ins.data || !ins.data[0]) {
    throw new Error((ins.error && ins.error.message) || '收藏失败')
  }
  return { _id: String(ins.data[0].id), image: ins.data[0].image }
}

async function doDeleteSticker(id: string): Promise<void> {
  const { rdb } = await loadSdk()
  const del = await rdb.from('stickers').delete().eq('id', Number(id))
  if (del.error) throw new Error(del.error.message || '删除失败')
}

/** 设置我给伴侣的备注（存在自己行 partner_remark，不影响对方） */
async function doUpdatePartnerRemark(remark: string): Promise<UserInfo> {
  const r2 = (remark || '').trim()
  if (r2.length > 12) throw new Error('备注最长 12 个字')
  const me = await fetchMe()
  if (!me.partner_uid) throw new Error('请先绑定另一半')
  const { rdb } = await loadSdk()
  const { error } = await rdb
    .from('profiles')
    .update({ partner_remark: r2 || null })
    .eq('uid', me.uid)
  if (error) throw new Error(error.message || '备注保存失败')
  meProfile = { ...me, partner_remark: r2 }
  let partner: Row | null = null
  try {
    partner = await fetchPartner()
  } catch {
    partner = null
  }
  return toUserInfo(meProfile, partner)
}

// ---------- 统一入口（与 cloud.ts 的 callFunction 签名一致） ----------
export async function callFunction<T = any>(
  name: string,
  data?: Record<string, any>
): Promise<T> {
  switch (name) {
    case 'login':
      return (await doLogin()) as T
    case 'updateProfile':
      return (await doUpdateProfile(
        (data && data.nickname) || '',
        data ? data.anniversary : undefined
      )) as T
    case 'updateAvatar':
      return (await doUpdateAvatar((data && data.avatar) || '')) as T
    case 'updatePartnerRemark':
      return (await doUpdatePartnerRemark((data && data.remark) || '')) as T
    case 'bindPartner':
      return (await doBindPartner((data && data.code) || '')) as T
    case 'getPlans':
      return (await doGetPlans((data && data.date) || '')) as T
    case 'savePlan':
      return (await doSavePlan(
        (data && data.date) || '',
        (data && data.items) || []
      )) as T
    case 'togglePlanItem':
      return (await doTogglePlanItem(
        (data && data.planId) || '',
        (data && data.itemId) || '',
        !!(data && data.done)
      )) as T
    case 'sendCheckin':
      return (await doSendCheckin(
        ((data && data.type) || 'morning') as CheckinType,
        (data && data.date) || ''
      )) as T
    case 'getCheckins':
      return (await doGetCheckins((data && data.days) || 7)) as T
    case 'getWhispers':
      return (await doGetWhispers()) as T
    case 'markWhispersRead':
      return (await doMarkWhispersRead()) as T
    case 'recallWhisper':
      return (await doRecallWhisper((data && String(data.id)) || '')) as T
    case 'getStickers':
      return (await doGetStickers()) as T
    case 'addSticker':
      return (await doAddSticker((data && data.image) || '')) as T
    case 'deleteSticker':
      return (await doDeleteSticker((data && String(data.id)) || '')) as T
    case 'sendWhisper':
      return (await doSendWhisper((data && data.content) || '', data && data.image)) as T
    case 'getWhisperUnread':
      return (await doGetWhisperUnread()) as T
    default:
      throw new Error(`未知接口：${name}`)
  }
}

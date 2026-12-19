import React, { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text } from '@tarojs/components'
import Taro, { useDidShow, useDidHide } from '@tarojs/taro'
import { useUser } from '@/store/user'
import { api } from '@/services/api'
import AvatarPair from '@/components/AvatarPair'
import BindGuide from '@/components/BindGuide'
import { getToday, getWeekday, getDaysTogether, formatTime, formatMonthDay } from '@/utils/date'
import { APP_NAME } from '@/utils/constants'
import type { Checkin, PlanDoc, Whisper, CheckinType } from '@/types'
import styles from './index.module.scss'

let lastSyncAt = 0

/** tabBar 中「悄悄话」的索引（home/plan/whisper/mine） */
const WHISPER_TAB_INDEX = 2

const HomePage: React.FC = () => {
  const { user, loading, setUser } = useUser()
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [plans, setPlans] = useState<{ mine: PlanDoc | null; partner: PlanDoc | null }>({
    mine: null,
    partner: null
  })
  const [latestWhisper, setLatestWhisper] = useState<Whisper | null>(null)
  const [sending, setSending] = useState(false)
  // 悄悄话未读角标轮询
  const unreadRef = useRef(0)
  const unreadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const today = getToday()

  const loadData = useCallback(async () => {
    try {
      const [checkinRes, planRes, whisperRes] = await Promise.all([
        api.getCheckins(7),
        api.getPlans(getToday()),
        api.getWhispers()
      ])
      setCheckins(checkinRes.records)
      setPlans(planRes)
      const list = whisperRes.list
      setLatestWhisper(list.length > 0 ? list[list.length - 1] : null)
    } catch (err) {
      console.error('[Home] 加载首页数据失败:', err)
    }
  }, [])

  useEffect(() => {
    if (user && user.partner) {
      loadData()
    }
  }, [user, loadData])

  useDidShow(() => {
    // 每次回到首页刷新资料（对方绑定/改资料后这边自动同步，5 秒节流）
    const now = Date.now()
    if (now - lastSyncAt > 5000) {
      lastSyncAt = now
      api.login().then(setUser).catch(() => {})
    }
    if (user && user.partner) {
      loadData()
    }
    // 悄悄话未读角标轮询（10 秒）：有新消息时页签显示红色数字并振动
    pollUnread()
    unreadTimerRef.current = setInterval(pollUnread, 10000)
  })

  useDidHide(() => {
    if (unreadTimerRef.current) {
      clearInterval(unreadTimerRef.current)
      unreadTimerRef.current = null
    }
  })

  /** 悄悄话未读轮询：更新「悄悄话」页签角标，新消息到达时轻振动 */
  const pollUnread = useCallback(async () => {
    try {
      const n = await api.getWhisperUnread()
      if (n > 0) {
        if (n > unreadRef.current) {
          Taro.vibrateShort({ type: 'medium' }).catch(() => {})
        }
        Taro.setTabBarBadge({
          index: WHISPER_TAB_INDEX,
          text: n > 99 ? '99+' : String(n)
        }).catch(() => {})
      } else {
        Taro.removeTabBarBadge({ index: WHISPER_TAB_INDEX }).catch(() => {})
      }
      unreadRef.current = n
    } catch {
      /* 静默：轮询失败不影响主流程 */
    }
  }, [])

  /** 判断某人今天某类型是否已打卡 */
  const hasCheckin = (openid: string | undefined, type: CheckinType): boolean => {
    if (!openid) return false
    return checkins.some(c => c.openid === openid && c.date === today && c.type === type)
  }

  const handleCheckin = async (type: CheckinType) => {
    if (!user || !user.partner || sending) return
    if (hasCheckin(user.openid, type)) {
      Taro.showToast({ title: '今天已经打过啦', icon: 'none' })
      return
    }
    setSending(true)
    try {
      await api.sendCheckin(type, today)
      console.log('[Home] 打卡成功:', type)
      Taro.showToast({ title: type === 'morning' ? '早安已送达 ☀️' : '晚安已送达 🌙', icon: 'none' })
      await loadData()
    } catch (err) {
      console.error('[Home] 打卡失败:', err)
      Taro.showToast({ title: '发送失败，请重试', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  const goPlan = () => {
    Taro.switchTab({ url: '/pages/plan/index' }).catch(err => console.error('[Home] 跳转计划页失败:', err))
  }

  const goWhisper = () => {
    Taro.switchTab({ url: '/pages/whisper/index' }).catch(err =>
      console.error('[Home] 跳转悄悄话页失败:', err)
    )
  }

  /** 计划完成度摘要 */
  const planSummary = (doc: PlanDoc | null) => {
    if (!doc || doc.items.length === 0) return null
    return { done: doc.items.filter(i => i.done).length, total: doc.items.length }
  }

  if (loading || !user) {
    return (
      <View className={styles.container}>
        <Text className={styles.loadingText}>正在进入小屋…</Text>
      </View>
    )
  }

  const myMorning = hasCheckin(user.openid, 'morning')
  const myNight = hasCheckin(user.openid, 'night')
  const partnerOpenid = user.partner ? user.partner.openid : undefined
  const partnerMorning = hasCheckin(partnerOpenid, 'morning')
  const partnerNight = hasCheckin(partnerOpenid, 'night')
  const mySummary = planSummary(plans.mine)
  const partnerSummary = planSummary(plans.partner)

  return (
    <View className={styles.container}>
      {/* 顶部：双头像 + 在一起天数 */}
      <View className={styles.header}>
        <Text className={styles.appName}>{APP_NAME}</Text>
        {!user.partner ? (
          <View className={styles.headerBind}>
            <Text className={styles.headerBindText}>和 TA 共建你们的小屋吧</Text>
          </View>
        ) : (
          <View className={styles.headerMain}>
            <AvatarPair myAvatar={user.avatar} partnerAvatar={user.partner.avatar} size={132} />
            <Text className={styles.days}>我们在一起</Text>
            <View className={styles.daysNumber}>
              <Text className={styles.daysValue}>
                {getDaysTogether(user.anniversary || user.bindTime)}
              </Text>
              <Text className={styles.daysUnit}>天</Text>
            </View>
            <Text className={styles.todayText}>
              {today.slice(5).replace('-', ' 月 ')} 日 · {getWeekday(today)}
            </Text>
          </View>
        )}
      </View>

      {!user.partner ? (
        <View className={styles.body}>
          <BindGuide />
        </View>
      ) : (
        <View className={styles.body}>
          {/* 早安晚安打卡 */}
          <View className={styles.checkinCard}>
            <View
              className={styles.checkinItem}
              onClick={() => {
                handleCheckin('morning')
              }}
            >
              <Text className={styles.checkinIcon}>☀️</Text>
              <Text className={styles.checkinTitle}>早安</Text>
              <Text className={styles.checkinStatus}>{myMorning ? '我已送达 ✓' : '点击说早安'}</Text>
              <Text className={styles.checkinPartner}>
                {user.partner.nickname}：{partnerMorning ? '已收到 ✓' : '还没发'}
              </Text>
            </View>
            <View
              className={styles.checkinItem}
              onClick={() => {
                handleCheckin('night')
              }}
            >
              <Text className={styles.checkinIcon}>🌙</Text>
              <Text className={styles.checkinTitle}>晚安</Text>
              <Text className={styles.checkinStatus}>{myNight ? '我已送达 ✓' : '点击说晚安'}</Text>
              <Text className={styles.checkinPartner}>
                {user.partner.nickname}：{partnerNight ? '已收到 ✓' : '还没发'}
              </Text>
            </View>
          </View>

          {/* 今日计划摘要 */}
          <View
            className={styles.sectionCard}
            onClick={goPlan}
          >
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionTitle}>今日计划</Text>
              <Text className={styles.sectionMore}>查看 ›</Text>
            </View>
            <View className={styles.planGrid}>
              <View className={styles.planCell}>
                <Text className={styles.planLabel}>我的计划</Text>
                <Text className={styles.planValue}>
                  {mySummary ? `${mySummary.done}/${mySummary.total} 已完成` : '还没有计划'}
                </Text>
              </View>
              <View className={styles.planCell}>
                <Text className={styles.planLabel}>{user.partner.nickname}的计划</Text>
                <Text className={styles.planValue}>
                  {partnerSummary ? `${partnerSummary.done}/${partnerSummary.total} 已完成` : '还没有计划'}
                </Text>
              </View>
            </View>
          </View>

          {/* 最新悄悄话 */}
          <View
            className={styles.sectionCard}
            onClick={goWhisper}
          >
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionTitle}>最新悄悄话</Text>
              <Text className={styles.sectionMore}>去聊聊 ›</Text>
            </View>
            {latestWhisper ? (
              <View className={styles.whisperPreview}>
                <Text className={styles.whisperFrom}>
                  {latestWhisper.openid === user.openid ? '我' : user.partner.nickname} ·{' '}
                  {formatMonthDay(latestWhisper.createTime)} {formatTime(latestWhisper.createTime)}
                </Text>
                <Text className={styles.whisperContent}>{latestWhisper.content}</Text>
              </View>
            ) : (
              <Text className={styles.whisperEmpty}>还没有悄悄话，去说第一句吧 💕</Text>
            )}
          </View>
        </View>
      )}
    </View>
  )
}

export default HomePage

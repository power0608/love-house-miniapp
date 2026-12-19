import React, { useState, useCallback, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useUser } from '@/store/user'
import { api } from '@/services/api'
import PlanTable from '@/components/PlanTable'
import BindGuide from '@/components/BindGuide'
import { getToday, getWeekday, formatMonthDay } from '@/utils/date'
import type { PlanDoc, PlanItem } from '@/types'
import styles from './index.module.scss'

type PlanTab = 'mine' | 'partner'

const PlanPage: React.FC = () => {
  const { user, loading } = useUser()
  const [tab, setTab] = useState<PlanTab>('mine')
  const [plans, setPlans] = useState<{ mine: PlanDoc | null; partner: PlanDoc | null }>({
    mine: null,
    partner: null
  })

  const today = getToday()

  const loadData = useCallback(async () => {
    try {
      const res = await api.getPlans(getToday())
      setPlans(res)
    } catch (err) {
      console.error('[Plan] 加载计划失败:', err)
    }
  }, [])

  useEffect(() => {
    if (user && user.partner) {
      loadData()
    }
  }, [user, loadData])

  useDidShow(() => {
    if (user && user.partner) {
      loadData()
    }
  })

  const currentPlan = tab === 'mine' ? plans.mine : plans.partner

  /** 勾选完成状态（乐观更新，失败回滚） */
  const handleToggle = (item: PlanItem) => {
    if (!plans.mine) return
    const nextDone = !item.done
    setPlans(prev => {
      if (!prev.mine) return prev
      return {
        ...prev,
        mine: {
          ...prev.mine,
          items: prev.mine.items.map(it => (it.id === item.id ? { ...it, done: nextDone } : it))
        }
      }
    })
    api
      .togglePlanItem(plans.mine._id, item.id, nextDone)
      .then(() => console.log('[Plan] 更新完成状态成功:', item.id, nextDone))
      .catch(err => {
        console.error('[Plan] 更新完成状态失败:', err)
        Taro.showToast({ title: '更新失败，请重试', icon: 'none' })
        loadData()
      })
  }

  const goEdit = () => {
    Taro.navigateTo({ url: '/pages/plan-edit/index' }).catch(err => {
      console.error('[Plan] 跳转编辑页失败:', err)
    })
  }

  if (loading || !user) {
    return (
      <View className={styles.container}>
        <Text className={styles.loadingText}>加载中…</Text>
      </View>
    )
  }

  return (
    <View className={styles.container}>
      {/* 日期标题 */}
      <View className={styles.dateBar}>
        <Text className={styles.dateText}>
          {formatMonthDay(new Date(`${today} 00:00:00`).getTime())} {getWeekday(today)}
        </Text>
        <Text className={styles.dateTip}>计划保存后会同步给 TA</Text>
      </View>

      {!user.partner ? (
        <BindGuide desc='绑定另一半后，就能互相分享今天的计划啦' />
      ) : (
        <>
          {/* 切换栏 */}
          <View className={styles.tabBar}>
            <View
              className={tab === 'mine' ? styles.tabItemActive : styles.tabItem}
              onClick={() => setTab('mine')}
            >
              <Text className={tab === 'mine' ? styles.tabTextActive : styles.tabText}>我的计划</Text>
            </View>
            <View
              className={tab === 'partner' ? styles.tabItemActive : styles.tabItem}
              onClick={() => setTab('partner')}
            >
              <Text className={tab === 'partner' ? styles.tabTextActive : styles.tabText}>
                {user.partner.nickname}的计划
              </Text>
            </View>
          </View>

          {/* 计划表格 */}
          <PlanTable
            plan={currentPlan}
            editable={tab === 'mine'}
            onToggle={handleToggle}
            emptyText={tab === 'mine' ? '你今天还没有计划' : `${user.partner.nickname} 今天还没有计划`}
            emptyActionText={tab === 'mine' ? '去创建计划' : undefined}
            onEmptyAction={tab === 'mine' ? goEdit : undefined}
          />

          {/* 底部操作按钮（仅我的计划） */}
          {tab === 'mine' ? (
            <View className={styles.bottomBar}>
              <View
                className={styles.editButton}
                onClick={goEdit}
              >
                <Text className={styles.editButtonText}>
                  {plans.mine && plans.mine.items.length > 0 ? '编辑今日计划' : '创建今日计划'}
                </Text>
              </View>
            </View>
          ) : (
            <Text className={styles.partnerTip}>TA 的计划为只读，完成情况由 TA 自己勾选</Text>
          )}
        </>
      )}
    </View>
  )
}

export default PlanPage

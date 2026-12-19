import React from 'react'
import { View, Text } from '@tarojs/components'
import classnames from 'classnames'
import EmptyState from '@/components/EmptyState'
import type { PlanDoc, PlanItem } from '@/types'
import styles from './index.module.scss'

interface PlanTableProps {
  plan: PlanDoc | null
  /** 是否可勾选完成（我的计划可勾选，TA 的只读） */
  editable: boolean
  onToggle?: (item: PlanItem) => void
  emptyText?: string
  emptyActionText?: string
  onEmptyAction?: () => void
}

/** 今日计划表格：时间 | 事项 | 备注 | 完成 */
const PlanTable: React.FC<PlanTableProps> = ({
  plan,
  editable,
  onToggle,
  emptyText = '今天还没有计划',
  emptyActionText,
  onEmptyAction
}) => {
  if (!plan || plan.items.length === 0) {
    return (
      <View className={styles.card}>
        <EmptyState icon='📋' title={emptyText} desc='安排好每一段时间，让 TA 安心' actionText={emptyActionText} onAction={onEmptyAction} />
      </View>
    )
  }

  const doneCount = plan.items.filter(it => it.done).length

  const handleToggle = (item: PlanItem) => {
    if (!editable || !onToggle) return
    onToggle(item)
  }

  return (
    <View className={styles.card}>
      <View className={styles.header}>
        <Text className={styles.title}>{plan.nickname} 的今日计划</Text>
        <Text className={styles.progress}>
          已完成 {doneCount}/{plan.items.length}
        </Text>
      </View>

      <View className={styles.table}>
        {/* 表头 */}
        <View className={classnames(styles.row, styles.headRow)}>
          <Text className={styles.colTime}>时间</Text>
          <Text className={styles.colTitle}>事项</Text>
          <Text className={styles.colNote}>备注</Text>
          <Text className={styles.colDone}>完成</Text>
        </View>
        {/* 数据行 */}
        {plan.items.map(item => (
          <View key={item.id} className={classnames(styles.row, item.done && styles.rowDone)}>
            <Text className={styles.colTime}>{item.time}</Text>
            <Text className={styles.colTitle}>
              {item.title}
            </Text>
            <Text className={styles.colNote}>{item.note || '—'}</Text>
            <View className={styles.colDone}>
              <View
                className={classnames(styles.checkbox, item.done && styles.checked, editable && styles.clickable)}
                onClick={() => handleToggle(item)}
              >
                {item.done ? <Text className={styles.checkIcon}>✓</Text> : null}
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

export default PlanTable

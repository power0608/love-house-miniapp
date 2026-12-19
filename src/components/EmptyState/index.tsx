import React from 'react'
import { View, Text } from '@tarojs/components'
import styles from './index.module.scss'

interface EmptyStateProps {
  /** 展示的 emoji 图标 */
  icon: string
  title: string
  desc?: string
  actionText?: string
  onAction?: () => void
}

/** 通用空状态组件 */
const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, desc, actionText, onAction }) => {
  return (
    <View className={styles.container}>
      <Text className={styles.icon}>{icon}</Text>
      <Text className={styles.title}>{title}</Text>
      {desc ? <Text className={styles.desc}>{desc}</Text> : null}
      {actionText && onAction ? (
        <View
          className={styles.action}
          onClick={() => {
            onAction()
          }}
        >
          <Text className={styles.actionText}>{actionText}</Text>
        </View>
      ) : null}
    </View>
  )
}

export default EmptyState

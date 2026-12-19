import React from 'react'
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import styles from './index.module.scss'

interface BindGuideProps {
  /** 引导文案 */
  desc?: string
}

/** 未绑定伴侣时的引导卡片，点击跳转绑定页 */
const BindGuide: React.FC<BindGuideProps> = ({ desc = '绑定另一半后，就能一起写计划、发悄悄话啦' }) => {
  const goBind = () => {
    Taro.navigateTo({ url: '/pages/bind/index' }).catch(err => {
      console.error('[BindGuide] 跳转绑定页失败:', err)
    })
  }

  return (
    <View className={styles.container}>
      <Text className={styles.icon}>💌</Text>
      <Text className={styles.title}>还没有绑定另一半</Text>
      <Text className={styles.desc}>{desc}</Text>
      <View className={styles.action} onClick={goBind}>
        <Text className={styles.actionText}>去绑定 TA</Text>
      </View>
    </View>
  )
}

export default BindGuide

import React from 'react'
import { View, Image, Text } from '@tarojs/components'
import styles from './index.module.scss'

interface AvatarPairProps {
  myAvatar: string
  partnerAvatar: string
  /** 头像尺寸，单位 rpx，默认 120 */
  size?: number
}

/** 双头像 + 爱心的情侣标识 */
const AvatarPair: React.FC<AvatarPairProps> = ({ myAvatar, partnerAvatar, size = 120 }) => {
  const avatarStyle = { width: `${size}rpx`, height: `${size}rpx` }

  return (
    <View className={styles.container}>
      <Image
        className={styles.avatar}
        style={avatarStyle}
        src={partnerAvatar}
        mode='aspectFill'
        onError={() => console.error('[AvatarPair] 对方头像加载失败:', partnerAvatar)}
      />
      <View className={styles.heart} style={{ width: `${Math.round(size * 0.44)}rpx`, height: `${Math.round(size * 0.44)}rpx` }}>
        <Text className={styles.heartIcon}>❤</Text>
      </View>
      <Image
        className={styles.avatar}
        style={avatarStyle}
        src={myAvatar}
        mode='aspectFill'
        onError={() => console.error('[AvatarPair] 我的头像加载失败:', myAvatar)}
      />
    </View>
  )
}

export default AvatarPair

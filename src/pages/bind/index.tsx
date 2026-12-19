import React, { useState } from 'react'
import { View, Text, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useUser } from '@/store/user'
import { api } from '@/services/api'
import styles from './index.module.scss'

interface InputEvent {
  detail: { value: string }
}

const BindPage: React.FC = () => {
  const { user, setUser } = useUser()
  const [code, setCode] = useState('')
  const [binding, setBinding] = useState(false)

  const handleCopy = () => {
    if (!user) return
    Taro.setClipboardData({ data: user.inviteCode })
      .then(() => {
        Taro.showToast({ title: '邀请码已复制', icon: 'success' })
      })
      .catch(err => {
        console.error('[Bind] 复制邀请码失败:', err)
      })
  }

  const handleBind = async () => {
    const targetCode = code.trim().toUpperCase()
    if (!targetCode) {
      Taro.showToast({ title: '请输入 TA 的邀请码', icon: 'none' })
      return
    }
    if (user && targetCode === user.inviteCode) {
      Taro.showToast({ title: '不能绑定自己哦', icon: 'none' })
      return
    }
    if (binding) return
    setBinding(true)
    try {
      const updated = await api.bindPartner(targetCode)
      setUser(updated)
      console.log('[Bind] 绑定成功，伴侣:', updated.partner ? updated.partner.nickname : '无')
      Taro.showToast({ title: '绑定成功 💕', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack().catch(err => console.error('[Bind] 返回失败:', err))
      }, 1000)
    } catch (err) {
      console.error('[Bind] 绑定失败:', err)
      Taro.showToast({ title: err instanceof Error ? err.message : '绑定失败，请检查邀请码', icon: 'none' })
    } finally {
      setBinding(false)
    }
  }

  return (
    <View className={styles.container}>
      {/* 我的邀请码 */}
      <View className={styles.codeCard}>
        <Text className={styles.codeTitle}>我的邀请码</Text>
        <Text className={styles.codeDesc}>把邀请码发给 TA，让 TA 来绑定你</Text>
        <View className={styles.codeBox}>
          <Text className={styles.codeValue}>{user ? user.inviteCode : '···'}</Text>
        </View>
        <View
          className={styles.copyButton}
          onClick={handleCopy}
        >
          <Text className={styles.copyButtonText}>复制邀请码</Text>
        </View>
      </View>

      <View className={styles.dividerRow}>
        <View className={styles.dividerLine} />
        <Text className={styles.dividerText}>或</Text>
        <View className={styles.dividerLine} />
      </View>

      {/* 输入对方邀请码 */}
      <View className={styles.bindCard}>
        <Text className={styles.bindTitle}>绑定 TA</Text>
        <Text className={styles.bindDesc}>输入 TA 的邀请码，和 TA 建立专属小屋</Text>
        <Input
          className={styles.codeInput}
          value={code}
          placeholder='输入 TA 的邀请码'
          placeholderClass={styles.placeholder}
          maxlength={10}
          onInput={(e: InputEvent) => setCode(e.detail.value)}
        />
        <View
          className={styles.bindButton}
          onClick={() => {
            handleBind()
          }}
        >
          <Text className={styles.bindButtonText}>{binding ? '绑定中…' : '绑定 TA'}</Text>
        </View>
        <Text className={styles.bindTip}>绑定后你们将共享计划、打卡和悄悄话</Text>
      </View>
    </View>
  )
}

export default BindPage

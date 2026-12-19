import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, Image, Input, Picker, Canvas } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useUser } from '@/store/user'
import { api } from '@/services/api'
import { pickAvatarImage, cropWeapp } from '@/services/avatar'
import type { CropRect } from '@/services/avatar'
import AvatarCropper from '@/components/AvatarCropper'
import { formatDate, getToday, getDaysTogether, formatMonthDay } from '@/utils/date'
import styles from './index.module.scss'

interface InputEvent {
  detail: { value: string }
}

let lastSyncAt = 0

const MinePage: React.FC = () => {
  const { user, loading, setUser } = useUser()
  const [showEdit, setShowEdit] = useState(false)
  const [nicknameInput, setNicknameInput] = useState('')
  const [showRemark, setShowRemark] = useState(false)
  const [remarkInput, setRemarkInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [stats, setStats] = useState({ checkinCount: 0, whisperCount: 0 })

  useDidShow(() => {
    // 回到本页时刷新资料（对方绑定/改资料后这边自动同步，5 秒节流）
    const now = Date.now()
    if (now - lastSyncAt > 5000) {
      lastSyncAt = now
      api.login().then(setUser).catch(() => {})
    }
  })

  const loadStats = useCallback(async () => {
    try {
      const [checkinRes, whisperRes] = await Promise.all([api.getCheckins(365), api.getWhispers()])
      setStats({
        checkinCount: checkinRes.records.length,
        whisperCount: whisperRes.list.length
      })
    } catch (err) {
      console.error('[Mine] 加载统计失败:', err)
    }
  }, [])

  useEffect(() => {
    if (user && user.partner) {
      loadStats()
    }
  }, [user, loadStats])

  const openEdit = () => {
    setNicknameInput(user ? user.nickname : '')
    setShowEdit(true)
  }

  const handleSaveNickname = async () => {
    const nickname = nicknameInput.trim()
    if (!nickname) {
      Taro.showToast({ title: '昵称不能为空', icon: 'none' })
      return
    }
    if (saving) return
    setSaving(true)
    try {
      const updated = await api.updateProfile(nickname)
      setUser(updated)
      console.log('[Mine] 昵称已更新:', updated.nickname)
      Taro.showToast({ title: '修改成功', icon: 'success' })
      setShowEdit(false)
    } catch (err) {
      console.error('[Mine] 修改昵称失败:', err)
      Taro.showToast({ title: '修改失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  const goBind = () => {
    Taro.navigateTo({ url: '/pages/bind/index' }).catch(err => {
      console.error('[Mine] 跳转绑定页失败:', err)
    })
  }

  const openRemark = () => {
    // 当前显示名（备注或对方昵称）作为初始值
    setRemarkInput(user && user.partner ? user.partner.nickname : '')
    setShowRemark(true)
  }

  /** 保存给 TA 的备注；留空则清除备注恢复对方昵称 */
  const handleSaveRemark = async () => {
    if (saving) return
    const remark = remarkInput.trim()
    setSaving(true)
    try {
      const updated = await api.updatePartnerRemark(remark)
      setUser(updated)
      console.log('[Mine] 备注已更新:', remark || '(已清除)')
      Taro.showToast({ title: remark ? '备注已保存' : '备注已清除', icon: 'success' })
      setShowRemark(false)
    } catch (err: any) {
      console.error('[Mine] 保存备注失败:', err)
      Taro.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  /** 从相册选择头像：小程序进入裁剪层，H5 直接压缩返回 */
  const [cropSrc, setCropSrc] = useState('')
  const handleChangeAvatar = async () => {
    if (saving) return
    try {
      const img = await pickAvatarImage()
      if (img.indexOf('data:') === 0) {
        await uploadAvatar(img)
      } else {
        setCropSrc(img)
      }
    } catch (err: any) {
      console.error('[Mine] 选择头像失败:', err)
      const msg = (err && err.message) || ''
      if (msg.indexOf('取消') >= 0 || msg.indexOf('cancel') >= 0) return
      Taro.showToast({ title: msg || '选择失败，请重试', icon: 'none' })
    }
  }

  const uploadAvatar = async (dataUrl: string) => {
    setSaving(true)
    Taro.showLoading({ title: '上传中…', mask: true })
    try {
      const updated = await api.updateAvatar(dataUrl)
      setUser(updated)
      console.log('[Mine] 头像已更新')
      Taro.hideLoading()
      Taro.showToast({ title: '头像已更新', icon: 'success' })
    } catch (err: any) {
      console.error('[Mine] 更换头像失败:', err)
      Taro.hideLoading()
      Taro.showToast({ title: (err && err.message) || '更换失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  /** 裁剪确认：用页面级隐藏 canvas 截取选区并上传 */
  const handleCropConfirm = async (rect: CropRect) => {
    const src = cropSrc
    if (!src) return
    try {
      Taro.showLoading({ title: '生成头像…', mask: true })
      const dataUrl = await cropWeapp(src, rect)
      Taro.hideLoading()
      setCropSrc('')
      await uploadAvatar(dataUrl)
    } catch (err: any) {
      console.error('[Mine] 裁剪失败:', err)
      Taro.hideLoading()
      Taro.showToast({ title: (err && err.message) || '裁剪失败，请重试', icon: 'none' })
    }
  }

  /** 设置在一起的日期（自己填纪念日） */
  const handleSetAnniversary = async (e: { detail: { value: string } }) => {
    const date = (e.detail.value || '').trim()
    if (!date || saving) return
    setSaving(true)
    try {
      const updated = await api.updateProfile('', date)
      setUser(updated)
      console.log('[Mine] 纪念日已设置:', date)
      Taro.showToast({ title: '纪念日已设置', icon: 'success' })
    } catch (err) {
      console.error('[Mine] 设置纪念日失败:', err)
      Taro.showToast({ title: '保存失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  const handleCopyCode = () => {
    if (!user) return
    Taro.setClipboardData({ data: user.inviteCode }).catch(err => {
      console.error('[Mine] 复制邀请码失败:', err)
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
      {/* 个人卡片 */}
      <View className={styles.userCard}>
        <Image
          className={styles.avatar}
          src={user.avatar}
          mode='aspectFill'
          onClick={handleChangeAvatar}
          onError={() => console.error('[Mine] 头像加载失败:', user.avatar)}
        />
        <View className={styles.userInfo}>
          <Text className={styles.nickname}>{user.nickname}</Text>
          <View
            className={styles.codeRow}
            onClick={handleCopyCode}
          >
            <Text className={styles.codeText}>我的邀请码：{user.inviteCode}</Text>
            <Text className={styles.copyText}>复制</Text>
          </View>
        </View>
        <View
          className={styles.editButton}
          onClick={openEdit}
        >
          <Text className={styles.editText}>改昵称</Text>
        </View>
      </View>

      {/* 伴侣卡片 */}
      {user.partner ? (
        <View className={styles.partnerCard}>
          <View className={styles.partnerHeader}>
            <Text className={styles.cardTitle}>我的另一半</Text>
            <Text className={styles.partnerDays}>
              在一起 {getDaysTogether(user.anniversary || user.bindTime)} 天
            </Text>
          </View>
          <View className={styles.partnerBody}>
            <Image
              className={styles.partnerAvatar}
              src={user.partner.avatar}
              mode='aspectFill'
            />
            <View className={styles.partnerInfo}>
              <Text className={styles.partnerName}>{user.partner.nickname}</Text>
              <Text className={styles.partnerSince}>
                {user.anniversary
                  ? `${formatMonthDay(user.anniversary)}在一起`
                  : user.bindTime
                    ? `${formatMonthDay(user.bindTime)}绑定`
                    : '刚刚绑定'}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View
          className={styles.partnerCard}
          onClick={goBind}
        >
          <View className={styles.partnerHeader}>
            <Text className={styles.cardTitle}>我的另一半</Text>
            <Text className={styles.goBind}>去绑定 ›</Text>
          </View>
          <Text className={styles.bindDesc}>还没有绑定伴侣，快去生成邀请码邀请 TA 吧</Text>
        </View>
      )}

      {/* 统计卡片 */}
      <View className={styles.statsCard}>
        <View className={styles.statItem}>
          <Text className={styles.statValue}>{stats.checkinCount}</Text>
          <Text className={styles.statLabel}>早安晚安</Text>
        </View>
        <View className={styles.statDivider} />
        <View className={styles.statItem}>
          <Text className={styles.statValue}>{stats.whisperCount}</Text>
          <Text className={styles.statLabel}>悄悄话</Text>
        </View>
      </View>

      {/* 功能列表 */}
      <View className={styles.menuCard}>
        <View
          className={styles.menuItem}
          onClick={goBind}
        >
          <Text className={styles.menuIcon}>💞</Text>
          <Text className={styles.menuLabel}>伴侣绑定</Text>
          <Text className={styles.menuArrow}>
            {user.partner ? `已绑定 ${user.partner.nickname}` : '未绑定'}
          </Text>
        </View>
        {user.partner ? (
          <View
            className={styles.menuItem}
            onClick={openRemark}
          >
            <Text className={styles.menuIcon}>💌</Text>
            <Text className={styles.menuLabel}>给 TA 的备注</Text>
            <Text className={styles.menuArrow}>{user.partner.nickname} ›</Text>
          </View>
        ) : null}
        <View
          className={styles.menuItem}
          onClick={openEdit}
        >
          <Text className={styles.menuIcon}>✏️</Text>
          <Text className={styles.menuLabel}>修改昵称</Text>
          <Text className={styles.menuArrow}>{user.nickname} ›</Text>
        </View>
        <Picker
          className={styles.menuItem}
          mode='date'
          value={
            user.anniversary
              ? formatDate(new Date(user.anniversary))
              : user.bindTime
                ? formatDate(new Date(user.bindTime))
                : getToday()
          }
          end={getToday()}
          onChange={handleSetAnniversary}
        >
          <Text className={styles.menuIcon}>📅</Text>
          <Text className={styles.menuLabel}>在一起的日期</Text>
          <Text className={styles.menuArrow}>
            {user.anniversary ? `${formatMonthDay(user.anniversary)} ›` : '点我设置 ›'}
          </Text>
        </Picker>
      </View>

      {/* 编辑昵称弹窗 */}
      {showEdit ? (
        <View className={styles.mask}>
          <View className={styles.modal}>
            <Text className={styles.modalTitle}>修改昵称</Text>
            <Input
              className={styles.modalInput}
              value={nicknameInput}
              placeholder='给自己起个可爱的昵称'
              placeholderClass={styles.placeholder}
              maxlength={12}
              onInput={(e: InputEvent) => setNicknameInput(e.detail.value)}
            />
            <View className={styles.modalActions}>
              <View
                className={styles.modalCancel}
                onClick={() => setShowEdit(false)}
              >
                <Text className={styles.modalCancelText}>取消</Text>
              </View>
              <View
                className={styles.modalConfirm}
                onClick={() => {
                  handleSaveNickname()
                }}
              >
                <Text className={styles.modalConfirmText}>{saving ? '保存中…' : '保存'}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
      {/* 备注弹窗 */}
      {showRemark ? (
        <View className={styles.mask}>
          <View className={styles.modal}>
            <Text className={styles.modalTitle}>给 TA 的备注</Text>
            <Input
              className={styles.modalInput}
              value={remarkInput}
              placeholder='只改你看到的名字，最长 12 字'
              placeholderClass={styles.placeholder}
              maxlength={12}
              onInput={(e: InputEvent) => setRemarkInput(e.detail.value)}
            />
            <View className={styles.modalActions}>
              <View
                className={styles.modalCancel}
                onClick={() => setShowRemark(false)}
              >
                <Text className={styles.modalCancelText}>取消</Text>
              </View>
              <View
                className={styles.modalConfirm}
                onClick={() => {
                  handleSaveRemark()
                }}
              >
                <Text className={styles.modalConfirmText}>{saving ? '保存中…' : '保存'}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}
      {/* 头像裁剪层 */}
      <AvatarCropper
        src={cropSrc}
        onCancel={() => setCropSrc('')}
        onConfirm={handleCropConfirm}
      />
      {/* 裁剪用隐藏画布（页面级节点，供 cropWeapp 查询） */}
      <Canvas
        type='2d'
        id='avatarCropCanvas'
        style={{ position: 'fixed', left: '-9999px', top: '0', width: '200px', height: '200px' }}
      />
    </View>
  )
}

export default MinePage

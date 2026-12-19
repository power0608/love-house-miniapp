import React, { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text, Image, Input, ScrollView, Canvas } from '@tarojs/components'
import Taro, { useDidShow, useDidHide } from '@tarojs/taro'
import { useUser } from '@/store/user'
import { api } from '@/services/api'
import BindGuide from '@/components/BindGuide'
import AvatarCropper from '@/components/AvatarCropper'
import { formatTime, formatMonthDay } from '@/utils/date'
import { WHISPER_QUICK_WORDS, WHISPER_MAX_LENGTH, WHISPER_EMOJIS } from '@/utils/constants'
import type { Whisper, Sticker } from '@/types'
import { pickStickerImage } from '@/services/sticker'
import { cropWeapp, type CropRect } from '@/services/avatar'
import styles from './index.module.scss'

interface InputEvent {
  detail: { value: string }
}

const WhisperPage: React.FC = () => {
  const { user, loading } = useUser()
  const [list, setList] = useState<Whisper[]>([])
  const [streak, setStreak] = useState(0)
  const [streakToday, setStreakToday] = useState(false)
  const [input, setInput] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [emojiTab, setEmojiTab] = useState<'emoji' | 'sticker'>('emoji')
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [stickerCropSrc, setStickerCropSrc] = useState('')
  const [sending, setSending] = useState(false)
  const [scrollId, setScrollId] = useState('')
  const lastIdRef = useRef('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const loadData = useCallback(async () => {
    try {
      const res = await api.getWhispers()
      setList(res.list)
      setStreak(res.streak)
      setStreakToday(res.streakToday)
      // 进入页面即把对方发来的未读标为已读（对方看到「已读」回执）
      if (res.unreadCount > 0) {
        api.markWhispersRead().catch(err => console.error('[Whisper] 标记已读失败:', err))
      }
      if (res.list.length > 0) {
        const lastId = `msg_${res.list[res.list.length - 1]._id}`
        // 只在有新消息时才滚动到底，避免轮询刷新打断翻看历史
        if (lastId !== lastIdRef.current) {
          lastIdRef.current = lastId
          setScrollId(lastId)
        }
      }
    } catch (err) {
      console.error('[Whisper] 加载悄悄话失败:', err)
    }
  }, [user])

  useEffect(() => {
    if (user && user.partner) {
      loadData()
    }
  }, [user, loadData])

  useDidShow(() => {
    if (user && user.partner) {
      loadData()
      // 进入页面即清除「悄悄话」页签的未读角标
      Taro.removeTabBarBadge({ index: 2 }).catch(() => {})
      // 页面停留期间每 5 秒自动刷新：对方进入悄悄话页后，「未读」很快变「已读」
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          loadData()
        }, 5000)
      }
    }
  })

  useDidHide(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  })

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  const handleSend = async () => {
    const content = input.trim()
    if (!content) {
      Taro.showToast({ title: '先写点什么吧', icon: 'none' })
      return
    }
    if (sending) return
    setSending(true)
    try {
      const whisper = await api.sendWhisper(content)
      console.log('[Whisper] 发送成功:', whisper._id)
      setInput('')
      setList(prev => [...prev, whisper])
      lastIdRef.current = `msg_${whisper._id}`
      setScrollId(lastIdRef.current)
    } catch (err) {
      console.error('[Whisper] 发送失败:', err)
      Taro.showToast({ title: '发送失败，请重试', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  const handleQuickWord = (word: string) => {
    setInput(word)
  }

  /** 切到表情包页签时加载收藏 */
  const loadStickers = useCallback(() => {
    api
      .getStickers()
      .then(setStickers)
      .catch(err => console.error('[Whisper] 表情包加载失败:', err))
  }, [])

  /** 发送图片表情 */
  const handleSendSticker = async (sticker: Sticker) => {
    if (sending) return
    setSending(true)
    try {
      const whisper = await api.sendWhisper('', sticker.image)
      setList(prev => [...prev, whisper])
      lastIdRef.current = `msg_${whisper._id}`
      setScrollId(lastIdRef.current)
    } catch (err: any) {
      console.error('[Whisper] 表情发送失败:', err)
      Taro.showToast({ title: (err && err.message) || '发送失败', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  /** 从相册添加表情包：小程序进裁剪层框选，H5 直接压缩收藏 */
  const handleAddSticker = async () => {
    try {
      const img = await pickStickerImage()
      if (img.indexOf('data:') === 0) {
        const st = await api.addSticker(img)
        setStickers(prev => [st, ...prev])
        Taro.showToast({ title: '已收藏', icon: 'success' })
      } else {
        setStickerCropSrc(img)
      }
    } catch (err: any) {
      if (err && /chooseMedia|未选择/.test(err.message || '')) return
      console.error('[Whisper] 收藏表情失败:', err)
      Taro.showToast({ title: (err && err.message) || '收藏失败', icon: 'none' })
    }
  }

  /** 表情包裁剪确认：框选区域生成 320x320 表情并收藏 */
  const handleStickerCropConfirm = async (rect: CropRect) => {
    const src = stickerCropSrc
    if (!src) return
    try {
      Taro.showLoading({ title: '生成表情…', mask: true })
      const dataUrl = await cropWeapp(src, rect, 320)
      Taro.hideLoading()
      setStickerCropSrc('')
      const st = await api.addSticker(dataUrl)
      setStickers(prev => [st, ...prev])
      Taro.showToast({ title: '已收藏', icon: 'success' })
    } catch (err: any) {
      console.error('[Whisper] 表情裁剪失败:', err)
      Taro.hideLoading()
      Taro.showToast({ title: (err && err.message) || '裁剪失败，请重试', icon: 'none' })
    }
  }

  /** 长按删除表情包收藏 */
  const handleStickerLongPress = (sticker: Sticker) => {
    Taro.showActionSheet({
      itemList: ['删除该表情'],
      itemColor: '#e74c3c',
      success: res => {
        if (res.tapIndex !== 0) return
        api
          .deleteSticker(sticker._id)
          .then(() => setStickers(prev => prev.filter(s => s._id !== sticker._id)))
          .catch(err => {
            console.error('[Whisper] 删除表情失败:', err)
            Taro.showToast({ title: (err && err.message) || '删除失败', icon: 'none' })
          })
      },
      fail: () => {}
    })
  }

  /** 撤回后重新编辑：把原文填回输入框 */
  const handleReEdit = (msg: Whisper) => {
    setInput(msg.content || '')
    setShowEmoji(false)
    Taro.showToast({ title: '已填入输入框', icon: 'none' })
  }

  /** 长按自己的消息：5 分钟内可撤回 */
  const handleLongPress = (msg: Whisper) => {
    if (msg.recalled || msg.openid !== user?.openid) return
    const withinFiveMin = Date.now() - msg.createTime <= 5 * 60 * 1000
    if (!withinFiveMin) {
      Taro.showToast({ title: '超过 5 分钟，无法撤回', icon: 'none' })
      return
    }
    Taro.showActionSheet({
      itemList: ['撤回'],
      itemColor: '#e74c3c',
      success: res => {
        if (res.tapIndex !== 0) return
        api
          .recallWhisper(msg._id)
          .then(() => loadData())
          .catch(err => {
            console.error('[Whisper] 撤回失败:', err)
            Taro.showToast({ title: err.message || '撤回失败', icon: 'none' })
          })
      },
      fail: () => {}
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
      {!user.partner ? (
        <View className={styles.guideWrap}>
          <BindGuide desc='绑定另一半后，就可以说悄悄话啦' />
        </View>
      ) : (
        <>
          {/* 提示条 */}
          <View className={styles.tipBar}>
            <Text className={styles.tipText}>💌 悄悄话只有你们两个人能看到</Text>
          </View>

          {/* 聊天火花 */}
          {streak > 0 && user.partner && (
            <View className={styles.streakBar}>
              <View className={styles.streakBadge}>
                <Text className={styles.streakIcon}>🔥</Text>
                <Text className={styles.streakNum}>{streak}</Text>
                <Text className={styles.streakLabel}>天火花</Text>
              </View>
              {!streakToday && (
                <Text className={styles.streakWarn}>今天还没互发悄悄话，火苗要熄灭啦</Text>
              )}
            </View>
          )}

          {/* 消息流 */}
          <ScrollView
            className={styles.messageList}
            scrollY
            scrollIntoView={scrollId}
            scrollWithAnimation
            enhanced
            showScrollbar={false}
          >
            {list.length === 0 ? (
              <View className={styles.emptyWrap}>
                <Text className={styles.emptyIcon}>💌</Text>
                <Text className={styles.emptyText}>还没有悄悄话</Text>
                <Text className={styles.emptyDesc}>写一句安慰的话，给 TA 一点温暖</Text>
              </View>
            ) : (
              list.map(msg => {
                const isMine = msg.openid === user.openid
                // 撤回提示：居中小字一行（微信样式），自己撤回的文本可重新编辑
                if (msg.recalled) {
                  return (
                    <View key={msg._id} id={`msg_${msg._id}`} className={styles.recalledRow}>
                      <Text className={styles.recalledText}>
                        {isMine ? '你撤回了一条消息' : '对方撤回了一条消息'}
                      </Text>
                      {isMine && msg.content && (
                        <Text className={styles.recalledEdit} onClick={() => handleReEdit(msg)}>
                          重新编辑
                        </Text>
                      )}
                    </View>
                  )
                }
                return (
                  <View key={msg._id} id={`msg_${msg._id}`} className={styles.messageRow}>
                    <Image
                      className={isMine ? styles.avatarRight : styles.avatarLeft}
                      src={msg.avatar}
                      mode='aspectFill'
                      onError={() => console.error('[Whisper] 头像加载失败:', msg.avatar)}
                    />
                    <View
                      className={isMine ? styles.bubbleRight : styles.bubbleLeft}
                      onLongPress={() => handleLongPress(msg)}
                    >
                        {msg.image && (
                          <Image
                            className={styles.msgImage}
                            src={msg.image}
                            mode='widthFix'
                            onClick={() => {
                              Taro.previewImage({ urls: [msg.image!] }).catch(() => {})
                            }}
                          />
                        )}
                        {msg.content && (
                          <Text className={isMine ? styles.bubbleTextRight : styles.bubbleTextLeft}>
                            {msg.content}
                          </Text>
                        )}
                        <Text className={isMine ? styles.timeRight : styles.timeLeft}>
                          {isMine
                            ? `我 · ${msg.read ? '已读' : '未读'} · `
                            : `${user.partner.nickname} · `}
                          {formatMonthDay(msg.createTime)} {formatTime(msg.createTime)}
                        </Text>
                      </View>
                  </View>
                )
              })
            )}
            <View id='msg_bottom' className={styles.listBottom} />
          </ScrollView>

          {/* 底部输入区 */}
          <View className={styles.inputBar}>
            <ScrollView
              className={styles.quickBar}
              scrollX
              enhanced
              showScrollbar={false}
            >
              <View className={styles.quickInner}>
                {WHISPER_QUICK_WORDS.map(word => (
                  <View
                    key={word}
                    className={styles.quickItem}
                    onClick={() => handleQuickWord(word)}
                  >
                    <Text className={styles.quickText}>{word}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
            {showEmoji && (
              <View className={styles.emojiWrap}>
                <View className={styles.emojiTabs}>
                  <View
                    className={emojiTab === 'emoji' ? styles.emojiTabActive : styles.emojiTab}
                    onClick={() => setEmojiTab('emoji')}
                  >
                    <Text className={styles.emojiTabIcon}>😊</Text>
                  </View>
                  <View
                    className={emojiTab === 'sticker' ? styles.emojiTabActive : styles.emojiTab}
                    onClick={() => {
                      setEmojiTab('sticker')
                      loadStickers()
                    }}
                  >
                    <Text className={styles.emojiTabIcon}>🖼️</Text>
                  </View>
                </View>
                {emojiTab === 'emoji' ? (
                  <ScrollView className={styles.emojiPanel} scrollY enhanced showScrollbar={false}>
                    <View className={styles.emojiGrid}>
                      {WHISPER_EMOJIS.map(emoji => (
                        <View
                          key={emoji}
                          className={styles.emojiItem}
                          onClick={() => {
                            setInput(prev => (prev + emoji).slice(0, WHISPER_MAX_LENGTH))
                          }}
                        >
                          <Text className={styles.emojiChar}>{emoji}</Text>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                ) : (
                  <ScrollView className={styles.emojiPanel} scrollY enhanced showScrollbar={false}>
                    <View className={styles.stickerGrid}>
                      <View className={styles.stickerAdd} onClick={handleAddSticker}>
                        <Text className={styles.stickerAddIcon}>＋</Text>
                      </View>
                      {stickers.map(s => (
                        <Image
                          key={s._id}
                          className={styles.stickerItem}
                          src={s.image}
                          mode='aspectFit'
                          onClick={() => handleSendSticker(s)}
                          onLongPress={() => handleStickerLongPress(s)}
                        />
                      ))}
                    </View>
                    {stickers.length === 0 && (
                      <Text className={styles.stickerEmpty}>
                        点「＋」从相册收藏表情包，长按可删除
                      </Text>
                    )}
                  </ScrollView>
                )}
              </View>
            )}
            <View className={styles.inputRow}>
              <View
                className={showEmoji ? styles.emojiBtnActive : styles.emojiBtn}
                onClick={() => setShowEmoji(v => !v)}
              >
                <Text className={styles.emojiBtnIcon}>{showEmoji ? '⌨️' : '😊'}</Text>
              </View>
              <Input
                className={styles.input}
                value={input}
                placeholder='写点安慰 TA 的话…'
                placeholderClass={styles.placeholder}
                maxlength={WHISPER_MAX_LENGTH}
                confirmType='send'
                onFocus={() => setShowEmoji(false)}
                onInput={(e: InputEvent) => setInput(e.detail.value)}
                onConfirm={() => {
                  handleSend()
                }}
              />
              <View
                className={styles.sendButton}
                onClick={() => {
                  handleSend()
                }}
              >
                <Text className={styles.sendText}>{sending ? '…' : '发送'}</Text>
              </View>
            </View>
          </View>
        </>
      )}
      {/* 表情包裁剪层 */}
      <AvatarCropper
        src={stickerCropSrc}
        title='拖动或双指缩放，框住你要的表情部分'
        onCancel={() => setStickerCropSrc('')}
        onConfirm={handleStickerCropConfirm}
      />
      {/* 裁剪用隐藏画布（页面级节点，供 cropWeapp 查询） */}
      <Canvas
        type='2d'
        id='avatarCropCanvas'
        style={{ position: 'fixed', left: '-9999px', top: '0', width: '320px', height: '320px' }}
      />
    </View>
  )
}

export default WhisperPage

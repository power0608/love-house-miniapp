import React, { useState, useEffect } from 'react'
import { View, Text, Input, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { api } from '@/services/api'
import { getToday } from '@/utils/date'
import type { PlanItem } from '@/types'
import styles from './index.module.scss'

/** 最多计划项数 */
const MAX_ITEMS = 20

interface InputEvent {
  detail: { value: string }
}

interface TimeChangeEvent {
  detail: { value: string }
}

const PlanEditPage: React.FC = () => {
  const [items, setItems] = useState<PlanItem[]>([])
  const [initLoading, setInitLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .getPlans(getToday())
      .then(res => {
        setItems(res.mine ? res.mine.items.map(it => ({ ...it })) : [])
        console.log('[PlanEdit] 已加载我的计划:', res.mine ? res.mine.items.length : 0, '项')
      })
      .catch(err => {
        console.error('[PlanEdit] 加载我的计划失败:', err)
        Taro.showToast({ title: '加载失败，请返回重试', icon: 'none' })
      })
      .finally(() => setInitLoading(false))
  }, [])

  /** 新增一项计划 */
  const handleAdd = () => {
    if (items.length >= MAX_ITEMS) {
      Taro.showToast({ title: `最多 ${MAX_ITEMS} 项哦`, icon: 'none' })
      return
    }
    setItems(prev => [
      ...prev,
      { id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, time: '09:00', title: '', note: '', done: false }
    ])
  }

  /** 删除一项 */
  const handleRemove = (id: string) => {
    setItems(prev => prev.filter(it => it.id !== id))
  }

  /** 修改字段 */
  const handleChange = (id: string, field: 'time' | 'title' | 'note', value: string) => {
    setItems(prev => prev.map(it => (it.id === id ? { ...it, [field]: value } : it)))
  }

  /** 保存并发送给 TA */
  const handleSave = async () => {
    if (saving) return
    const validItems = items
      .filter(it => it.title.trim())
      .map(it => ({ ...it, title: it.title.trim(), note: it.note.trim() }))
    if (validItems.length === 0) {
      Taro.showToast({ title: '请至少填写一项计划内容', icon: 'none' })
      return
    }
    setSaving(true)
    try {
      await api.savePlan(getToday(), validItems)
      console.log('[PlanEdit] 计划保存成功，共', validItems.length, '项')
      Taro.showToast({ title: '已发送给 TA 💕', icon: 'success' })
      setTimeout(() => {
        Taro.navigateBack().catch(err => console.error('[PlanEdit] 返回失败:', err))
      }, 900)
    } catch (err) {
      console.error('[PlanEdit] 保存计划失败:', err)
      Taro.showToast({ title: '保存失败，请重试', icon: 'none' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <View className={styles.container}>
      <View className={styles.tipBar}>
        <Text className={styles.tipText}>
          💌 填写好今天的安排，保存后会以表格形式发送给 TA
        </Text>
      </View>

      {initLoading ? (
        <Text className={styles.loadingText}>加载中…</Text>
      ) : (
        items.map((item, index) => (
          <View key={item.id} className={styles.itemCard}>
            <View className={styles.itemHeader}>
              <Text className={styles.itemIndex}>第 {index + 1} 项</Text>
              <View
                className={styles.removeButton}
                onClick={() => handleRemove(item.id)}
              >
                <Text className={styles.removeText}>删除</Text>
              </View>
            </View>

            {/* 时间选择 */}
            <Picker
              mode='time'
              value={item.time}
              onChange={(e: TimeChangeEvent) => handleChange(item.id, 'time', String(e.detail.value))}
            >
              <View className={styles.timeRow}>
                <Text className={styles.timeLabel}>时间</Text>
                <View className={styles.timeValue}>
                  <Text className={styles.timeText}>{item.time}</Text>
                  <Text className={styles.timeArrow}>›</Text>
                </View>
              </View>
            </Picker>

            {/* 事项 */}
            <View className={styles.inputRow}>
              <Text className={styles.inputLabel}>事项</Text>
              <Input
                className={styles.input}
                value={item.title}
                placeholder='要做什么？如：一起吃晚饭'
                placeholderClass={styles.placeholder}
                maxlength={30}
                onInput={(e: InputEvent) => handleChange(item.id, 'title', e.detail.value)}
              />
            </View>

            {/* 备注 */}
            <View className={styles.inputRow}>
              <Text className={styles.inputLabel}>备注</Text>
              <Input
                className={styles.input}
                value={item.note}
                placeholder='选填，如：你最爱的番茄牛腩'
                placeholderClass={styles.placeholder}
                maxlength={30}
                onInput={(e: InputEvent) => handleChange(item.id, 'note', e.detail.value)}
              />
            </View>
          </View>
        ))
      )}

      {items.length === 0 && !initLoading ? (
        <Text className={styles.emptyText}>还没有计划项，点击下方按钮添加吧</Text>
      ) : null}

      <View
        className={styles.addButton}
        onClick={handleAdd}
      >
        <Text className={styles.addText}>＋ 添加一项</Text>
      </View>

      {/* 底部保存栏 */}
      <View className={styles.bottomBar}>
        <View
          className={styles.saveButton}
          onClick={() => {
            handleSave()
          }}
        >
          <Text className={styles.saveButtonText}>{saving ? '发送中…' : '保存并发送给 TA'}</Text>
        </View>
      </View>
    </View>
  )
}

export default PlanEditPage

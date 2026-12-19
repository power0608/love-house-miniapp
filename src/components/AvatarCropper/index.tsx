import React, { useState, useEffect, useRef } from 'react'
import { View, Text, Image, MovableArea, MovableView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import type { CropRect } from '@/services/avatar'
import styles from './index.module.scss'

interface Props {
  /** 待裁剪的本地临时图片路径；为空表示不显示 */
  src: string
  /** 选框下方的提示文案（默认头像场景文案） */
  title?: string
  onCancel: () => void
  /** 确认裁剪，回传源图坐标下的选区 */
  onConfirm: (rect: CropRect) => void
}

/**
 * 头像裁剪层（纯 UI + 几何计算）
 * 图片可拖动、双指缩放，中央正方形为头像选区
 * 裁剪画布由页面持有（见 mine 页 avatarCropCanvas），此处只算选区
 */
const AvatarCropper: React.FC<Props> = ({ src, title, onCancel, onConfirm }) => {
  const [imgInfo, setImgInfo] = useState({ srcW: 1, srcH: 1, dispW: 0, dispH: 0 })
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  // movable-view 位置用 ref 跟踪，避免拖动过程频繁重渲染
  const posRef = useRef({ x: 0, y: 0, scale: 1 })

  const win = Taro.getSystemInfoSync()
  const frameW = win.windowWidth
  const boxH = Math.round(win.windowHeight * 0.72)
  const R = Math.round(frameW * 0.72) // 正方形选框边长

  useEffect(() => {
    if (!src) return
    setReady(false)
    setBusy(false)
    posRef.current = { x: 0, y: 0, scale: 1 }
    Taro.getImageInfo({ src })
      .then(info => {
        const dispW = frameW
        const dispH = (frameW * info.height) / info.width
        setImgInfo({ srcW: info.width, srcH: info.height, dispW, dispH })
        // 初始位置：图片水平贴左、垂直居中
        posRef.current = { x: 0, y: Math.round((boxH - dispH) / 2), scale: 1 }
        setReady(true)
      })
      .catch(() => onCancel())
  }, [src])

  const handleChange = (e: any) => {
    posRef.current.x = e.detail.x
    posRef.current.y = e.detail.y
  }

  const handleScale = (e: any) => {
    posRef.current.x = e.detail.x
    posRef.current.y = e.detail.y
    posRef.current.scale = e.detail.scale
  }

  const confirm = () => {
    if (busy || !ready) return
    setBusy(true)
    try {
      const { srcW, srcH, dispW, dispH } = imgInfo
      const { x, y, scale: s } = posRef.current
      // 选框左上角相对图片显示区左上角的偏移
      const bx = frameW / 2 - R / 2 - x
      const by = boxH / 2 - R / 2 - y
      // 显示像素 → 源图像素
      const k = srcW / (dispW * s)
      let sw = R * k
      // 不超出源图
      if (sw > Math.min(srcW, srcH)) sw = Math.min(srcW, srcH)
      let sx = bx * k
      let sy = by * k
      sx = Math.max(0, Math.min(sx, srcW - sw))
      sy = Math.max(0, Math.min(sy, srcH - sw))
      onConfirm({ sx: Math.round(sx), sy: Math.round(sy), sw: Math.round(sw), sh: Math.round(sw) })
    } catch (e: any) {
      Taro.showToast({ title: (e && e.message) || '裁剪失败', icon: 'none' })
      setBusy(false)
    }
  }

  if (!src || !ready) return null

  return (
    <View className={styles.mask}>
      <View className={styles.stage} style={{ height: boxH + 'px' }}>
        <MovableArea className={styles.area} style={{ height: boxH + 'px' }}>
          <MovableView
            className={styles.mover}
            direction='all'
            inertia
            scale
            scaleMin={0.5}
            scaleMax={4}
            x={posRef.current.x}
            y={posRef.current.y}
            onChange={handleChange}
            onScale={handleScale}
            style={{ width: imgInfo.dispW + 'px', height: imgInfo.dispH + 'px' }}
          >
            <Image src={src} mode='scaleToFill' style={{ width: '100%', height: '100%' }} />
          </MovableView>
        </MovableArea>
        {/* 中央正方形选框（不可点击，仅视觉） */}
        <View className={styles.frame} style={{ width: R + 'px', height: R + 'px' }} />
        <Text className={styles.tip}>{title || '拖动或双指缩放，框住你想当头像的部分'}</Text>
      </View>
      <View className={styles.actions}>
        <View
          className={styles.btn}
          onClick={onCancel}
        >
          <Text className={styles.btnCancel}>取消</Text>
        </View>
        <View
          className={styles.btn}
          onClick={confirm}
        >
          <Text className={styles.btnOk}>{busy ? '生成中…' : '选好了'}</Text>
        </View>
      </View>
    </View>
  )
}

export default AvatarCropper

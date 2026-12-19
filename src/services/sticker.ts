// ============================================
// 表情包选图 + 压缩模块（独立功能模块）
// 小程序端：chooseMedia 相册选图 → compressImage 预压 → base64（按文件头判断 mime）
// H5 端：chooseMedia（blob url）→ canvas 等比缩放导出 dataURL
// ============================================
import Taro from '@tarojs/taro'

const isWx = process.env.TARO_ENV === 'weapp'

const STICKER_MAX_SIDE = 320
const MAX_BASE64_LEN = 150 * 1024

/** 相册选表情包图：小程序返回本地临时路径（预压 720px，交由页面裁剪层框选）；H5 直接返回压缩 dataURL */
export async function pickStickerImage(): Promise<string> {
  const res = await Taro.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sourceType: ['album'],
    sizeType: ['compressed']
  })
  const file = res.tempFiles && res.tempFiles[0]
  if (!file || !file.tempFilePath) throw new Error('未选择图片')
  if (!isWx) return compressH5Sticker(file.tempFilePath)

  let path = file.tempFilePath
  try {
    const c = await Taro.compressImage({ src: path, compressedWidth: 720 })
    if (c && c.tempFilePath) path = c.tempFilePath
  } catch {
    /* 低版本基础库不支持 compressedWidth，用原图 */
  }
  return path
}

/** H5：等比缩放到 320px 内，JPEG 0.6 导出 */
function compressH5Sticker(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, STICKER_MAX_SIDE / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('画布不可用')
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6)
        if (dataUrl.length > MAX_BASE64_LEN) throw new Error('图片过大，请换一张小一点的表情')
        resolve(dataUrl)
      } catch (e: any) {
        reject(new Error((e && e.message) || '图片处理失败'))
      }
    }
    img.onerror = () => reject(new Error('图片读取失败'))
    img.src = src
  })
}

// ============================================
// 头像选图 + 裁剪模块（独立功能模块）
// 小程序端：chooseMedia 选图 → 预压缩 → AvatarCropper 裁剪 → canvas 输出 200x200
// H5 端：chooseMedia 选图 → canvas 等比缩放输出 dataURL（无裁剪交互）
// ============================================
import Taro from '@tarojs/taro'

const isWx = process.env.TARO_ENV === 'weapp'

// 裁剪输出尺寸与体积上限
const OUT_SIZE = 200
const MAX_BASE64_LEN = 200 * 1024

export function readBase64Wx(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const fs = Taro.getFileSystemManager()
    fs.readFile({
      filePath,
      encoding: 'base64',
      success: (res: any) => resolve(String(res.data || '')),
      fail: (err: any) => reject(new Error((err && err.errMsg) || '读取图片失败'))
    })
  })
}

/** 源图坐标下的裁剪区域（像素） */
export interface CropRect {
  sx: number
  sy: number
  sw: number
  sh: number
}

/** 选头像源图：小程序返回本地临时路径（已预压到 720px 宽）；H5 直接返回 dataURL */
export async function pickAvatarImage(): Promise<string> {
  const res = await Taro.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sourceType: ['album', 'camera'],
    sizeType: ['compressed']
  })
  const file = res.tempFiles && res.tempFiles[0]
  if (!file || !file.tempFilePath) throw new Error('未选择图片')
  if (!isWx) return compressH5(file.tempFilePath)
  let path = file.tempFilePath
  try {
    // 先把大图等比压到 720px 宽，避免几千像素原图拖卡裁剪层
    const c = await Taro.compressImage({ src: path, compressedWidth: 720 })
    if (c && c.tempFilePath) path = c.tempFilePath
  } catch {
    /* 低版本基础库不支持 compressedWidth，用原图 */
  }
  return path
}

/** H5：图片对象 + canvas 等比缩放到 480px 内，JPEG 0.8 导出 */
function compressH5(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, 480 / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('画布不可用')
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        if (dataUrl.length > MAX_BASE64_LEN) throw new Error('图片过大，请换一张小一点的')
        resolve(dataUrl)
      } catch (e: any) {
        reject(new Error((e && e.message) || '图片处理失败'))
      }
    }
    img.onerror = () => reject(new Error('图片读取失败'))
    img.src = src
  })
}

/**
 * 小程序端：按源图坐标把选区裁剪为 size x size JPEG dataURL
 * 依赖页面级隐藏 Canvas（type=2d, id=avatarCropCanvas）
 */
export function cropWeapp(src: string, rect: CropRect, size: number = 200): Promise<string> {
  const OUT_SIZE = size
  return new Promise((resolve, reject) => {
    const query = Taro.createSelectorQuery()
    query
      .select('#avatarCropCanvas')
      .fields({ node: true, size: true })
      .exec((res: any) => {
        const canvas = res && res[0] && res[0].node
        if (!canvas) {
          reject(new Error('画布初始化失败'))
          return
        }
        canvas.width = OUT_SIZE
        canvas.height = OUT_SIZE
        const ctx = canvas.getContext('2d')
        const img = canvas.createImage()
        img.onload = () => {
          try {
            ctx.clearRect(0, 0, OUT_SIZE, OUT_SIZE)
            ctx.drawImage(
              img,
              rect.sx,
              rect.sy,
              rect.sw,
              rect.sh,
              0,
              0,
              OUT_SIZE,
              OUT_SIZE
            )
            Taro.canvasToTempFilePath({
              canvas,
              fileType: 'jpg',
              quality: 0.85,
              success: (r: any) => {
                readBase64Wx(r.tempFilePath)
                  .then(b64 => {
                    if (b64.length > MAX_BASE64_LEN) {
                      reject(new Error('选区过大，请缩小选区重试'))
                      return
                    }
                    resolve(`data:image/jpeg;base64,${b64}`)
                  })
                  .catch(reject)
              },
              fail: (e: any) => reject(new Error((e && e.errMsg) || '裁剪失败'))
            } as any)
          } catch (e: any) {
            reject(new Error((e && e.message) || '裁剪失败'))
          }
        }
        img.onerror = () => reject(new Error('图片加载失败'))
        img.src = src
      })
  })
}

import { callFunction } from './cloud'
import type {
  UserInfo,
  PlanDoc,
  PlanItem,
  Checkin,
  CheckinType,
  Whisper,
  WhisperFeed,
  Sticker
} from '@/types'

/**
 * 业务 API 统一封装
 * 微信小程序端走云函数，其他端（H5 预览等）自动走 mock 数据
 */
export const api = {
  /** 登录，返回当前用户信息（含伴侣） */
  login: () => callFunction<UserInfo>('login'),

  /** 修改昵称 / 设置在一起的日期 */
  updateProfile: (nickname: string, anniversary?: string) =>
    callFunction<UserInfo>('updateProfile', { nickname, anniversary }),

  /** 更新自己的头像（传入压缩后的图片 dataURL） */
  updateAvatar: (avatar: string) => callFunction<UserInfo>('updateAvatar', { avatar }),

  /** 设置我给伴侣的备注（仅影响自己视角的显示） */
  updatePartnerRemark: (remark: string) =>
    callFunction<UserInfo>('updatePartnerRemark', { remark }),

  /** 通过邀请码绑定伴侣 */
  bindPartner: (code: string) => callFunction<UserInfo>('bindPartner', { code }),

  /** 获取某天的双人计划 */
  getPlans: (date: string) =>
    callFunction<{ mine: PlanDoc | null; partner: PlanDoc | null }>('getPlans', { date }),

  /** 保存我的计划表（覆盖式），保存即发送给对方 */
  savePlan: (date: string, items: PlanItem[]) =>
    callFunction<PlanDoc>('savePlan', { date, items }),

  /** 勾选/取消计划项完成状态 */
  togglePlanItem: (planId: string, itemId: string, done: boolean) =>
    callFunction<{ success: boolean }>('togglePlanItem', { planId, itemId, done }),

  /** 发送早安/晚安 */
  sendCheckin: (type: CheckinType, date: string) =>
    callFunction<Checkin>('sendCheckin', { type, date }),

  /** 获取最近 N 天的打卡记录 */
  getCheckins: (days: number) => callFunction<{ records: Checkin[] }>('getCheckins', { days }),

  /** 获取两人悄悄话列表 */
  getWhispers: () => callFunction<WhisperFeed>('getWhispers'),

  /** 把对方发来的未读悄悄话标记为已读 */
  markWhispersRead: () => callFunction<void>('markWhispersRead'),

  /** 撤回自己 5 分钟内发出的悄悄话 */
  recallWhisper: (id: string) => callFunction<void>('recallWhisper', { id }),

  /** 发送悄悄话（content 文本 / image 图片表情二选一或同时） */
  sendWhisper: (content: string, image?: string) =>
    callFunction<Whisper>('sendWhisper', { content, image }),

  /** 我的表情包收藏 */
  getStickers: () => callFunction<Sticker[]>('getStickers'),

  /** 收藏表情包（传入压缩后的图片 dataURL） */
  addSticker: (image: string) => callFunction<Sticker>('addSticker', { image }),

  /** 删除表情包收藏 */
  deleteSticker: (id: string) => callFunction<void>('deleteSticker', { id }),

  /** 悄悄话未读数（对方发给我且未读的消息条数） */
  getWhisperUnread: () => callFunction<number>('getWhisperUnread')
}

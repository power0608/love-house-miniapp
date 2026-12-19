import { mockState, MOCK_ME, mockId } from './mockBase'
import type { Whisper } from '@/types'

/** mock: 发送悄悄话 */
export default function sendWhisper(data?: { content?: string }): Whisper {
  const content = (data && data.content) || ''
  const record: Whisper = {
    _id: mockId('ws'),
    openid: MOCK_ME.openid,
    nickname: MOCK_ME.nickname,
    avatar: MOCK_ME.avatar,
    content,
    createTime: Date.now()
  }
  mockState.whispers.push(record)
  return { ...record }
}

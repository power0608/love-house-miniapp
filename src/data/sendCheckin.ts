import { mockState, MOCK_ME, mockDate, mockId } from './mockBase'
import type { Checkin, CheckinType } from '@/types'

/** mock: 早安/晚安打卡 */
export default function sendCheckin(data?: { type?: CheckinType; date?: string }): Checkin {
  const type = data?.type || 'morning'
  const date = data?.date || mockDate()
  const exist = mockState.checkins.find(c => c.openid === MOCK_ME.openid && c.type === type && c.date === date)
  if (exist) return { ...exist }
  const record: Checkin = {
    _id: mockId('ck'),
    openid: MOCK_ME.openid,
    nickname: MOCK_ME.nickname,
    avatar: MOCK_ME.avatar,
    type,
    date,
    createTime: Date.now()
  }
  mockState.checkins.push(record)
  return { ...record }
}

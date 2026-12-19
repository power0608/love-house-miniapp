import { MOCK_USER, MOCK_PARTNER, MOCK_BIND_TIME, mockDate } from './mockBase'
import type { UserInfo } from '@/types'

/** mock: 邀请码绑定伴侣 */
export default function bindPartner(): UserInfo {
  return {
    ...MOCK_USER,
    partner: { ...MOCK_PARTNER },
    bindTime: MOCK_BIND_TIME,
    inviteCode: `LOVE${Math.random().toString(36).slice(2, 4).toUpperCase()}${String(new Date(`${mockDate()} 00:00:00`).getDate()).padStart(2, '0')}`
  }
}

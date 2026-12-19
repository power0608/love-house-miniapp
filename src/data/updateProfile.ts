import { MOCK_USER } from './mockBase'

/** mock: 修改昵称 */
export default function updateProfile(data?: { nickname?: string }) {
  if (data && data.nickname) {
    MOCK_USER.nickname = data.nickname
  }
  return { ...MOCK_USER }
}

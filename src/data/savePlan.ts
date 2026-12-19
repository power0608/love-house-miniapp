import { mockState, MOCK_ME, mockDate, mockId } from './mockBase'
import type { PlanDoc, PlanItem } from '@/types'

/** mock: 保存我的计划表 */
export default function savePlan(data?: { date?: string; items?: PlanItem[] }): PlanDoc {
  const date = data?.date || mockDate()
  const items = data?.items || []
  const doc: PlanDoc = {
    _id: mockState.myPlan?._id || mockId('plan'),
    openid: MOCK_ME.openid,
    nickname: MOCK_ME.nickname,
    avatar: MOCK_ME.avatar,
    date,
    items,
    updateTime: Date.now()
  }
  mockState.myPlan = doc
  return { ...doc }
}

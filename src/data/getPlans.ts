import { mockState } from './mockBase'

/** mock: 获取某天双人计划 */
export default function getPlans() {
  return {
    mine: mockState.myPlan ? { ...mockState.myPlan } : null,
    partner: mockState.partnerPlan ? { ...mockState.partnerPlan } : null
  }
}

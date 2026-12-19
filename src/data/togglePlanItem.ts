import { mockState } from './mockBase'

/** mock: 勾选计划项 */
export default function togglePlanItem(data?: { planId?: string; itemId?: string; done?: boolean }) {
  const { itemId, done } = data || {}
  const plans = [mockState.myPlan, mockState.partnerPlan]
  for (const plan of plans) {
    if (!plan || !itemId) continue
    const target = plan.items.find(it => it.id === itemId)
    if (target) {
      target.done = done !== undefined ? done : !target.done
      plan.updateTime = Date.now()
      break
    }
  }
  return { success: true }
}

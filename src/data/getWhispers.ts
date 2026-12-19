import { mockState } from './mockBase'

/** mock: 获取悄悄话列表 */
export default function getWhispers() {
  return { list: mockState.whispers.map(w => ({ ...w })) }
}

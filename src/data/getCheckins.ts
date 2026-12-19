import { mockState } from './mockBase'

/** mock: 获取最近打卡记录 */
export default function getCheckins() {
  return { records: mockState.checkins.map(c => ({ ...c })) }
}

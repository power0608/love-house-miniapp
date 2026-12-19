const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const { planId, itemId, done } = event
    if (!planId || !itemId || typeof done !== 'boolean') {
      return { code: -1, message: '参数不完整', data: null }
    }

    const docRes = await db.collection('plans').doc(planId).get()
    const plan = docRes.data
    if (!plan) {
      return { code: -1, message: '计划不存在', data: null }
    }
    // 只允许计划主人操作
    if (plan._openid !== openid) {
      return { code: -1, message: '只能操作自己的计划', data: null }
    }

    const items = (plan.items || []).map(it =>
      it && it.id === itemId ? { ...it, done } : it
    )
    await db.collection('plans').doc(planId).update({
      data: { items, updateTime: Date.now() }
    })

    return { code: 0, message: 'success', data: { success: true } }
  } catch (err) {
    console.error('[togglePlanItem] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

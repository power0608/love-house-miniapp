const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const { date, items } = event
    if (!date || !Array.isArray(items)) {
      return { code: -1, message: '参数不完整', data: null }
    }
    if (items.length === 0) {
      return { code: -1, message: '计划不能为空', data: null }
    }
    if (items.length > 20) {
      return { code: -1, message: '计划项最多 20 条', data: null }
    }
    // 简单校验每项结构
    for (const it of items) {
      if (!it || typeof it.title !== 'string' || !it.title.trim()) {
        return { code: -1, message: '存在未填写内容的计划项', data: null }
      }
    }

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }
    if (!me.partnerOpenid) {
      return { code: -1, message: '请先绑定另一半再发送计划', data: null }
    }

    const now = Date.now()
    const existRes = await db.collection('plans').where({ _openid: openid, date }).get()
    const exist = existRes.data[0]

    if (exist) {
      await db.collection('plans').doc(exist._id).update({
        data: { items, updateTime: now }
      })
      return {
        code: 0,
        message: 'success',
        data: { ...exist, items, updateTime: now }
      }
    }

    const addRes = await db.collection('plans').add({
      data: { date, items, updateTime: now }
    })
    return {
      code: 0,
      message: 'success',
      data: {
        _id: addRes._id,
        openid,
        nickname: me.nickname,
        avatar: me.avatar,
        date,
        items,
        updateTime: now
      }
    }
  } catch (err) {
    console.error('[savePlan] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

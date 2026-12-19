const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const { type, date } = event
    if ((type !== 'morning' && type !== 'night') || !date) {
      return { code: -1, message: '参数不完整', data: null }
    }

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }
    if (!me.partnerOpenid) {
      return { code: -1, message: '请先绑定另一半', data: null }
    }

    // 同一天同一类型只允许一次
    const existRes = await db.collection('checkins').where({ _openid: openid, type, date }).get()
    if (existRes.data[0]) {
      return { code: 0, message: 'success', data: existRes.data[0] }
    }

    const now = Date.now()
    const addRes = await db.collection('checkins').add({
      data: { type, date, createTime: now }
    })

    return {
      code: 0,
      message: 'success',
      data: {
        _id: addRes._id,
        openid,
        nickname: me.nickname,
        avatar: me.avatar,
        type,
        date,
        createTime: now
      }
    }
  } catch (err) {
    console.error('[sendCheckin] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const date = event.date
    if (!date) {
      return { code: -1, message: '缺少日期参数', data: null }
    }

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }

    const openids = [openid]
    if (me.partnerOpenid) openids.push(me.partnerOpenid)

    const res = await db.collection('plans').where({ _openid: _.in(openids), date }).get()
    let mine = null
    let partner = null
    for (const doc of res.data) {
      if (doc._openid === openid) mine = doc
      else partner = doc
    }

    return { code: 0, message: 'success', data: { mine, partner } }
  } catch (err) {
    console.error('[getPlans] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

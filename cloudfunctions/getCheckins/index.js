const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

function formatDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const days = event.days || 7

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }

    const openids = [openid]
    if (me.partnerOpenid) openids.push(me.partnerOpenid)

    const start = new Date()
    start.setDate(start.getDate() - (days - 1))
    const startDate = formatDate(start)

    const res = await db
      .collection('checkins')
      .where({ _openid: _.in(openids), date: _.gte(startDate) })
      .orderBy('createTime', 'asc')
      .limit(200)
      .get()

    return { code: 0, message: 'success', data: { records: res.data } }
  } catch (err) {
    console.error('[getCheckins] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

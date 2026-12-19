const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async () => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }

    const openids = [openid]
    if (me.partnerOpenid) openids.push(me.partnerOpenid)

    const res = await db
      .collection('whispers')
      .where({ _openid: _.in(openids) })
      .orderBy('createTime', 'asc')
      .limit(200)
      .get()

    // 将对方发给我的未读消息标记为已读
    const unreadIds = res.data
      .filter(w => w._openid !== openid && !w.isRead)
      .map(w => w._id)
    if (unreadIds.length > 0) {
      try {
        await db.collection('whispers').where({ _id: _.in(unreadIds) }).update({ data: { isRead: true } })
      } catch (markErr) {
        console.error('[getWhispers] 标记已读失败:', markErr)
      }
    }

    return { code: 0, message: 'success', data: { list: res.data } }
  } catch (err) {
    console.error('[getWhispers] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

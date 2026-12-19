const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const content = (event.content || '').trim()
    if (!content) {
      return { code: -1, message: '内容不能为空', data: null }
    }
    if (content.length > 500) {
      return { code: -1, message: '内容最长 500 字', data: null }
    }

    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在', data: null }
    }
    if (!me.partnerOpenid) {
      return { code: -1, message: '请先绑定另一半', data: null }
    }

    const now = Date.now()
    const addRes = await db.collection('whispers').add({
      data: { content, isRead: false, createTime: now }
    })

    return {
      code: 0,
      message: 'success',
      data: {
        _id: addRes._id,
        openid,
        nickname: me.nickname,
        avatar: me.avatar,
        content,
        createTime: now
      }
    }
  } catch (err) {
    console.error('[sendWhisper] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

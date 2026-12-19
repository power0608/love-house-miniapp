const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const nickname = (event.nickname || '').trim()

    if (!nickname || nickname.length > 12) {
      return { code: -1, message: '昵称需为 1-12 个字符', data: null }
    }

    await db.collection('users').where({ _openid: openid }).update({ data: { nickname } })

    // 组装返回完整用户信息
    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    let partner = null
    if (me && me.partnerOpenid) {
      const pRes = await db.collection('users').where({ _openid: me.partnerOpenid }).get()
      if (pRes.data[0]) {
        partner = { openid: pRes.data[0]._openid, nickname: pRes.data[0].nickname, avatar: pRes.data[0].avatar }
      }
    }

    return {
      code: 0,
      message: 'success',
      data: {
        openid,
        nickname: me ? me.nickname : nickname,
        avatar: me ? me.avatar : '',
        inviteCode: me ? me.inviteCode : '',
        partner,
        bindTime: me ? me.bindTime || 0 : 0
      }
    }
  } catch (err) {
    console.error('[updateProfile] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

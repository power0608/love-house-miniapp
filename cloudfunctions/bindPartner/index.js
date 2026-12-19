const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID
    const code = (event.code || '').trim().toUpperCase()

    if (!code) {
      return { code: -1, message: '请输入邀请码', data: null }
    }

    // 查询我自己
    const meRes = await db.collection('users').where({ _openid: openid }).get()
    const me = meRes.data[0]
    if (!me) {
      return { code: -1, message: '用户不存在，请重新进入小程序', data: null }
    }

    // 按邀请码查对方
    const targetRes = await db.collection('users').where({ inviteCode: code }).get()
    const target = targetRes.data[0]
    if (!target) {
      return { code: -1, message: '邀请码不存在，请确认后再试', data: null }
    }
    if (target._openid === openid) {
      return { code: -1, message: '不能绑定自己哦', data: null }
    }
    if (me.partnerOpenid && me.partnerOpenid === target._openid) {
      return { code: -1, message: '你们已经绑定过啦', data: null }
    }

    // 双向绑定
    const bindTime = Date.now()
    await db.collection('users').where({ _openid: openid }).update({
      data: { partnerOpenid: target._openid, bindTime }
    })
    await db.collection('users').where({ _openid: target._openid }).update({
      data: { partnerOpenid: openid, bindTime }
    })
    console.log('[bindPartner] 绑定成功:', openid, '<->', target._openid)

    return {
      code: 0,
      message: 'success',
      data: {
        openid,
        nickname: me.nickname,
        avatar: me.avatar,
        inviteCode: me.inviteCode,
        partner: { openid: target._openid, nickname: target.nickname, avatar: target.avatar },
        bindTime
      }
    }
  } catch (err) {
    console.error('[bindPartner] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

const DEFAULT_AVATARS = [
  'https://picsum.photos/id/64/200/200',
  'https://picsum.photos/id/91/200/200',
  'https://picsum.photos/id/177/200/200',
  'https://picsum.photos/id/338/200/200',
  'https://picsum.photos/id/1027/200/200'
]

exports.main = async () => {
  try {
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID

    const users = db.collection('users')
    const mineRes = await users.where({ _openid: openid }).get()
    let me = mineRes.data[0]

    if (!me) {
      // 新用户：创建记录
      const avatar = DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)]
      const addRes = await users.add({
        data: {
          nickname: '亲爱的',
          avatar,
          inviteCode: genInviteCode(),
          partnerOpenid: '',
          bindTime: 0,
          createTime: db.serverDate()
        }
      })
      me = { _id: addRes._id, _openid: openid, nickname: '亲爱的', avatar, inviteCode: '', partnerOpenid: '', bindTime: 0 }
      // 重新读取以拿到生成的邀请码
      const again = await users.where({ _openid: openid }).get()
      me = again.data[0] || me
      console.log('[login] 新用户已创建:', openid)
    }

    let partner = null
    if (me.partnerOpenid) {
      const pRes = await users.where({ _openid: me.partnerOpenid }).get()
      if (pRes.data[0]) {
        partner = {
          openid: pRes.data[0]._openid,
          nickname: pRes.data[0].nickname,
          avatar: pRes.data[0].avatar
        }
      }
    }

    return {
      code: 0,
      message: 'success',
      data: {
        openid,
        nickname: me.nickname,
        avatar: me.avatar,
        inviteCode: me.inviteCode,
        partner,
        bindTime: me.bindTime || 0
      }
    }
  } catch (err) {
    console.error('[login] error:', err)
    return { code: -1, message: err.message || '服务异常', data: null }
  }
}

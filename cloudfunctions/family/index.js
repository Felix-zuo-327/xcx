const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  if (event.action === 'profile') {
    return { openid }
  }

  if (event.action === 'registerAccount') {
    const profile = {
      openid,
      nickname: event.nickname || '我',
      phone: event.phone || '',
      updatedAt: db.serverDate()
    }
    await db.collection('users').doc(openid).set({ data: profile })
    return { openid, registered: true }
  }

  if (event.action === 'createFamily') {
    const family = {
      name: event.name || '我们的小家',
      inviteCode: event.inviteCode || `FAM${Date.now().toString().slice(-6)}`,
      monthlyBudget: Number(event.monthlyBudget || 4200),
      ownerOpenid: openid,
      members: [{ openid, name: event.nickname || '我', role: 'owner' }],
      createdAt: db.serverDate()
    }
    const result = await db.collection('families').add({ data: family })
    return { familyId: result._id }
  }

  if (event.action === 'joinFamily') {
    const familyId = event.familyId
    const inviteCode = event.inviteCode
    const nickname = event.nickname || '家人'
    if (!familyId) return { error: 'missing familyId' }
    if (inviteCode) {
      const familyDoc = await db.collection('families').doc(familyId).get()
      if (familyDoc.data.inviteCode !== inviteCode) return { error: 'invalid inviteCode' }
    }
    await db.collection('families').doc(familyId).update({
      data: {
        members: db.command.push([{ openid, name: nickname, role: 'member' }])
      }
    })
    return { familyId }
  }

  if (event.action === 'openPremium') {
    const familyId = event.familyId
    if (!familyId) return { error: 'missing familyId' }
    await db.collection('families').doc(familyId).update({
      data: {
        premiumEnabled: true,
        premiumStartedAt: db.serverDate(),
        premiumSource: event.source || 'wechat-pay-placeholder'
      }
    })
    return { familyId, premiumEnabled: true }
  }

  if (event.action === 'exportMonthlyReport') {
    const familyId = event.familyId
    const month = event.month
    if (!familyId || !month) return { error: 'missing familyId or month' }
    return {
      familyId,
      month,
      status: 'pending',
      message: '上线后在这里读取账目并生成 CSV、Excel 或 PDF 文件。'
    }
  }

  return { error: 'unknown action' }
}

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event) => {
  const people = Number(event.people || 3)
  const budget = Number(event.budget || 80)
  const taste = event.taste || '家常'

  // 上线前可在这里接入真实 AI 服务：
  // 1. 从云函数环境变量读取 AI_API_BASE、AI_API_KEY、AI_MODEL
  // 2. 将人数、预算、口味和家中已有食材发给模型
  // 3. 返回统一的菜单结构给小程序页面
  return {
    source: 'fallback',
    message: 'AI 服务未配置，已返回兜底菜单。',
    menus: [
      {
        title: `${taste}三菜一汤`,
        people,
        cost: Math.min(Math.max(budget * 0.85, 30), budget),
        tags: ['预算内', taste],
        ingredients: ['鸡蛋', '青菜', '豆腐', '番茄'],
        reason: '这是未配置 AI 服务时的稳定兜底结果。'
      }
    ]
  }
}

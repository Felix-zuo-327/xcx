import { Button, Input, Switch, Text, View } from '@tarojs/components'
import Taro, { useShareAppMessage } from '@tarojs/taro'
import { useState } from 'react'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { monthlySummary, useAppState } from '../../services/store'
import { currentMonth, formatDateLabel } from '../../utils/date'
import { money, toNumber } from '../../utils/money'
import './index.css'

const premiumHighlights = [
  { value: '3步', label: '完成记账' },
  { value: '多人', label: '共享账本' },
  { value: '月报', label: '可导出' }
]
const launchItems = [
  { label: '微信登录', done: false, note: '上线接入', group: '必须接入' },
  { label: '云端同步', done: false, note: '云函数预留', group: '必须接入' },
  { label: '隐私协议', done: false, note: '后台配置', group: '必须接入' },
  { label: '微信支付', done: false, note: '高级版开通', group: '付费能力' },
  { label: 'AI 密钥', done: false, note: '菜单推荐', group: '付费能力' },
  { label: '广告位', done: false, note: '可选变现', group: '增长变现' }
]
const complianceItems = [
  '仅家庭成员可查看账本',
  '手机号用于账号识别',
  '导出前校验高级版',
  '支付和广告上线前接微信能力'
]
const revenueMetrics = [
  { value: '￥9.9', label: '月订阅' },
  { value: '月报', label: '付费入口' },
  { value: '家庭', label: '留存场景' }
]
const revenueSteps = [
  {
    label: '第一阶段',
    title: '高级版订阅',
    desc: '月报导出、预算提醒、家庭成员上限，先跑通稳定收入。'
  },
  {
    label: '第二阶段',
    title: '家庭协作留存',
    desc: '邀请家人、买菜清单、备忘同步，提升日常打开频率。'
  },
  {
    label: '第三阶段',
    title: '轻广告和年度包',
    desc: '广告只做可选补充，保持核心流程清爽高级。'
  }
]
const premiumCheckoutSteps = [
  {
    label: '确认价格',
    title: '￥9.9/月',
    desc: '购买前展示价格、扣费周期、核心权益和本地免费能力。'
  },
  {
    label: '微信支付',
    title: '上线接入',
    desc: '本地预览只模拟开通，正式版接微信支付、回调和订单状态。'
  },
  {
    label: '权益到账',
    title: '即时解锁',
    desc: '支付成功后解锁月报导出、预算提醒、更多成员和清爽无广告。'
  },
  {
    label: '退款处理',
    title: '状态回收',
    desc: '退款或未支付时关闭导出权益，保留用户已经记录的家庭数据。'
  }
]
const premiumTrustItems = [
  { title: '不影响基础记账', desc: '不开通也能继续本地记账、买菜和备忘。' },
  { title: '先确认再扣费', desc: '真实支付前必须展示价格、周期和权益。' },
  { title: '权益可核验', desc: '导出月报和预算提醒统一检查高级版状态。' }
]
const launchGroups = [
  { title: '必须接入', desc: '微信登录、云端同步、隐私协议' },
  { title: '付费能力', desc: '微信支付、权益校验、月报导出' },
  { title: '增长变现', desc: '家庭分享、可选广告、年度包预留' }
]
const publishAssets = [
  { title: '隐私材料', desc: '隐私协议、授权说明、数据用途' },
  { title: '支付材料', desc: '高级版权益、价格、退款说明' },
  { title: '审核材料', desc: '功能截图、测试账号、发布说明' }
]
const launchSprintItems = [
  { title: '功能截图', desc: '首页、记账、报表、买菜、菜单、我的家庭各准备 1 张', status: '待补图' },
  { title: '测试账号', desc: '准备可登录账号、邀请码和高级版演示状态', status: '待配置' },
  { title: '价格权益', desc: '明确月订阅价格、可用权益和退款说明', status: '已草拟' },
  { title: '隐私文案', desc: '说明家庭账本、手机号、导出数据的使用边界', status: '待上线' }
]
const auditRiskItems = [
  { title: '隐私授权', desc: '首次使用前展示协议，敏感信息需要明确用途。' },
  { title: '微信支付', desc: '高级版开通、权益校验和退款说明要在上线前打通。' },
  { title: '云端同步', desc: '家庭数据要按成员权限隔离，避免串账本。' },
  { title: 'AI/广告', desc: '菜单推荐密钥放服务端，广告保持可关闭和不打扰。' }
]
const auditCopyItems = [
  {
    title: '小程序简介',
    desc: '家庭记账、买菜清单、菜单推荐和家庭备忘一体化，帮助家庭成员共同管理日常收支和生活事项。'
  },
  {
    title: '测试说明',
    desc: '可使用本地演示账号进入，依次体验记一笔、报表查看、菜单加入买菜清单、买完并记账和家庭邀请码加入。'
  },
  {
    title: '付费说明',
    desc: '高级版预留月报导出、预算提醒、更多家庭成员和清爽无广告，上线前接入微信支付后再开放真实购买。'
  },
  {
    title: '隐私说明',
    desc: '账号信息用于识别家庭成员，记账、买菜和备忘数据仅用于家庭账本展示与同步，不向无关成员公开。'
  }
]
const publishReadyItems = [
  {
    title: '隐私协议草案',
    desc: '说明收集昵称、手机号、家庭账本、买菜清单和备忘内容，仅用于账号识别、家庭同步、月报生成和用户主动导出。'
  },
  {
    title: '授权提示',
    desc: '首次使用账号、家庭共享、月报导出和复制邀请时提示用途，用户拒绝后仍可使用本地记账和买菜清单。'
  },
  {
    title: '付费权益',
    desc: '高级版包含家庭月报导出、预算提醒、更多成员、AI 菜单联动和清爽无广告，真实扣费前必须二次确认。'
  },
  {
    title: '审核测试路径',
    desc: '首页进入记一笔保存流水，报表查看统计，菜单加入买菜清单，买完并记账，再到我的页复制邀请码模拟加入家庭。'
  }
]
const launchCheckItems = [
  { title: '功能截图', status: '待补图', progress: 60, desc: '首页、记账、报表、买菜和家庭共享需要各准备一张审核截图。' },
  { title: '测试账号', status: '待配置', progress: 50, desc: '需要准备可登录账号、家庭邀请码和高级版演示状态。' },
  { title: '隐私协议', status: '待接入', progress: 55, desc: '页面文案已整理，上线前要接入后台协议链接和授权弹窗。' },
  { title: '微信支付', status: '待开通', progress: 35, desc: '高级版权益已设计，真实支付、退款说明和权益校验仍需接入。' },
  { title: '云端同步', status: '待联调', progress: 40, desc: '本地共享流程可演示，上线前要接云函数和家庭权限隔离。' }
]
const acceptanceItems = [
  { title: '截图尺寸', desc: '至少准备 5 张 9:16 竖版截图，覆盖首页、记账、报表、买菜和我的家庭。' },
  { title: '测试账号格式', desc: '提供昵称、手机号或微信测试号、家庭邀请码，并注明是否已模拟高级版。' },
  { title: '支付校验', desc: '购买前展示价格和权益，购买后校验高级版权限，退款和未支付状态不能导出月报。' },
  { title: '云同步隔离', desc: '每个家庭只读自己的账本、买菜和备忘，成员退出后不能继续访问历史共享数据。' }
]
const integrationBoundaryItems = [
  { title: '微信登录', current: '本地模拟', required: '上线必接', desc: '当前用昵称和手机号模拟账号，上线前要换成微信授权登录并保存 openid。' },
  { title: '云端同步', current: '本地缓存', required: '上线必接', desc: '当前数据保存在本地，上线前要接云数据库、家庭权限和成员隔离。' },
  { title: '微信支付', current: '模拟开通', required: '上线必接', desc: '当前按钮只模拟高级版，上线前要接支付回调、权益校验和退款状态。' },
  { title: 'AI 菜单', current: '规则推荐', required: '服务端接入', desc: '当前菜单为内置推荐，上线后密钥必须放服务端，避免暴露给前端。' },
  { title: '广告位', current: '仅预留', required: '可选接入', desc: '当前不展示广告，上线后仅在非核心流程中加入可关闭广告位。' }
]
const integrationRoadmapItems = [
  { step: '第一步', title: '微信登录 + 云同步', desc: '先让账号和家庭账本真实可同步，保证记账、买菜、备忘不会丢。' },
  { step: '第二步', title: '支付权益', desc: '再接高级版支付、月报导出和预算提醒，跑通第一条收入链路。' },
  { step: '第三步', title: 'AI 菜单', desc: '把菜单推荐迁到服务端，保护密钥，并和买菜清单继续闭环。' },
  { step: '第四步', title: '广告位', desc: '最后只在非核心流程接可关闭广告，避免影响年轻化和高级感体验。' }
]
const launchSummaryItems = [
  { title: '材料准备', status: '基本成型', desc: '审核文案、隐私草案、付费说明和截图清单已经集中整理。' },
  { title: '接入能力', status: '待接入', desc: '微信登录、云同步、微信支付仍是正式提交前的关键动作。' },
  { title: '审核路径', status: '可演示', desc: '记账、报表、菜单到买菜、家庭加入和高级版路径已经串起来。' },
  { title: '盈利闭环', status: '已预留', desc: '高级版、月报导出、预算提醒、AI 菜单和广告位有清晰顺序。' }
]
const shareBenefits = [
  { title: '共同记账', desc: '每位成员的流水都会汇到同一份月报。' },
  { title: '买菜同步', desc: '菜单变成清单，家人打开就能继续买。' },
  { title: '备忘提醒', desc: '缴费、家务和采购提醒会置顶到首页。' }
]
const familyPermissionItems = [
  { title: '账本可见', desc: '成员只查看当前家庭的收支和预算。' },
  { title: '清单共管', desc: '买菜、食材和入账会同步到同一账本。' },
  { title: '备忘协作', desc: '置顶事项完成后，全家状态保持一致。' }
]
const accountAccessItems = [
  { title: '微信登录', status: '上线必接', desc: '正式版使用微信授权识别用户，本地预览先用昵称模拟。' },
  { title: '云端同步', status: '待联调', desc: '家庭账本、买菜和备忘需要同步到云端，保证换设备不丢。' },
  { title: '隐私授权', status: '需弹窗', desc: '首次使用前说明昵称、手机号和家庭数据用途。' },
  { title: '家庭权限', status: '需隔离', desc: '每个家庭只访问自己的账本，退出后不能继续看共享数据。' }
]
const privacySubmitItems = [
  { title: '收集信息', desc: '昵称、手机号、家庭账本、买菜清单、菜单偏好、家庭备忘。' },
  { title: '使用目的', desc: '用于账号识别、家庭同步、预算统计、月报生成和用户主动分享导出。' },
  { title: '授权时机', desc: '创建账号、加入家庭、复制邀请、导出月报和开启高级版前提示用途。' },
  { title: '用户控制', desc: '拒绝授权后仍可本地记账；删除记录后同步解除买菜入账关联。' }
]
const auditPathItems = [
  { title: '账号路径', desc: '我的页创建账号，查看账号接入状态和家庭邀请码。' },
  { title: '核心路径', desc: '首页进入记一笔保存流水，再到报表查看预算和分类变化。' },
  { title: '生活路径', desc: '菜单加入买菜清单，买菜页买完并记账，报表出现买菜入账。' },
  { title: '共享路径', desc: '复制邀请或模拟加入家庭，查看协作权限和协作回执。' }
]
const submissionPackItems = [
  { title: '测试账号', desc: '昵称使用“小满”，手机号可留空；审核说明中注明本地演示账号，无真实短信验证。' },
  { title: '家庭邀请码', desc: '使用 FAMILY2026，审核员可在我的页输入邀请码模拟加入家庭。' },
  { title: '高级版状态', desc: '本地可模拟开通高级版，正式上线前再接微信支付和订单回调。' },
  { title: '截图路径', desc: '准备首页、记账、报表、买菜、菜单、我的家庭 6 张竖版截图。' },
  { title: '上传方式', desc: '用微信开发者工具导入本项目，appid 替换为正式小程序 AppID，上传 dist 目录。' }
]
const screenshotChecklistItems = [
  { title: '首页', route: '/pages/home/index', focus: '今日指挥台、预算进度、快速记账入口', status: '待截图' },
  { title: '记账', route: '/pages/entry/index', focus: '金额录入、分类选择、保存前预算预览', status: '待截图' },
  { title: '报表', route: '/pages/records/index', focus: '本月家庭复盘、分类占比、月报导出入口', status: '待截图' },
  { title: '买菜', route: '/pages/shopping/index', focus: '采购清单、常买补货、买完并记账回执', status: '待截图' },
  { title: '菜单', route: '/pages/menu/index', focus: '晚餐行动台、菜单推荐、加入买菜清单', status: '待截图' },
  { title: '我的家庭', route: '/pages/profile/index', focus: '审核账号快通道、家庭共享、发布控制台', status: '待截图' }
]
const launchFocusItems = [
  { value: '6张', label: '素材清单', desc: '首页、记账、报表、买菜、菜单、我的家庭' },
  { value: 'FAMILY2026', label: '家庭邀请码', desc: '审核员可直接模拟加入家庭' },
  { value: '3项', label: '接入待办', desc: '微信登录、云同步、微信支付' }
]
const releaseNextLabelMap: Record<string, string> = {
  微信登录: '登录方式',
  云端同步: '同步保护',
  隐私协议: '隐私说明',
  微信支付: '权益开通',
  'AI 密钥': '菜单能力',
  广告位: '可选增值位'
}
const launchPanelTabs = ['总览', '提交包', '隐私审核', '接入路线'] as const
type LaunchPanelTab = (typeof launchPanelTabs)[number]
const releaseConsoleTabs = ['审核快通道', '接入清单', '变现材料'] as const
type ReleaseConsoleTab = (typeof releaseConsoleTabs)[number]
const auditDemoNickname = '审核员小满'
const auditDemoPhone = '13800000000'

export default function ProfilePage() {
  const { state, actions } = useAppState()
  const [familyName, setFamilyName] = useState(state.family.name)
  const [budget, setBudget] = useState(String(state.family.monthlyBudget))
  const [nickname, setNickname] = useState(state.account.nickname)
  const [phone, setPhone] = useState(state.account.phone)
  const [joinCode, setJoinCode] = useState('')
  const [memoContent, setMemoContent] = useState('')
  const [memoTag, setMemoTag] = useState('家庭')
  const [memoPinned, setMemoPinned] = useState(true)
  const [reportRelayReceiptVisible, setReportRelayReceiptVisible] = useState(false)
  const [auditPackVisible, setAuditPackVisible] = useState(false)
  const [releaseDetailsVisible, setReleaseDetailsVisible] = useState(false)
  const [releaseConsoleTab, setReleaseConsoleTab] = useState<ReleaseConsoleTab>('审核快通道')
  const [launchPanelTab, setLaunchPanelTab] = useState<LaunchPanelTab>('总览')
  const [lastMemoReceipt, setLastMemoReceipt] = useState<{
    content: string
    tag: string
    pinned: boolean
  } | null>(null)
  const launchStatusItems = launchItems.map((item) => ({
    ...item,
    done:
      item.label === '微信登录'
        ? state.account.registered
        : item.label === '云端同步'
          ? state.account.synced
          : item.label === '微信支付'
            ? state.family.premiumEnabled
            : false
  }))
  const launchReadyCount = launchStatusItems.filter((item) => item.done).length
  const launchReadyPercent = Math.round((launchReadyCount / launchStatusItems.length) * 100)
  const launchNextItems = launchStatusItems.filter((item) => !item.done).slice(0, 2)
  const releaseNextText = launchNextItems.map((item) => releaseNextLabelMap[item.label] || item.label).join('、') || '家庭资料'
  const launchCheckPercent = Math.round(
    launchCheckItems.reduce((total, item) => total + item.progress, 0) / launchCheckItems.length
  )
  const familyReadySteps = [
    { label: '账号', done: state.account.registered },
    { label: '邀请', done: state.family.members.length > 1 },
    { label: '同步', done: state.account.synced },
    { label: '权限', done: state.family.members.length > 1 }
  ]
  const familyReadyCount = familyReadySteps.filter((item) => item.done).length
  const familyReadyPercent = Math.round((familyReadyCount / familyReadySteps.length) * 100)
  const accountAccessDoneCount = [state.account.registered, state.account.synced, state.family.members.length > 1].filter(Boolean).length
  const accountAccessPercent = Math.round((accountAccessDoneCount / 4) * 100)
  const todoMemos = state.memos.filter((memo) => !memo.done)
  const pinnedMemos = state.memos.filter((memo) => memo.pinned && !memo.done)
  const profileMonth = currentMonth()
  const profileMonthRecords = state.records.filter((record) => record.date.startsWith(profileMonth))
  const profileMonthSummary = monthlySummary(state, profileMonth)
  const profileExpenseRecords = profileMonthRecords.filter((record) => record.type === 'expense')
  const profileBudgetPercent = Math.round(profileMonthSummary.budgetRate * 100)
  const profileShareRelayItems = [
    {
      value: `${profileMonthRecords.length} 条`,
      label: '月报素材',
      desc: '家人记的每一笔都会汇总'
    },
    {
      value: money(profileMonthSummary.expense),
      label: '本月支出',
      desc: `预算已用 ${profileBudgetPercent}%`
    },
    {
      value: state.family.premiumEnabled ? '可分享' : '可预览',
      label: '分享状态',
      desc: state.family.premiumEnabled ? '适合发给家人复盘' : '开通后可导出月报'
    }
  ]
  const profileShareRelaySteps = [
    {
      title: '家人记账',
      desc: `${state.family.members.length} 位成员一起补齐收入、支出和买菜。`
    },
    {
      title: '月报整理',
      desc: `${profileMonthRecords.length} 条流水自动变成家庭复盘。`
    },
    {
      title: '分享复盘',
      desc: state.family.premiumEnabled ? '高级版已开通，可以把结论发给家人。' : '先预览内容，开通后再导出分享。'
    }
  ]
  const profileReportShareLines = [
    `${state.family.name} ${profileMonth} 家庭月报`,
    `本月收入 ${money(profileMonthSummary.income)}，支出 ${money(profileMonthSummary.expense)}，结余 ${money(profileMonthSummary.balance)}。`,
    `共整理 ${profileMonthRecords.length} 条流水，预算已用 ${profileBudgetPercent}%。`,
    state.family.premiumEnabled ? '高级版已解锁，可继续导出和分享月报。' : '当前为月报预览，开通高级版后可正式导出分享。'
  ]
  const profileReportShareText = profileReportShareLines.join('\n')
  const memoCollabStats = [
    { value: todoMemos.length, label: '待办备忘' },
    { value: pinnedMemos.length, label: '首页置顶' },
    { value: state.family.members.length, label: '可见成员' }
  ]
  const memoQuickTemplates = [
    { content: '周末检查水电燃气账单', tag: '缴费' },
    { content: '明早顺手倒垃圾', tag: '家务' },
    { content: '下次买菜补鸡蛋和牛奶', tag: '采购' }
  ]
  const getProfileName = (name: string) => name.replace(/^审核员/, '') || name
  const displayAccountName = getProfileName(state.account.nickname)
  const profileFamilySignalItems = [
    {
      value: `${state.family.members.length}人`,
      label: '同账本',
      desc: state.family.members.length > 1 ? '家人已经能一起看账本' : '复制邀请码即可邀请'
    },
    {
      value: `${todoMemos.length}条`,
      label: '待办',
      desc: pinnedMemos.length > 0 ? `${pinnedMemos.length} 条已置顶到首页` : '可添加缴费和采购提醒'
    },
    {
      value: state.family.premiumEnabled ? '可导出' : '可预览',
      label: '月报',
      desc: state.family.premiumEnabled ? '适合发给家人复盘' : '开通后分享家庭月报'
    }
  ]
  const profileFocusItems = [
    {
      value: `${familyReadyPercent}%`,
      label: '协作准备',
      desc: `${state.family.members.length} 位成员，${todoMemos.length} 条待办备忘`
    },
    {
      value: todoMemos.length,
      label: '家庭备忘',
      desc: pinnedMemos.length > 0 ? `${pinnedMemos.length} 条首页置顶` : '暂无置顶提醒'
    },
    {
      value: state.family.premiumEnabled ? '已开通' : '待开通',
      label: '高级版',
      desc: state.family.premiumEnabled ? '月报和提醒已解锁' : '可演示月报权益'
    }
  ]
  const profileNextItems = [
    {
      title: '邀请家人',
      value: `${state.family.members.length} 人`,
      desc: state.family.members.length > 1 ? '家人已在同一个账本里，可以继续接力处理清单。' : '复制邀请码，让家人一起看账本和买菜清单。',
      action: '去邀请'
    },
    {
      title: '添加备忘',
      value: `${todoMemos.length} 条`,
      desc: '缴费、家务、采购提醒可以置顶到首页，全家都能看到。',
      action: '去添加'
    },
    {
      title: '家庭预算',
      value: money(state.family.monthlyBudget),
      desc: '预算会影响首页状态、记账提醒和月报复盘。',
      action: '去设置'
    }
  ]
  const profileFlowItems = [
    {
      label: '共享',
      value: `${state.family.members.length} 人`,
      desc: '先让家人一起用'
    },
    {
      label: '权益',
      value: state.family.premiumEnabled ? '已解锁' : '月报包',
      desc: state.family.premiumEnabled ? '高级版已生效' : '家庭省钱助手'
    },
    {
      label: '发布',
      value: `${launchReadyPercent}%`,
      desc: '材料继续补齐'
    }
  ]
  const launchSubmitChecks = [
    {
      title: '审核截图',
      status: '待补图',
      done: false,
      desc: '首页、记账、报表、买菜、菜单、我的家庭各准备 1 张竖版截图。',
      next: '先按完整演示路径截图'
    },
    {
      title: '测试账号',
      status: state.account.registered ? '可演示' : '待创建',
      done: state.account.registered,
      desc: state.account.registered
        ? `${state.account.nickname} 和邀请码 ${state.family.inviteCode} 可写入审核说明。`
        : `创建账号后，配合邀请码 ${state.family.inviteCode} 给审核员走完整路径。`,
      next: state.account.registered ? '补进提交说明' : '先创建账号'
    },
    {
      title: '隐私材料',
      status: '已整理',
      done: true,
      desc: '收集信息、使用目的、授权时机和用户控制已经集中成稿。',
      next: '上线前接后台协议链接'
    },
    {
      title: '支付接入',
      status: state.family.premiumEnabled ? '可演示' : '待演示',
      done: state.family.premiumEnabled,
      desc: state.family.premiumEnabled ? '高级版权益可演示，正式版仍需接微信支付。' : '先跑通高级版演示，再接支付回调和退款状态。',
      next: '接微信支付和权益校验'
    }
  ]
  const launchSubmitReadyCount = launchSubmitChecks.filter((item) => item.done).length
  const auditAccountItems = [
    {
      value: state.account.registered ? state.account.nickname : auditDemoNickname,
      label: '测试昵称',
      desc: state.account.registered ? '已写入本地演示账号。' : '一键准备后可直接写入审核说明。'
    },
    {
      value: state.account.phone || auditDemoPhone,
      label: '演示手机号',
      desc: '仅用于本地演示，无短信验证。'
    },
    {
      value: state.family.inviteCode,
      label: '家庭邀请码',
      desc: `${state.family.members.length} 位成员，审核员可模拟加入。`
    }
  ]
  const auditAccountSteps = [
    { index: '1', title: '准备账号', desc: '写入审核昵称和演示手机号。' },
    { index: '2', title: '加入家庭', desc: '使用邀请码模拟家人加入共享账本。' },
    { index: '3', title: '开通权益', desc: '打开高级版演示状态，方便核对付费入口。' }
  ]

  useShareAppMessage(() => ({
    title: `邀请你加入「${state.family.name}」家庭账本`,
    path: '/pages/profile/index?join=family-1'
  }))

  function saveFamily() {
    actions.updateFamily(familyName.trim() || '我们的小家', toNumber(budget) || 1)
    Taro.showToast({ title: '已保存家庭设置', icon: 'success' })
  }

  function addMemo() {
    if (!memoContent.trim()) {
      Taro.showToast({ title: '请输入备忘内容', icon: 'none' })
      return
    }

    actions.addMemo({
      content: memoContent.trim(),
      tag: memoTag.trim() || '家庭',
      pinned: memoPinned
    })
    setLastMemoReceipt({
      content: memoContent.trim(),
      tag: memoTag.trim() || '家庭',
      pinned: memoPinned
    })
    setMemoContent('')
    Taro.showToast({ title: '已添加备忘', icon: 'success' })
  }

  function registerAccount() {
    if (!nickname.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    actions.registerAccount(nickname.trim(), phone.trim())
    Taro.showToast({ title: '账号已准备好', icon: 'success' })
  }

  function prepareAuditDemo() {
    setNickname(auditDemoNickname)
    setPhone(auditDemoPhone)
    setJoinCode(state.family.inviteCode)
    actions.registerAccount(auditDemoNickname, auditDemoPhone)
    actions.simulateJoinFamily(state.family.inviteCode)
    actions.openPremium()
    Taro.showToast({ title: '审核演示已准备', icon: 'success' })
  }

  function openPremium() {
    actions.openPremium()
    Taro.showToast({ title: '高级版已开通', icon: 'success' })
  }

  function inviteFallback() {
    if (process.env.TARO_ENV !== 'h5') return

    actions.simulateJoinFamily(state.family.inviteCode)
    Taro.showToast({ title: '已模拟家人加入', icon: 'success' })
  }

  async function copyInviteCode() {
    const text = `加入「${state.family.name}」家庭账本，邀请码：${state.family.inviteCode}`
    try {
      if (process.env.TARO_ENV === 'h5' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        Taro.showToast({ title: '邀请已复制', icon: 'success' })
        return
      }
    } catch {
      Taro.showToast({ title: '请手动复制邀请码', icon: 'none' })
      return
    }

    Taro.showToast({ title: state.family.inviteCode, icon: 'none' })
  }

  async function copyProfileReport() {
    setReportRelayReceiptVisible(true)

    try {
      if (process.env.TARO_ENV === 'h5' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(profileReportShareText)
        Taro.showToast({ title: '月报已复制', icon: 'success' })
        return
      }

      await Taro.setClipboardData({ data: profileReportShareText })
    } catch {
      Taro.showToast({ title: '月报已展开', icon: 'none' })
    }
  }

  async function copyAuditPack() {
    const text = auditCopyItems.map((item) => `${item.title}：${item.desc}`).join('\n')
    try {
      if (process.env.TARO_ENV === 'h5' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        setAuditPackVisible(true)
        Taro.showToast({ title: '审核文案已复制', icon: 'success' })
        return
      }

      await Taro.setClipboardData({ data: text })
      setAuditPackVisible(true)
    } catch {
      setAuditPackVisible(true)
      Taro.showToast({ title: '请手动复制文案', icon: 'none' })
    }
  }

  async function copyScreenshotChecklist() {
    const text = screenshotChecklistItems.map((item, index) => `${index + 1}. ${item.title}：${item.focus}`).join('\n')
    try {
      if (process.env.TARO_ENV === 'h5' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        Taro.showToast({ title: '截图清单已复制', icon: 'success' })
        return
      }

      await Taro.setClipboardData({ data: text })
    } catch {
      Taro.showToast({ title: '请手动复制清单', icon: 'none' })
    }
  }

  function openScreenshotPage(route: string) {
    if (route === '/pages/profile/index') {
      Taro.pageScrollTo({ selector: '.launch-sprint-card', duration: 260 })
      return
    }

    Taro.switchTab({ url: route })
  }

  function joinByCode() {
    if (joinCode.trim() !== state.family.inviteCode) {
      Taro.showToast({ title: '邀请码不正确', icon: 'none' })
      return
    }

    actions.simulateJoinFamily(joinCode.trim())
    setJoinCode('')
    Taro.showToast({ title: '已加入家庭', icon: 'success' })
  }

  function handleProfileNextAction(title: string) {
    if (title === '邀请家人') {
      inviteFallback()
      return
    }

    if (title === '添加备忘') {
      Taro.pageScrollTo({ selector: '.memo-form-card', duration: 260 })
      return
    }

    Taro.pageScrollTo({ selector: '.family-profile-card', duration: 260 })
  }

  return (
    <View className='page immersive-page profile-immersive-page'>
      <ImmersiveBackdrop variant='profile' />
      <View className='hero immersive-hero profile-immersive-hero'>
        <Text className='hero-kicker'>我的家庭</Text>
        <Text className='hero-title'>{state.family.name}</Text>
        <Text className='hero-subtitle'>
          {state.family.members.length} 位成员共享账本，本月预算 {money(state.family.monthlyBudget)}。
        </Text>
        <View className='hero-depth-panel profile-depth-panel'>
          <Text className='hero-depth-kicker'>家庭空间</Text>
          <Text className='hero-depth-value'>{familyReadyPercent}% 协作度</Text>
          <Text className='hero-depth-sub'>账本、买菜和备忘在这里一起交接。</Text>
        </View>
      </View>

      <View className='section immersive-release-note profile-family-signal'>
        <View className='profile-family-signal-main'>
          <Text className='command-eyebrow'>家庭共享状态</Text>
          <Text className='immersive-release-title'>
            {state.family.members.length > 1 ? '家人已经在同一个账本里接力' : '先邀请家人，把日常账本连起来'}
          </Text>
          <Text className='immersive-release-sub'>
            邀请码 {state.family.inviteCode} 已准备，买菜清单、备忘和月报都能继续同步给家人。
          </Text>
        </View>
        <View className='profile-family-signal-grid'>
          {profileFamilySignalItems.map((item) => (
            <View className='profile-family-signal-item' key={item.label}>
              <Text className='profile-family-signal-value'>{item.value}</Text>
              <Text className='profile-family-signal-label'>{item.label}</Text>
              <Text className='profile-family-signal-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section command-card profile-command'>
        <View>
          <Text className='command-eyebrow'>账号状态</Text>
          <Text className='command-title'>
            {state.account.registered ? `${displayAccountName} 已加入家庭` : '先创建账号，再邀请家人一起用'}
          </Text>
          <Text className='command-sub'>
            {state.account.synced ? '当前已开启家庭同步。' : '当前可以用家庭账本完成记账、买菜和备忘协作。'}
          </Text>
        </View>
        <View className='member-strip'>
          {state.family.members.slice(0, 4).map((member) => (
            <View className='member-avatar' key={member.id}>
              {getProfileName(member.name).slice(0, 1)}
            </View>
          ))}
        </View>
      </View>

      <View className='section profile-glass-hub'>
        <View className='profile-glass-main'>
          <Text className='command-eyebrow'>家庭控制台</Text>
          <Text className='profile-glass-title'>先看家人、备忘和权益</Text>
          <Text className='profile-glass-sub'>
            把谁在一起管、今天有什么待办、月报权益是否可用放在前面。
          </Text>
          <View className='profile-invite-strip'>
            <View>
              <Text className='profile-invite-label'>家庭邀请码</Text>
              <Text className='profile-invite-code'>{state.family.inviteCode}</Text>
            </View>
            <View className='profile-invite-copy' data-testid='profile-hero-copy-invite' onClick={copyInviteCode}>
              复制
            </View>
          </View>
          <View className='profile-glass-actions'>
            <Button
              className='profile-glass-btn profile-glass-btn-dark'
              openType='share'
              onClick={inviteFallback}
            >
              邀请家人
            </Button>
            <Button className='profile-glass-btn' onClick={() => Taro.pageScrollTo({ selector: '.memo-form-card', duration: 260 })}>
              添加备忘
            </Button>
            <Button className='profile-glass-btn' onClick={openPremium}>
              {state.family.premiumEnabled ? '查看权益' : '了解权益'}
            </Button>
          </View>
          <View className='profile-flow-bridge'>
            {profileFlowItems.map((item, index) => (
              <View className={index === 0 ? 'profile-flow-node profile-flow-node-active' : 'profile-flow-node'} key={item.label}>
                <Text className='profile-flow-label'>{item.label}</Text>
                <Text className='profile-flow-value'>{item.value}</Text>
                <Text className='profile-flow-desc'>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className='profile-glass-grid'>
          {profileFocusItems.map((item, index) => (
            <View className={index === 0 ? 'profile-glass-item profile-glass-item-active' : 'profile-glass-item'} key={item.label}>
              <Text className='profile-glass-value'>{item.value}</Text>
              <Text className='profile-glass-label'>{item.label}</Text>
              <Text className='profile-glass-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section profile-next-panel'>
        <View className='profile-next-main'>
          <Text className='command-eyebrow'>今日家庭安排</Text>
          <Text className='profile-next-title'>先把邀请、备忘和预算收好</Text>
          <Text className='profile-next-sub'>
            家庭页优先服务日常协作，打开就能继续处理家里的事。
          </Text>
        </View>
        <View className='profile-next-grid'>
          {profileNextItems.map((item, index) => (
            <View className={index === 0 ? 'profile-next-item profile-next-item-active' : 'profile-next-item'} key={item.title}>
              <View>
                <Text className='profile-next-value'>{item.value}</Text>
                <Text className='profile-next-label'>{item.title}</Text>
                <Text className='profile-next-desc'>{item.desc}</Text>
              </View>
              <Button className='profile-next-btn' onClick={() => handleProfileNextAction(item.title)}>
                {item.action}
              </Button>
            </View>
          ))}
        </View>
      </View>

      <View className='section family-share-card'>
        <View className='family-share-main'>
          <View className='family-share-head'>
            <View>
              <Text className='command-eyebrow'>家庭同享</Text>
              <Text className='family-share-title'>把账本、买菜和备忘一起同步给家人</Text>
              <Text className='family-share-sub'>邀请码 {state.family.inviteCode}，家人加入后可以一起看账本、清单和备忘。</Text>
            </View>
            <Text className='family-share-state'>{familyReadyPercent}% 协作准备</Text>
          </View>
          <View className='family-share-grid'>
            {profileFamilySignalItems.map((item) => (
              <View className='family-share-item' key={item.label}>
                <Text className='family-share-value'>{item.value}</Text>
                <Text className='family-share-label'>{item.label}</Text>
                <Text className='family-share-desc'>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>
        <Button className='primary-btn family-share-btn' openType='share' onClick={inviteFallback}>
          邀请家人
        </Button>
      </View>

      <View className='section family-report-relay' data-testid='profile-report-relay'>
        <View className='family-report-main'>
          <View className='family-report-head'>
            <View>
              <Text className='command-eyebrow'>月报分享接力</Text>
              <Text className='family-report-title'>
                {state.family.premiumEnabled ? '月报已经能分享，全家一起复盘更自然' : '邀请家人后，月报才真的有家庭感'}
              </Text>
              <Text className='family-report-sub'>
                本月已有 {profileMonthRecords.length} 条流水、{profileExpenseRecords.length} 笔支出，结余 {money(profileMonthSummary.balance)}。把这些结论发给家人，预算和买菜就不会只靠一个人记着。
              </Text>
            </View>
            <Text className='family-report-state'>{profileMonthRecords.length} 条已整理</Text>
          </View>
          <View className='family-report-actions'>
            <Button
              className='family-report-btn family-report-btn-dark'
              data-testid='profile-report-open'
              onClick={() => Taro.navigateTo({ url: '/pages/records/index' })}
            >
              查看月报
            </Button>
            <Button
              className='family-report-btn'
              data-testid='profile-report-next'
              onClick={state.family.premiumEnabled ? copyProfileReport : openPremium}
            >
              {state.family.premiumEnabled ? '复制月报' : '开通导出'}
            </Button>
          </View>
          {reportRelayReceiptVisible && (
            <View className='family-report-copy' data-testid='profile-report-copy-preview'>
              <View className='family-report-copy-head'>
                <View>
                  <Text className='family-report-copy-title'>分享稿已准备好</Text>
                  <Text className='family-report-copy-sub'>复制失败时也可以直接长按选中，发给家人一起复盘。</Text>
                </View>
                <Text className='family-report-copy-badge'>
                  {state.family.premiumEnabled ? '可直接发家人' : '先预览再开通'}
                </Text>
              </View>
              <View className='family-report-copy-body'>
                {profileReportShareLines.map((line) => (
                  <Text className='family-report-copy-line' key={line}>
                    {line}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>
        <View className='family-report-side'>
          <View className='family-report-side-panel'>
            <Text className='family-report-side-kicker'>分享概览</Text>
            <View className='family-report-stat-grid'>
              {profileShareRelayItems.map((item) => (
                <View className='family-report-stat' key={item.label}>
                  <Text className='family-report-value'>{item.value}</Text>
                  <Text className='family-report-label'>{item.label}</Text>
                  <Text className='family-report-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
          </View>
          <View className='family-report-side-panel'>
            <Text className='family-report-side-kicker'>发给家人的顺序</Text>
            <View className='family-report-steps'>
              {profileShareRelaySteps.map((item, index) => (
                <View className='family-report-step' key={item.title}>
                  <Text className='family-report-step-index'>{index + 1}</Text>
                  <View>
                    <Text className='family-report-step-title'>{item.title}</Text>
                    <Text className='family-report-step-desc'>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      <View className='section family-collab-card'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>共享价值</Text>
            <Text className='family-collab-title'>不只是邀请，是全家一起把日子理顺</Text>
          </View>
          <Text className='family-collab-state'>{state.family.members.length} 人协作中</Text>
        </View>
        <Text className='family-collab-sub'>
          记账、买菜、备忘和月报会汇到同一个家庭节奏里，不需要再靠一个人来回提醒。
        </Text>
        <View className='family-collab-grid'>
          {shareBenefits.map((item) => (
            <View className='family-collab-item' key={item.title}>
              <Text className='family-collab-item-title'>{item.title}</Text>
              <Text className='family-collab-item-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section family-permission-card'>
        <View className='family-permission-head'>
          <View>
            <Text className='command-eyebrow'>协作权限</Text>
            <Text className='family-permission-title'>把协作边界说清楚，家人用起来才安心</Text>
            <Text className='family-permission-sub'>
              当前协作准备度 {familyReadyPercent}%，这里重点说明谁能看什么、谁能一起处理什么。
            </Text>
          </View>
          <Text className='family-permission-state'>{familyReadyPercent}% 协作规则已整理</Text>
        </View>
        <View className='family-permission-grid'>
          {familyPermissionItems.map((item) => (
            <View className='family-permission-item' key={item.title}>
              <Text className='family-permission-item-title'>{item.title}</Text>
              <Text className='family-permission-item-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
        <View className='family-permission-tail'>
          <View className='family-ready-steps'>
            {familyReadySteps.map((item) => (
              <View className={item.done ? 'family-ready-step family-ready-step-done' : 'family-ready-step'} key={item.label}>
                {item.label}
              </View>
            ))}
          </View>
          <Text className='family-permission-note'>
            规则清楚后，邀请发出去和家人加入后的下一步动作就会更顺。
          </Text>
        </View>
      </View>

      <View className='section family-receipt-card'>
        <View className='family-receipt-head'>
          <View>
            <Text className='command-eyebrow'>协作回执</Text>
            <Text className='family-receipt-title'>
              {state.family.members.length > 1 ? `${state.family.members.length} 位成员已在同一个家庭账本` : '邀请家人后会在这里看到加入结果'}
            </Text>
            <Text className='family-receipt-sub'>
              {state.account.registered ? `${displayAccountName} 的家庭身份已准备好，可以继续邀请家人。` : '先创建账号，再复制邀请或模拟家人加入。'}
            </Text>
          </View>
          <Text className='family-receipt-state'>{familyReadyPercent}% 已就绪</Text>
        </View>
        <View className='family-receipt-strip'>
          {state.family.members.slice(0, 5).map((member) => (
            <View className='family-receipt-member' key={member.id}>
              <View className='member-avatar member-avatar-small'>{getProfileName(member.name).slice(0, 1)}</View>
              <Text>{getProfileName(member.name)}</Text>
            </View>
          ))}
        </View>
        <View className='family-receipt-next'>
          <Text className='family-receipt-next-title'>下一步</Text>
          <Text className='family-receipt-next-sub'>
            {state.family.members.length > 1 ? '可以继续一起补账、买菜，并把月报发给家人复盘。' : '先把邀请码发给家人，加入后会自动同步到账本、清单和备忘。'}
          </Text>
        </View>
      </View>

      <View className='section release-card'>
        <View className='release-card-main'>
          <Text className='command-eyebrow'>上线准备</Text>
          <Text className='release-title'>
            {releaseDetailsVisible ? '审核材料已展开' : '审核材料先收好'}
          </Text>
          <Text className='release-sub'>
            {launchReadyCount}/{launchStatusItems.length} 项已收好，后续优先补齐{releaseNextText}。
          </Text>
          <View className='release-track'>
            <View className='release-fill' style={{ width: `${launchReadyPercent}%` }} />
          </View>
          <Text className='release-inline-note'>
            这部分服务发布审核，不打断日常记账和家庭协作。
          </Text>
        </View>
        <View className='release-side'>
          <Text className='release-mini-percent'>{launchReadyPercent}%</Text>
          <Button className='release-toggle-btn' onClick={() => setReleaseDetailsVisible((visible) => !visible)}>
            {releaseDetailsVisible ? '收起材料' : '展开材料'}
          </Button>
        </View>
      </View>

      <View className='section premium-panel profile-premium-compact'>
        <View className='premium-panel-main'>
          <Text className='premium-kicker'>家庭高级版</Text>
          <Text className='premium-panel-title'>
            {state.family.premiumEnabled ? '权益已解锁，家庭月报可以开始沉淀' : '让记账、买菜和月报变成家庭省钱助手'}
          </Text>
          <Text className='premium-panel-sub'>
            一边快速记账，一边同步买菜、菜单和备忘，让家里的钱和事都能被轻松照看。
          </Text>
          <View className='premium-value-grid'>
            {premiumHighlights.map((item) => (
              <View className='premium-value-item' key={item.label}>
                <Text className='premium-value'>{item.value}</Text>
                <Text className='premium-value-label'>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className='premium-panel-side'>
          <View className='profile-premium-price-row'>
            <View>
              <Text className='plan-name'>高级版</Text>
              <Text className='plan-price'>￥9.9/月</Text>
            </View>
            <Text className={state.family.premiumEnabled ? 'plan-state plan-state-on' : 'plan-state'}>
              {state.family.premiumEnabled ? '当前已开通' : '开通前先看清权益'}
            </Text>
          </View>
          <Text className='profile-premium-benefit-line'>
            月报导出 · 预算提醒 · 更多家庭成员 · 清爽无广告
          </Text>
          <Button className='premium-panel-btn' data-testid='premium-open' onClick={openPremium}>
            {state.family.premiumEnabled ? '高级版已开通' : '开启高级版体验'}
          </Button>
        </View>
      </View>

      {releaseDetailsVisible && (
        <View className='release-detail-stack'>
          <View className='release-console-head'>
            <View>
              <Text className='command-eyebrow'>上线控制台</Text>
              <Text className='release-console-title'>把审核、接入和变现材料集中处理</Text>
            </View>
            <Text className='release-console-status'>{launchReadyPercent}% 准备度</Text>
          </View>

          <View className='release-console-tab-row'>
            {releaseConsoleTabs.map((tab) => (
              <Button
                className={releaseConsoleTab === tab ? 'release-console-tab release-console-tab-active' : 'release-console-tab'}
                key={tab}
                onClick={() => setReleaseConsoleTab(tab)}
              >
                {tab}
              </Button>
            ))}
          </View>

          {releaseConsoleTab === '变现材料' && (
          <View className='section revenue-card'>
            <View className='revenue-card-main'>
              <Text className='command-eyebrow'>盈利闭环</Text>
              <Text className='revenue-title'>用月报导出和家庭协作承接付费</Text>
              <Text className='revenue-sub'>
                快速记账形成数据，家庭共享提升留存，高级月报和预算提醒作为第一阶段付费入口。
              </Text>
              <View className='revenue-metric-grid'>
                {revenueMetrics.map((item) => (
                  <View className='revenue-metric' key={item.label}>
                    <Text className='revenue-metric-value'>{item.value}</Text>
                    <Text className='revenue-metric-label'>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View className='revenue-step-list'>
              {revenueSteps.map((item, index) => (
                <View className='revenue-step' key={item.label}>
                  <View className='revenue-step-index'>{index + 1}</View>
                  <View>
                    <Text className='revenue-step-label'>{item.label}</Text>
                    <Text className='revenue-step-title'>{item.title}</Text>
                    <Text className='revenue-step-desc'>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
          )}

          {releaseConsoleTab === '变现材料' && (
          <View className='section premium-checkout-card'>
            <View className='premium-checkout-head'>
              <View>
                <Text className='command-eyebrow'>开通与收入链路</Text>
                <Text className='premium-checkout-title'>从价格确认到权益到账，每一步都给审核看清楚</Text>
              </View>
              <Text className={state.family.premiumEnabled ? 'status-badge status-done' : 'status-badge'}>
                {state.family.premiumEnabled ? '演示已开通' : '待接支付'}
              </Text>
            </View>
            <View className='premium-checkout-grid'>
              {premiumCheckoutSteps.map((item, index) => (
                <View className='premium-checkout-step' key={item.label}>
                  <Text className='premium-checkout-index'>{index + 1}</Text>
                  <Text className='premium-checkout-label'>{item.label}</Text>
                  <Text className='premium-checkout-step-title'>{item.title}</Text>
                  <Text className='premium-checkout-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
            <View className='premium-trust-row'>
              {premiumTrustItems.map((item) => (
                <View className='premium-trust-item' key={item.title}>
                  <Text className='premium-trust-title'>{item.title}</Text>
                  <Text className='premium-trust-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
          </View>
          )}

          {releaseConsoleTab === '审核快通道' && (
          <View className='section audit-account-panel'>
            <View className='section-header'>
              <View>
                <Text className='command-eyebrow'>审核账号快通道</Text>
                <Text className='audit-account-title'>测试账号、邀请码和权益状态一屏确认</Text>
              </View>
              <Text className={state.account.registered ? 'status-badge status-done' : 'status-badge'}>
                {state.account.registered ? '账号可演示' : '待准备'}
              </Text>
            </View>
            <View className='audit-account-pass'>
              <View className='audit-account-pass-main'>
                <Text className='audit-account-pass-kicker'>审核通行证</Text>
                <Text className='audit-account-pass-title'>
                  {state.account.registered ? state.account.nickname : auditDemoNickname}
                </Text>
                <Text className='audit-account-pass-note'>
                  {state.account.phone || auditDemoPhone} · 邀请码 {state.family.inviteCode}
                </Text>
              </View>
              <View className='audit-account-pass-actions'>
                <Button className='primary-btn' data-testid='audit-demo-prepare' onClick={prepareAuditDemo}>
                  准备演示
                </Button>
                <Button className='secondary-btn' data-testid='audit-invite-copy' onClick={copyInviteCode}>
                  复制邀请码
                </Button>
              </View>
            </View>
            <View className='audit-account-grid'>
              {auditAccountItems.map((item) => (
                <View className='audit-account-item' key={item.label}>
                  <Text className='audit-account-value'>{item.value}</Text>
                  <Text className='audit-account-label'>{item.label}</Text>
                  <Text className='audit-account-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
            <View className='audit-account-steps'>
              {auditAccountSteps.map((item) => (
                <View className='audit-account-step' key={item.title}>
                  <Text className='audit-account-step-index'>{item.index}</Text>
                  <View>
                    <Text className='audit-account-step-title'>{item.title}</Text>
                    <Text className='audit-account-step-desc'>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
          )}

          {releaseConsoleTab === '接入清单' && (
          <View className='section account-access-card'>
            <View className='section-header'>
              <View>
                <Text className='command-eyebrow'>账号接入状态</Text>
                <Text className='account-access-title'>微信登录、云同步和隐私授权上线前集中核对</Text>
              </View>
              <Text className='status-badge'>{accountAccessPercent}%</Text>
            </View>
            <Text className='account-access-sub'>
              当前本地预览已经能演示注册和家庭协作，正式提交前需要接入微信登录、云数据库、隐私弹窗和家庭权限隔离。
            </Text>
            <View className='account-access-grid'>
              {accountAccessItems.map((item) => (
                <View className='account-access-item' key={item.title}>
                  <View className='list-title-row'>
                    <Text className='account-access-item-title'>{item.title}</Text>
                    <Text className='account-access-status'>{item.status}</Text>
                  </View>
                  <Text className='account-access-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
            <View className='account-access-note'>
              <Text>上线接入顺序：先登录，再云同步，再隐私授权，最后校验家庭权限。</Text>
            </View>
          </View>
          )}

          {releaseConsoleTab === '接入清单' && (
          <View className='section card launch-card'>
            <View className='section-header'>
              <Text className='section-title'>上线接入清单</Text>
              <Text className='status-badge status-done'>
                {launchReadyCount}/{launchStatusItems.length} 已准备
              </Text>
            </View>
            <View className='launch-status-list'>
              {launchStatusItems.map((item) => (
                <View className={item.done ? 'launch-status-item launch-status-done' : 'launch-status-item'} key={item.label}>
                  <View>
                    <Text className='list-title'>{item.label}</Text>
                    <Text className='list-meta'>{item.done ? '演示流程已打通' : item.note}</Text>
                  </View>
                  <Text className={item.done ? 'status-badge status-done' : 'status-badge'}>
                    {item.done ? '已准备' : '待接入'}
                  </Text>
                </View>
              ))}
            </View>
            <View className='launch-group-grid'>
              {launchGroups.map((group) => (
                <View className='launch-group-item' key={group.title}>
                  <Text className='launch-group-title'>{group.title}</Text>
                  <Text className='launch-group-desc'>{group.desc}</Text>
                </View>
              ))}
            </View>
            <View className='two-actions'>
              <Button className='secondary-btn' onClick={actions.resetDemoData}>
                重置演示数据
              </Button>
            </View>
          </View>
          )}

          {releaseConsoleTab === '变现材料' && (
          <View className='section publish-pack-card'>
            <View className='section-header'>
              <View>
                <Text className='command-eyebrow'>上线材料包</Text>
                <Text className='publish-pack-title'>发布前要交付的资料先集中放好</Text>
              </View>
              <Text className='status-badge'>预留</Text>
            </View>
            <View className='publish-pack-grid'>
              {publishAssets.map((item) => (
                <View className='publish-pack-item' key={item.title}>
                  <Text className='publish-pack-item-title'>{item.title}</Text>
                  <Text className='publish-pack-item-desc'>{item.desc}</Text>
                </View>
              ))}
            </View>
          </View>
          )}

          {releaseConsoleTab === '审核快通道' && (
          <View className='section launch-sprint-card'>
            <View className='section-header'>
              <View>
                <Text className='command-eyebrow'>发布冲刺包</Text>
                <Text className='launch-sprint-title'>先看关键动作，再展开审核材料</Text>
              </View>
              <Text className='status-badge'>收口中</Text>
            </View>
            <View className='launch-focus-panel'>
              <View>
                <Text className='launch-focus-kicker'>发布控制台</Text>
                <Text className='launch-focus-title'>把审核员第一眼要看的内容压到一屏</Text>
                <Text className='launch-focus-desc'>
                  竞品记账和清单类产品通常把“立刻可操作”和“状态反馈”放在前面，这里先给关键材料和风险状态，细节再按组查看。
                </Text>
              </View>
              <View className='launch-focus-grid'>
                {launchFocusItems.map((item) => (
                  <View className='launch-focus-item' key={item.label}>
                    <Text className='launch-focus-value'>{item.value}</Text>
                    <Text className='launch-focus-label'>{item.label}</Text>
                    <Text className='launch-focus-note'>{item.desc}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View className='launch-tab-row'>
              {launchPanelTabs.map((tab) => (
                <Button
                  className={launchPanelTab === tab ? 'launch-tab launch-tab-active' : 'launch-tab'}
                  key={tab}
                  onClick={() => setLaunchPanelTab(tab)}
                >
                  {tab}
                </Button>
              ))}
            </View>
            <View className='launch-quick-strip'>
              <Text className='launch-quick-value'>{launchSubmitReadyCount}/4</Text>
              <View className='launch-quick-copy'>
                <Text className='launch-quick-title'>提交检查可演示</Text>
                <Text className='launch-quick-desc'>截图仍待补齐，账号、隐私和权益说明已能支撑审核路径。</Text>
              </View>
              <Text className='launch-quick-next'>详情在提交包</Text>
            </View>
            {launchPanelTab === '总览' && (
              <View className='launch-panel-stack'>
                <View className='launch-sprint-grid'>
                  {launchSprintItems.map((item) => (
                    <View className='launch-sprint-item' key={item.title}>
                      <View className='list-title-row'>
                        <Text className='launch-sprint-item-title'>{item.title}</Text>
                        <Text className='launch-sprint-status'>{item.status}</Text>
                      </View>
                      <Text className='launch-sprint-item-desc'>{item.desc}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            {launchPanelTab === '提交包' && (
              <View className='launch-panel-stack'>
                <View className='launch-submit-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>提交前四项检查</Text>
                      <Text className='launch-submit-title'>截图、账号、隐私、支付先逐项收口</Text>
                    </View>
                    <Text className='status-badge'>{launchSubmitReadyCount}/4 可演示</Text>
                  </View>
                  <View className='launch-submit-grid'>
                    {launchSubmitChecks.map((item) => (
                      <View className={item.done ? 'launch-submit-item launch-submit-item-done' : 'launch-submit-item'} key={item.title}>
                        <View className='list-title-row'>
                          <Text className='launch-submit-item-title'>{item.title}</Text>
                          <Text className={item.done ? 'launch-submit-status launch-submit-status-done' : 'launch-submit-status'}>
                            {item.status}
                          </Text>
                        </View>
                        <Text className='launch-submit-desc'>{item.desc}</Text>
                        <Text className='launch-submit-next'>{item.next}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='submission-pack-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>审核提交包</Text>
                      <Text className='submission-pack-title'>提交前把账号、截图和上传方式放在一起核对</Text>
                    </View>
                    <Text className='status-badge'>可直接参考</Text>
                  </View>
                  <View className='submission-pack-grid'>
                    {submissionPackItems.map((item) => (
                      <View className='submission-pack-item' key={item.title}>
                        <Text className='submission-pack-item-title'>{item.title}</Text>
                        <Text className='submission-pack-item-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='screenshot-check-panel' data-testid='screenshot-check-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>审核截图清单</Text>
                      <Text className='screenshot-check-title'>6 张图按真实演示顺序准备</Text>
                    </View>
                    <Button className='secondary-btn screenshot-copy-btn' data-testid='copy-screenshot-checklist' onClick={copyScreenshotChecklist}>
                      复制清单
                    </Button>
                  </View>
                  <View className='screenshot-check-grid'>
                    {screenshotChecklistItems.map((item, index) => (
                      <View className='screenshot-check-item' data-shot={item.title} key={item.title}>
                        <View className='screenshot-check-top'>
                          <Text className='screenshot-check-index'>{index + 1}</Text>
                          <Text className='screenshot-check-name'>{item.title}</Text>
                          <Text className='screenshot-check-status'>{item.status}</Text>
                        </View>
                        <Text className='screenshot-check-focus'>{item.focus}</Text>
                        <Button className='screenshot-check-btn' onClick={() => openScreenshotPage(item.route)}>
                          去这一页
                        </Button>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}
            {launchPanelTab === '隐私审核' && (
              <View className='launch-panel-stack'>
                <View className='audit-risk-panel'>
                  <View>
                    <Text className='command-eyebrow'>审核风险</Text>
                    <Text className='audit-risk-title'>这些点上线前必须逐个确认</Text>
                  </View>
                  <View className='audit-risk-list'>
                    {auditRiskItems.map((item) => (
                      <View className='audit-risk-item' key={item.title}>
                        <Text className='audit-risk-item-title'>{item.title}</Text>
                        <Text className='audit-risk-item-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='audit-copy-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>审核文案包</Text>
                      <Text className='audit-copy-title'>发布后台可直接参考填写</Text>
                    </View>
                    <View className='audit-copy-actions'>
                      <Button className='secondary-btn audit-copy-btn' onClick={() => setAuditPackVisible((visible) => !visible)}>
                        {auditPackVisible ? '收起全文' : '展开全文'}
                      </Button>
                      <Button className='secondary-btn audit-copy-btn' onClick={copyAuditPack}>
                        复制整包
                      </Button>
                    </View>
                  </View>
                  <View className='audit-copy-list'>
                    {auditCopyItems.map((item) => (
                      <View className='audit-copy-item' key={item.title}>
                        <Text className='audit-copy-item-title'>{item.title}</Text>
                        <Text className='audit-copy-item-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                  {auditPackVisible && (
                    <View className='audit-copy-full'>
                      {auditCopyItems.map((item) => (
                        <Text className='audit-copy-line' key={item.title}>
                          {item.title}：{item.desc}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
                <View className='publish-ready-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>上线材料完整度</Text>
                      <Text className='publish-ready-title'>隐私、授权、付费和审核路径已整理成提交口径</Text>
                    </View>
                    <Text className='status-badge'>待接入后台</Text>
                  </View>
                  <View className='publish-ready-grid'>
                    {publishReadyItems.map((item, index) => (
                      <View className='publish-ready-item' key={item.title}>
                        <Text className='publish-ready-index'>{index + 1}</Text>
                        <View>
                          <Text className='publish-ready-item-title'>{item.title}</Text>
                          <Text className='publish-ready-item-desc'>{item.desc}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='privacy-submit-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>隐私提交口径</Text>
                      <Text className='privacy-submit-title'>把收集什么、用在哪里、何时授权说清楚</Text>
                    </View>
                    <Text className='status-badge'>可整理提交</Text>
                  </View>
                  <View className='privacy-submit-grid'>
                    {privacySubmitItems.map((item) => (
                      <View className='privacy-submit-item' key={item.title}>
                        <Text className='privacy-submit-item-title'>{item.title}</Text>
                        <Text className='privacy-submit-item-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}
            {launchPanelTab === '接入路线' && (
              <View className='launch-panel-stack'>
                <View className='audit-path-panel'>
                  <View>
                    <Text className='command-eyebrow'>审核测试路径清单</Text>
                    <Text className='audit-path-title'>审核员可以按这 4 步完整走通小程序</Text>
                  </View>
                  <View className='audit-path-list'>
                    {auditPathItems.map((item, index) => (
                      <View className='audit-path-item' key={item.title}>
                        <Text className='audit-path-index'>{index + 1}</Text>
                        <View>
                          <Text className='audit-path-item-title'>{item.title}</Text>
                          <Text className='audit-path-item-desc'>{item.desc}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='launch-check-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>发布前检查</Text>
                      <Text className='launch-check-title'>准备进度 {launchCheckPercent}%</Text>
                    </View>
                    <Text className='status-badge'>仍需接入</Text>
                  </View>
                  <View className='launch-check-list'>
                    {launchCheckItems.map((item) => (
                      <View className='launch-check-item' key={item.title}>
                        <View className='list-title-row'>
                          <Text className='launch-check-item-title'>{item.title}</Text>
                          <Text className='launch-check-status'>{item.status}</Text>
                        </View>
                        <Text className='launch-check-desc'>{item.desc}</Text>
                        <View className='launch-check-track'>
                          <View className='launch-check-fill' style={{ width: `${item.progress}%` }} />
                        </View>
                      </View>
                    ))}
                  </View>
                  <View className='acceptance-panel'>
                    <View>
                      <Text className='command-eyebrow'>完成标准</Text>
                      <Text className='acceptance-title'>这些条件满足后再提交审核</Text>
                    </View>
                    <View className='acceptance-grid'>
                      {acceptanceItems.map((item) => (
                        <View className='acceptance-item' key={item.title}>
                          <Text className='acceptance-item-title'>{item.title}</Text>
                          <Text className='acceptance-item-desc'>{item.desc}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
                <View className='integration-boundary-panel'>
                  <View>
                    <Text className='command-eyebrow'>真实接入边界</Text>
                    <Text className='integration-boundary-title'>区分本地模拟和上线必接能力</Text>
                  </View>
                  <View className='integration-boundary-list'>
                    {integrationBoundaryItems.map((item) => (
                      <View className='integration-boundary-item' key={item.title}>
                        <View className='list-title-row'>
                          <Text className='integration-boundary-item-title'>{item.title}</Text>
                          <View className='integration-boundary-tags'>
                            <Text className='integration-boundary-tag'>{item.current}</Text>
                            <Text className='integration-boundary-tag integration-boundary-tag-strong'>{item.required}</Text>
                          </View>
                        </View>
                        <Text className='integration-boundary-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='integration-roadmap-panel'>
                  <View>
                    <Text className='command-eyebrow'>接入顺序路线</Text>
                    <Text className='integration-roadmap-title'>先保数据，再跑收入，最后做增长</Text>
                  </View>
                  <View className='integration-roadmap-list'>
                    {integrationRoadmapItems.map((item) => (
                      <View className='integration-roadmap-item' key={item.step}>
                        <Text className='integration-roadmap-step'>{item.step}</Text>
                        <View>
                          <Text className='integration-roadmap-item-title'>{item.title}</Text>
                          <Text className='integration-roadmap-desc'>{item.desc}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
                <View className='launch-summary-panel'>
                  <View className='section-header'>
                    <View>
                      <Text className='command-eyebrow'>发布冲刺总览</Text>
                      <Text className='launch-summary-title'>材料、接入、审核、盈利一张表核对</Text>
                    </View>
                    <Text className='status-badge'>待提交前复核</Text>
                  </View>
                  <View className='launch-summary-grid'>
                    {launchSummaryItems.map((item) => (
                      <View className='launch-summary-item' key={item.title}>
                        <View className='list-title-row'>
                          <Text className='launch-summary-item-title'>{item.title}</Text>
                          <Text className='launch-summary-status'>{item.status}</Text>
                        </View>
                        <Text className='launch-summary-desc'>{item.desc}</Text>
                      </View>
                    ))}
                  </View>
                  <Text className='launch-summary-note'>
                    当前适合继续本地演示和准备审核材料，真实提交前优先完成登录、云同步和支付接入。
                  </Text>
                </View>
              </View>
            )}
          </View>
          )}

          {releaseConsoleTab === '接入清单' && (
          <View className='section card compliance-card'>
            <View className='section-header'>
              <Text className='section-title'>隐私与上线说明</Text>
              <Text className='status-badge'>预留</Text>
            </View>
            <Text className='list-meta'>
              上线前需要在小程序后台补齐隐私协议、用户授权说明、支付开通说明和广告展示说明。
            </Text>
            <View className='compliance-grid'>
              {complianceItems.map((item) => (
                <View className='compliance-item' key={item}>
                  <Text>{item}</Text>
                </View>
              ))}
            </View>
          </View>
          )}
        </View>
      )}

      <View className='section card form family-profile-card'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>家庭档案</Text>
            <Text className='section-title'>身份与预算</Text>
          </View>
          <Text className={state.account.registered ? 'status-badge status-done' : 'status-badge'}>
            {state.account.registered ? `${state.family.members.length} 人同享` : '待注册'}
          </Text>
        </View>
        <View className='family-profile-strip'>
          <View className='family-profile-persona'>
            <View className='member-avatar member-avatar-small'>{displayAccountName.slice(0, 1)}</View>
            <View className='account-identity-main'>
              <Text className='account-identity-name'>{state.account.registered ? displayAccountName : '先准备一个家庭昵称'}</Text>
              <Text className='account-identity-meta'>
                {state.account.registered ? '已可用于家庭账本、邀请和审核演示。' : '保存后家人能认出是谁在记账和处理清单。'}
              </Text>
            </View>
          </View>
          <View className='family-profile-metrics'>
            <View className='family-profile-metric'>
              <Text className='family-settings-label'>当前家庭</Text>
              <Text className='family-settings-value'>{state.family.name}</Text>
            </View>
            <View className='family-profile-metric'>
              <Text className='family-settings-label'>月预算</Text>
              <Text className='family-settings-value'>{money(state.family.monthlyBudget)}</Text>
            </View>
          </View>
        </View>
        <View className='grid family-profile-edit-grid'>
          <View>
            <Text className='field-label'>昵称</Text>
            <Input
              data-testid='account-nickname'
              className='input compact-input'
              value={nickname}
              placeholder='例如 小满'
              onInput={(event) => setNickname(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>手机号</Text>
            <Input
              data-testid='account-phone'
              className='input compact-input'
              type='number'
              value={phone}
              placeholder='可不填'
              onInput={(event) => setPhone(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>家庭名称</Text>
            <Input
              data-testid='family-name'
              className='input compact-input'
              value={familyName}
              onInput={(event) => setFamilyName(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>每月预算</Text>
            <Input
              data-testid='family-budget'
              className='input compact-input'
              type='digit'
              value={budget}
              onInput={(event) => setBudget(event.detail.value)}
            />
          </View>
        </View>
        <View className='family-profile-actions'>
          <Text className='list-meta'>昵称同步给家人，预算影响首页提醒和月报复盘。</Text>
          <Button className='secondary-btn account-save-btn' data-testid='account-register' onClick={registerAccount}>
            {state.account.registered ? '更新账号' : '创建账号'}
          </Button>
          <Button className='primary-btn family-save-btn' data-testid='family-save' onClick={saveFamily}>
            保存设置
          </Button>
        </View>
      </View>

      <View className='section card family-member-card'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>成员协作</Text>
            <Text className='section-title'>邀请与加入</Text>
          </View>
          <Text className='status-badge status-done'>{state.family.members.length} 位成员</Text>
        </View>
        <View className='invite-panel compact-invite-panel'>
          <View className='invite-copy-main'>
            <Text className='command-eyebrow'>家庭邀请码</Text>
            <Text className='invite-code'>{state.family.inviteCode}</Text>
            <Text className='list-meta'>复制给家人，一起记账、买菜和处理备忘。</Text>
            <View className='member-presence-inline'>
              <Text className='member-presence-inline-title'>{state.family.members.length} 位成员已在场</Text>
              <Text className='member-presence-inline-sub'>
                {state.family.members.length > 1 ? '现在已经能一起看账本和月报。' : '邀请发出去后，这里会立刻显示家人加入结果。'}
              </Text>
            </View>
          </View>
          <View className='member-action-stack'>
            <Button className='ghost-btn invite-family-btn' openType='share' onClick={inviteFallback}>
              邀请
            </Button>
            <Button className='secondary-btn' data-testid='invite-copy' onClick={copyInviteCode}>
              复制
            </Button>
          </View>
          <View className='member-join-inline'>
            <Input
              data-testid='join-code'
              className='input compact-input member-join-input'
              value={joinCode}
              placeholder='输入邀请码加入'
              onInput={(event) => setJoinCode(event.detail.value)}
            />
            <Button className='primary-btn member-join-btn' data-testid='join-family' onClick={joinByCode}>
              加入
            </Button>
          </View>
          <View className='member-presence-strip'>
            <View className='member-avatar-cluster'>
              {state.family.members.slice(0, 4).map((member) => (
                <View className='member-avatar member-avatar-small member-avatar-chip' key={member.id}>
                  {getProfileName(member.name).slice(0, 1)}
                </View>
              ))}
            </View>
            <View className='member-presence-copy'>
              <Text className='member-presence-title'>{state.family.members.length} 位成员同享</Text>
              <Text className='member-presence-sub'>
                {state.family.members.map((member) => getProfileName(member.name)).join('、')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View className='section card form memo-form-card'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>家庭备忘</Text>
            <Text className='section-title'>提醒协作</Text>
          </View>
          <Text className='status-badge'>{todoMemos.length} 条待办</Text>
        </View>
        <View className='memo-quick-panel'>
          <View className='memo-quick-summary'>
            <Text className='command-eyebrow'>备忘协作</Text>
            <Text className='memo-collab-title'>置顶后，全家一起看到</Text>
            <View className='memo-collab-grid memo-quick-stats'>
              {memoCollabStats.map((item) => (
                <View className='memo-collab-stat' key={item.label}>
                  <Text className='memo-collab-value'>{item.value}</Text>
                  <Text className='memo-collab-label'>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>
          <View className='memo-template-row'>
            {memoQuickTemplates.map((item) => (
              <Button
                className='memo-template-btn'
                key={item.content}
                onClick={() => {
                  setMemoContent(item.content)
                  setMemoTag(item.tag)
                  setMemoPinned(true)
                }}
              >
                {item.tag}
              </Button>
            ))}
          </View>
          <View className='memo-compose-panel'>
            <View className='memo-compose-main'>
              <Text className='field-label'>内容</Text>
              <Input
                data-testid='memo-content'
                className='input compact-input'
                value={memoContent}
                placeholder='例如 周六交物业费'
                onInput={(event) => setMemoContent(event.detail.value)}
              />
            </View>
            <View className='memo-compose-side'>
              <View>
                <Text className='field-label'>标签</Text>
                <Input
                  data-testid='memo-tag'
                  className='input compact-input'
                  value={memoTag}
                  placeholder='缴费'
                  onInput={(event) => setMemoTag(event.detail.value)}
                />
              </View>
              <View className='memo-pin-row'>
                <Text className='field-label'>置顶</Text>
                <Switch checked={memoPinned} color='#22d3a6' onChange={(event) => setMemoPinned(event.detail.value)} />
              </View>
            </View>
            <Button className='primary-btn memo-add-btn' data-testid='memo-add' onClick={addMemo}>
              添加
            </Button>
          </View>
        </View>
        {lastMemoReceipt && (
          <View className='memo-receipt-panel'>
            <View>
              <Text className='command-eyebrow'>新增回执</Text>
              <Text className='memo-receipt-title'>{lastMemoReceipt.content}</Text>
              <Text className='memo-receipt-sub'>
                已标记为 {lastMemoReceipt.tag}，{lastMemoReceipt.pinned ? '会在首页置顶提醒家人。' : '会保存在家庭备忘列表。'}
              </Text>
            </View>
            <Text className='status-badge status-done'>已同步</Text>
          </View>
        )}
      </View>

      <View className='section memo-list'>
        {state.memos.map((memo) => (
          <View className={memo.done ? 'memo-receipt-item memo-receipt-item-done' : 'memo-receipt-item'} key={memo.id}>
            <View className='memo-receipt-dot'>{memo.done ? '✓' : memo.tag.slice(0, 1)}</View>
            <View className='memo-receipt-main'>
              <View className='list-title-row'>
                <Text className='memo-receipt-content'>{memo.content}</Text>
                <Text className={memo.done ? 'memo-receipt-state memo-receipt-state-done' : 'memo-receipt-state'}>
                  {memo.done ? '已完成' : memo.tag}
                </Text>
              </View>
              <Text className='memo-receipt-meta'>
                {formatDateLabel(memo.createdAt)} · {memo.pinned ? '首页置顶' : '普通备忘'} · {state.family.members.length} 位成员可见
              </Text>
            </View>
            <Button className='secondary-btn memo-receipt-action' onClick={() => actions.toggleMemo(memo.id)}>
              {memo.done ? '恢复' : '完成'}
            </Button>
          </View>
        ))}
      </View>

    </View>
  )
}

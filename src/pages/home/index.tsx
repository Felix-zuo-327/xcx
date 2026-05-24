import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { monthlySummary, useAppState } from '../../services/store'
import { currentMonth, formatDateLabel } from '../../utils/date'
import { money } from '../../utils/money'

export default function HomePage() {
  const { state } = useAppState()
  const summary = monthlySummary(state)
  const recentRecords = state.records.slice(0, 3)
  const homeLedgerRecords = recentRecords.slice(0, 2)
  const pendingShopping = state.shopping.filter((item) => !item.purchased)
  const urgentMemos = state.memos.filter((memo) => memo.pinned && !memo.done).slice(0, 2)
  const budgetPercent = Math.round(summary.budgetRate * 100)
  const progressWidth = `${Math.min(budgetPercent, 100)}%`
  const nextShoppingCost = pendingShopping.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const budgetMood =
    summary.budgetRate > 0.85
      ? '预算快到线了，今天适合先看清单再下单。'
      : summary.budgetRate > 0.6
        ? '预算节奏稳定，继续按清单买更轻松。'
        : '预算很健康，可以安心安排这一周的饭菜。'
  const nextShoppingName = pendingShopping[0]?.name
  const todayFocus = nextShoppingName
    ? `先买 ${nextShoppingName}，买完顺手记到账本`
    : urgentMemos[0]?.content || '记一笔今天的小开销'
  const premiumText = state.family.premiumEnabled ? '月报导出和智能提醒已开启。' : '解锁 AI 菜单、月报导出和预算提醒。'
  const flowSteps = [
    { title: '记一笔', desc: '3 秒记录', active: true },
    { title: '买菜', desc: `${pendingShopping.length} 项待买`, active: pendingShopping.length > 0 },
    { title: '月报', desc: state.family.premiumEnabled ? '已解锁' : '待开通', active: state.family.premiumEnabled }
  ]
  const premiumValueTags = [
    state.family.premiumEnabled ? '清爽无广告' : '无广告体验',
    '预算提醒',
    '月报导出'
  ]
  const todayPulseItems = [
    { label: '预算余量', value: money(summary.budgetLeft) },
    { label: '下一项', value: pendingShopping[0]?.name || '无采购' },
    { label: '家庭提醒', value: urgentMemos.length > 0 ? `${urgentMemos.length} 条` : '清爽' }
  ]
  const getHomeMemberName = (name: string) => name.replace(/^审核员/, '') || name
  const commandCenterItems = [
    {
      title: '快速记账',
      mark: '记',
      value: '3秒',
      desc: `保存后预算还剩 ${money(summary.budgetLeft)}`,
      action: '记一笔',
      primary: true,
      url: '/pages/entry/index'
    },
    {
      title: '采购行动',
      mark: pendingShopping.length > 0 ? '菜' : '饭',
      value: pendingShopping[0]?.name || '清单空',
      desc: pendingShopping.length > 0 ? `${pendingShopping.length} 项待买，预计 ${money(nextShoppingCost)}` : '去菜单页补一个晚餐计划',
      action: pendingShopping.length > 0 ? '去买菜' : '推荐晚餐',
      primary: false,
      url: pendingShopping.length > 0 ? '/pages/shopping/index' : '/pages/menu/index'
    },
    {
      title: '月报复盘',
      mark: '报',
      value: money(summary.balance),
      desc: `本月支出 ${money(summary.expense)}，预算用了 ${budgetPercent}%`,
      action: '看月报',
      primary: false,
      url: '/pages/records/index'
    }
  ]
  const latestRecord = recentRecords[0]
  const lifeBoardAction = pendingShopping.length > 0
    ? { label: '去处理清单', url: '/pages/shopping/index' }
    : { label: '先定晚餐', url: '/pages/menu/index' }
  const familyRelayItems = [
    {
      label: '当前采购',
      value: nextShoppingName || '清单空',
      desc: pendingShopping.length > 0 ? `${pendingShopping.length} 项待接力` : '可从菜单补计划'
    },
    {
      label: '家人协作',
      value: `${state.family.members.length} 人`,
      desc: state.account.synced ? '实时同步' : '一起看账'
    },
    {
      label: '共享权益',
      value: state.family.premiumEnabled ? '已开通' : '待开通',
      desc: '月报和提醒'
    }
  ]

  function openPage(url: string) {
    if (url.includes('records')) {
      Taro.navigateTo({ url })
      return
    }
    Taro.switchTab({ url })
  }

  return (
    <View className='page immersive-page home-immersive-page'>
      <ImmersiveBackdrop variant='home' />
      <View className='hero immersive-hero'>
        <Text className='hero-kicker'>{state.family.name}</Text>
        <Text className='hero-title'>把家里的钱、菜和事放在一起管</Text>
        <Text className='hero-subtitle'>
          本月已经支出 {money(summary.expense)}，预算还剩 {money(summary.budgetLeft)}。
        </Text>
        <View className='home-hero-actions'>
          {commandCenterItems.map((item) => (
            <Button
              className={item.primary ? 'home-hero-action home-hero-action-primary' : 'home-hero-action'}
              data-testid={`home-hero-${item.title}`}
              key={item.title}
              onClick={() => openPage(item.url)}
            >
              <Text className='home-hero-action-mark'>{item.mark}</Text>
              <Text className='home-hero-action-text'>{item.action}</Text>
              <Text className='home-hero-action-hint'>{item.value}</Text>
            </Button>
          ))}
        </View>
        <View className='hero-depth-panel'>
          <Text className='hero-depth-kicker'>今日空间</Text>
          <Text className='hero-depth-value'>{todayFocus}</Text>
          <Text className='hero-depth-sub'>今天先把清单和账本顺一下。</Text>
        </View>
        <View className='hero-metrics'>
          <View className='hero-metric'>
            <Text className='hero-metric-value'>{budgetPercent}%</Text>
            <Text className='hero-metric-label'>预算使用</Text>
          </View>
          <View className='hero-metric'>
            <Text className='hero-metric-value'>{pendingShopping.length}</Text>
            <Text className='hero-metric-label'>待买</Text>
          </View>
          <View className='hero-metric'>
            <Text className='hero-metric-value'>{urgentMemos.length}</Text>
            <Text className='hero-metric-label'>提醒</Text>
          </View>
        </View>
      </View>

      <View className='section home-action-card home-today-strip'>
        <View className='home-today-main'>
          <Text className='command-eyebrow'>今日家庭状态</Text>
          <Text className='command-title'>{budgetMood}</Text>
          <Text className='command-sub'>今日重点：{todayFocus}</Text>
          <View className='home-pulse-row'>
            {todayPulseItems.map((item) => (
              <View className='home-pulse-chip' key={item.label}>
                <Text className='home-pulse-label'>{item.label}</Text>
                <Text className='home-pulse-value'>{item.value}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className='member-strip'>
          {state.family.members.slice(0, 4).map((member) => (
            <View className='member-avatar' key={member.id}>
              {getHomeMemberName(member.name).slice(0, 1)}
            </View>
          ))}
        </View>
      </View>

      <View className='section home-life-board home-life-compact'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>今日生活板</Text>
            <Text className='home-life-title'>下一步和最近一笔同屏接力</Text>
          </View>
          <Text className='section-link'>少跳转</Text>
        </View>
        <View className='home-life-grid'>
          <View className='home-life-main'>
            <Text className='home-life-kicker'>下一步</Text>
            <Text className='home-life-value'>
              {nextShoppingName ? `先买 ${nextShoppingName}` : '先安排今晚吃什么'}
            </Text>
            <Text className='home-life-desc'>
              {pendingShopping.length > 0
                ? `${pendingShopping.length} 项待买 · 预计 ${money(nextShoppingCost)}`
                : '从菜单推荐开始，食材会自动接到买菜清单。'}
            </Text>
            <Button className='home-life-btn' onClick={() => openPage(lifeBoardAction.url)}>
              {lifeBoardAction.label}
            </Button>
          </View>
          <View className='home-life-side'>
            <Text className='home-life-kicker'>最新入账</Text>
            <Text className='home-life-value'>
              {latestRecord ? `${latestRecord.category} ${money(latestRecord.amount)}` : '暂无记录'}
            </Text>
            <Text className='home-life-desc'>
              {latestRecord
                ? `${formatDateLabel(latestRecord.date)} · ${latestRecord.note || '无备注'}`
                : '记一笔后，这里会显示最近家庭流水。'}
            </Text>
            <Button className='home-life-btn home-life-btn-light' onClick={() => openPage('/pages/records/index')}>
              看月报
            </Button>
          </View>
        </View>
      </View>

      <View className='section home-family-relay home-relay-compact'>
        <View>
          <Text className='command-eyebrow'>家人接力</Text>
          <Text className='home-relay-title'>打开首页就知道谁在一起管这个家</Text>
          <Text className='home-relay-sub'>
            采购、记账和提醒都在同一个家里，家人打开就能接着做。
          </Text>
        </View>
        <View className='home-relay-grid'>
          {familyRelayItems.map((item) => (
            <View className='home-relay-item' key={item.label}>
              <Text className='home-relay-value'>{item.value}</Text>
              <Text className='home-relay-label'>{item.label}</Text>
              <Text className='home-relay-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
        <View className='home-relay-bottom'>
          <View className='home-relay-members'>
            {state.family.members.slice(0, 4).map((member) => (
              <View className='member-avatar member-avatar-small home-relay-avatar' key={member.id}>
                {getHomeMemberName(member.name).slice(0, 1)}
              </View>
            ))}
            <View className='home-relay-member-note'>
              <Text className='home-relay-member-name'>{state.family.members.length} 人协作</Text>
              <Text className='home-relay-member-role'>{state.account.synced ? '实时同步' : '一起看账'}</Text>
            </View>
          </View>
          <Button className='home-relay-btn' onClick={() => openPage('/pages/profile/index')}>
            管理家人
          </Button>
        </View>
      </View>

      <View className='section home-flow-card home-flow-compact'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>家庭闭环</Text>
            <Text className='home-flow-title'>快速记账、买菜、月报串成一天的节奏</Text>
          </View>
          <Text className='section-link'>3步</Text>
        </View>
        <View className='home-flow-rail'>
          {flowSteps.map((step, index) => (
            <View className={step.active ? 'home-flow-step home-flow-step-active' : 'home-flow-step'} key={step.title}>
              <Text className='home-flow-index'>{index + 1}</Text>
              <Text className='home-flow-step-title'>{step.title}</Text>
              <Text className='home-flow-step-desc'>{step.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section premium-strip premium-compact'>
        <View>
          <Text className='premium-kicker'>{state.family.premiumEnabled ? '家庭高级版' : '省心权益'}</Text>
          <Text className='premium-title'>{premiumText}</Text>
          <View className='premium-mini-row'>
            {premiumValueTags.map((item) => (
              <Text className='premium-mini-chip' key={item}>
                {item}
              </Text>
            ))}
          </View>
        </View>
        <Button className='premium-btn' onClick={() => Taro.switchTab({ url: '/pages/profile/index' })}>
          {state.family.premiumEnabled ? '查看权益' : '了解高级版'}
        </Button>
      </View>

      <View className='section card monthly-brief home-report-card home-report-energy'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>首页报表</Text>
            <Text className='home-report-title'>本月预算还剩 {money(summary.budgetLeft)}</Text>
          </View>
          <Text className='home-report-badge'>{budgetPercent}% 已用</Text>
        </View>
        <View className='home-report-energy-main'>
          <View>
            <Text className='home-report-energy-label'>预算余量</Text>
            <Text className='home-report-energy-value'>{money(summary.budgetLeft)}</Text>
            <Text className='home-report-energy-note'>{currentMonth()} · 预算 {money(state.family.monthlyBudget)}</Text>
          </View>
        </View>
        <View className='progress home-report-progress'>
          <View className='progress-bar' style={{ width: progressWidth }} />
        </View>
        <View className='monthly-brief-grid'>
          <View className='home-report-metric'>
            <Text className='stat-label'>收入</Text>
            <Text className='monthly-value amount-income'>{money(summary.income)}</Text>
          </View>
          <View className='home-report-metric'>
            <Text className='stat-label'>支出</Text>
            <Text className='monthly-value amount-expense'>{money(summary.expense)}</Text>
          </View>
          <View className='home-report-metric'>
            <Text className='stat-label'>结余</Text>
            <Text className='monthly-value'>{money(summary.balance)}</Text>
          </View>
        </View>
      </View>

      <View className='section home-ledger-card home-ledger-compact'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>最近明细</Text>
            <Text className='home-ledger-title'>刚刚两笔，够首页看一眼</Text>
          </View>
          <Text className='home-ledger-link' data-testid='home-ledger-view-all' onClick={() => Taro.navigateTo({ url: '/pages/records/index' })}>
            查看全部
          </Text>
        </View>
        <View className='list home-ledger-list'>
          {homeLedgerRecords.map((record) => (
            <View className='list-item home-ledger-item' key={record.id}>
              <View className={record.type === 'income' ? 'home-ledger-dot home-ledger-dot-income' : 'home-ledger-dot'}>
                {record.type === 'income' ? '收' : '支'}
              </View>
              <View className='home-ledger-main'>
                <View className='list-title-row'>
                  <Text className='list-title'>{record.category}</Text>
                  <Text className={record.type === 'income' ? 'home-ledger-amount amount-income' : 'home-ledger-amount amount-expense'}>
                    {record.type === 'income' ? '+' : '-'}
                    {money(record.amount)}
                  </Text>
                </View>
                <Text className='list-meta'>
                  {formatDateLabel(record.date)} · {record.note || '无备注'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className='section home-reminder-card home-reminder-compact'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>家庭提醒</Text>
            <Text className='home-reminder-title'>今天记得处理的小事</Text>
          </View>
        </View>
        {urgentMemos.length === 0 ? (
          <View className='empty'>没有置顶提醒，家里很清爽。</View>
        ) : (
          <View className='list home-reminder-list'>
            {urgentMemos.map((memo) => (
              <View className='list-item home-reminder-item' key={memo.id}>
                <View className='home-reminder-mark'>念</View>
                <View className='home-ledger-main'>
                  <View className='list-title-row'>
                    <Text className='list-title'>{memo.content}</Text>
                    <Text className='home-reminder-tag'>{memo.tag}</Text>
                  </View>
                  <Text className='list-meta'>{formatDateLabel(memo.createdAt)} · 首页置顶</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}

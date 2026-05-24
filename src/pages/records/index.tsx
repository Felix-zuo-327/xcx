import { Button, Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { monthlySummary, useAppState } from '../../services/store'
import { RecordType } from '../../types'
import { currentMonth, formatDateLabel } from '../../utils/date'
import { money } from '../../utils/money'

const filters: Array<'all' | RecordType> = ['all', 'expense', 'income']
const SHOPPING_REPORT_RECEIPT_KEY = 'shopping-report-receipt-v1'

type ExportReceipt = {
  title: string
  desc: string
  report: string
}

type ShoppingReportReceipt = {
  name: string
  amount: number
  count: number
}

export default function RecordsPage() {
  const { state, actions } = useAppState()
  const [filter, setFilter] = useState<'all' | RecordType>('all')
  const [month, setMonth] = useState(currentMonth())
  const [exportReceipt, setExportReceipt] = useState<ExportReceipt | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [shoppingReportReceipt, setShoppingReportReceipt] = useState<ShoppingReportReceipt | null>(null)

  const records = useMemo(
    () =>
      state.records.filter((record) => {
        const typeMatch = filter === 'all' || record.type === filter
        return typeMatch && record.date.startsWith(month)
      }),
    [filter, month, state.records]
  )
  const monthRecords = useMemo(() => state.records.filter((record) => record.date.startsWith(month)), [month, state.records])
  const summary = monthlySummary(state, month)
  const expenseRecords = monthRecords.filter((record) => record.type === 'expense')
  const groceryRecords = expenseRecords.filter((record) => record.category === '买菜')
  const latestGroceryRecord = groceryRecords[0]
  const groceryTotal = groceryRecords.reduce((sum, record) => sum + record.amount, 0)
  const topCategory = expenseRecords.reduce(
    (result, record) => {
      const nextMap = { ...result.map, [record.category]: (result.map[record.category] || 0) + record.amount }
      const nextAmount = nextMap[record.category]
      return {
        map: nextMap,
        name: nextAmount > result.amount ? record.category : result.name,
        amount: Math.max(result.amount, nextAmount)
      }
    },
    { name: '暂无', amount: 0, map: {} as Record<string, number> }
  )
  const categoryBreakdown = Object.entries(topCategory.map)
    .map(([name, amount]) => ({ name, amount }))
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 4)
  const budgetPercent = Math.round(summary.budgetRate * 100)
  const budgetWidth = `${Math.min(budgetPercent, 100)}%`
  const budgetAdvice =
    summary.budgetRate > 0.9
      ? '预算接近用完，建议先暂停非必要支出。'
      : summary.budgetRate > 0.65
        ? '预算进入中段，接下来适合按清单消费。'
        : '预算很健康，可以继续保持当前节奏。'
  const incomeExpenseTotal = Math.max(summary.income + summary.expense, 1)
  const incomeShare = Math.round((summary.income / incomeExpenseTotal) * 100)
  const expenseShare = Math.max(Math.round((summary.expense / incomeExpenseTotal) * 100), summary.expense > 0 ? 6 : 0)
  const reportPulseItems = [
    { label: '收入占比', value: `${incomeShare}%`, style: { width: `${incomeShare}%` }, className: 'report-pulse-fill report-pulse-income' },
    { label: '支出占比', value: `${expenseShare}%`, style: { width: `${expenseShare}%` }, className: 'report-pulse-fill report-pulse-expense' },
    { label: '预算使用', value: `${budgetPercent}%`, style: { width: budgetWidth }, className: 'report-pulse-fill' }
  ]
  const exportHighlights = [
    { value: money(summary.balance), label: '本月结余' },
    { value: `${monthRecords.length} 条`, label: '可整理流水' },
    { value: topCategory.name, label: '重点分类' }
  ]
  const exportSteps = [
    state.family.premiumEnabled ? '已解锁高级月报' : '开通高级版',
    '复制或生成月报',
    state.family.premiumEnabled ? '分享给家人复盘' : '先预览分享稿'
  ]
  const reportValueItems = [
    { title: '清爽无广告', desc: '报表和记账流程不插入打扰内容。' },
    { title: '预算提醒', desc: '接近预算线时给家庭提前提示。' },
    { title: '家庭分享', desc: '月报可复制给家人一起复盘。' }
  ]
  const reportInsightItems = [
    {
      title: summary.balance >= 0 ? '结余健康' : '结余为负',
      desc: summary.balance >= 0 ? `本月还沉淀 ${money(summary.balance)}。` : '本月已经透支，建议先看大额支出。'
    },
    {
      title: topCategory.name === '暂无' ? '暂无高频支出' : `${topCategory.name}最高`,
      desc: topCategory.amount > 0 ? `本月该类支出 ${money(topCategory.amount)}。` : '继续记账后会自动生成分类洞察。'
    },
    {
      title: budgetAdvice.includes('健康') ? '预算稳定' : '预算需关注',
      desc: budgetAdvice
    }
  ]
  const reportRadarItems = [
    { label: '结余', value: money(summary.balance), tone: summary.balance >= 0 ? 'green' : 'warm' },
    { label: '预算', value: `${budgetPercent}%`, tone: budgetAdvice.includes('健康') ? 'green' : 'warm' },
    { label: '高频', value: topCategory.name, tone: 'dark' }
  ]
  const reportActionItems = [
    { label: '家庭分享', value: state.family.members.length > 1 ? `${state.family.members.length} 人` : '待邀请', desc: '月报可给家人复盘' },
    { label: '预算状态', value: budgetAdvice.includes('健康') ? '健康' : '关注', desc: `已用 ${budgetPercent}%` },
    { label: '可整理流水', value: `${monthRecords.length} 条`, desc: '已进入本月账单' }
  ]
  const reportHeroItems = [
    { label: '可分享', value: state.family.premiumEnabled ? '已解锁' : '可预览' },
    { label: '买菜复盘', value: groceryRecords.length > 0 ? `${groceryRecords.length} 笔` : '待入账' },
    { label: '重点分类', value: topCategory.name }
  ]
  const heroSecondaryAction = groceryRecords.length > 0
    ? { label: '看买菜', url: '/pages/shopping/index' }
    : { label: '继续记一笔', url: '/pages/entry/index' }
  const reviewTone =
    summary.balance < 0
      ? '先收紧'
      : summary.budgetRate > 0.9
        ? '要留意'
        : summary.budgetRate > 0.65
          ? '稳住'
          : '很清爽'
  const reviewStory =
    monthRecords.length === 0
      ? '这个月还没有形成家庭账本，先从今天的一笔日常支出开始。'
      : `本月收入 ${money(summary.income)}，支出 ${money(summary.expense)}，结余 ${money(summary.balance)}。`
  const reviewLifeNote =
    groceryRecords.length > 0
      ? `${groceryRecords.length} 笔买菜共 ${money(groceryTotal)}，已经和菜单、采购一起沉淀进月报。`
      : '买菜清单完成后点“买完并记账”，这里会补上更有生活感的复盘。'
  const reviewNextItems = [
    {
      label: '补齐流水',
      value: `${monthRecords.length} 条`,
      desc: monthRecords.length > 0 ? '月报已经有基础，可以继续补漏。' : '先记一笔，报表会立刻有内容。',
      action: '去记账',
      url: '/pages/entry/index'
    },
    {
      label: '生活采购',
      value: groceryRecords.length > 0 ? money(groceryTotal) : '待同步',
      desc: groceryRecords.length > 0 ? '买菜支出已进入家庭复盘。' : '从清单完成采购后自动沉淀。',
      action: '看买菜',
      url: '/pages/shopping/index'
    },
    {
      label: '家人共享',
      value: state.family.members.length > 1 ? `${state.family.members.length} 人` : '待邀请',
      desc: state.family.members.length > 1 ? '适合把本月结论发给家人。' : '邀请家人后月报更有协作价值。',
      action: state.family.premiumEnabled ? '分享月报' : '预览月报',
      url: '/pages/profile/index'
    }
  ]

  useDidShow(() => {
    try {
      const storedReceipt = Taro.getStorageSync(SHOPPING_REPORT_RECEIPT_KEY)
      if (!storedReceipt) return
      setShoppingReportReceipt(JSON.parse(storedReceipt))
      Taro.removeStorageSync(SHOPPING_REPORT_RECEIPT_KEY)
    } catch {
      setShoppingReportReceipt(null)
    }
  })

  function remove(recordId: string) {
    actions.deleteRecord(recordId)
    setPendingDeleteId(null)
    Taro.showToast({ title: '已删除', icon: 'success' })
  }

  function requestRemove(recordId: string) {
    if (pendingDeleteId === recordId) {
      remove(recordId)
      return
    }

    setPendingDeleteId(recordId)
    Taro.showToast({ title: '再点一次确认删除', icon: 'none' })
  }

  const reportShareText = [
      `${state.family.name} ${month} 月度账单`,
      `收入：${money(summary.income)}`,
      `支出：${money(summary.expense)}`,
      `结余：${money(summary.balance)}`,
      `预算使用：${budgetPercent}%`,
      `最大支出分类：${topCategory.name} ${money(topCategory.amount)}`,
      groceryRecords.length > 0 ? `买菜复盘：${groceryRecords.length} 笔，共 ${money(groceryTotal)}` : '买菜复盘：暂无采购入账',
      '',
      '明细',
      ...monthRecords.map((record) =>
        `${record.date},${record.type === 'income' ? '收入' : '支出'},${record.category},${record.amount},${record.note || '无备注'}`
      )
    ].join('\n')

  function focusExportAction() {
    void Taro.pageScrollTo({ scrollTop: 300, duration: 260 })
  }

  function focusRecordList() {
    void Taro.pageScrollTo({ selector: '#records-list-anchor', duration: 260 })
  }

  function revealExportReceipt(receipt: ExportReceipt) {
    setExportReceipt(receipt)
    focusExportAction()
  }

  async function exportReport() {
    if (!state.family.premiumEnabled) {
      revealExportReceipt({
        title: '开通后可导出完整月报',
        desc: '当前先展示月报分享稿，让你先看到开通后的整理效果。',
        report: reportShareText
      })
      Taro.showToast({ title: '高级版可导出', icon: 'none' })
      return
    }

    try {
      if (process.env.TARO_ENV === 'h5' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(reportShareText)
        revealExportReceipt({
          title: '月报已复制，可以分享给家人',
          desc: `${monthRecords.length} 条流水、结余 ${money(summary.balance)}、重点分类 ${topCategory.name} 已整理好。`,
          report: reportShareText
        })
        Taro.showToast({ title: '月报已复制', icon: 'success' })
        return
      }
    } catch {
      revealExportReceipt({
        title: '月报已生成，请手动复制',
        desc: '浏览器没有开放剪贴板权限，但本月月报内容已经显示在下方。',
        report: reportShareText
      })
      Taro.showToast({ title: '请手动复制月报', icon: 'none' })
      return
    }

    revealExportReceipt({
      title: '月报已生成，可以先复制内容',
      desc: '当前已完成权益检查和月报整理，文件版导出会在后续补齐。',
      report: reportShareText
    })
    Taro.showToast({ title: '月报已生成', icon: 'none' })
  }

  return (
    <View className='page immersive-page report-immersive-page'>
      <ImmersiveBackdrop variant='report' />
      <View className='page-head'>
        <Text className='section-title'>账目明细</Text>
        <Button className='ghost-btn' onClick={() => Taro.switchTab({ url: '/pages/entry/index' })}>
          记一笔
        </Button>
      </View>

      <View className='section records-dashboard report-immersive-dashboard'>
        <View className='dashboard-top'>
          <Text className='dashboard-label'>月度报告</Text>
          <Text className='dashboard-pill'>{month}</Text>
        </View>
        <Text className='dashboard-value'>{money(summary.balance)}</Text>
        <Text className='dashboard-sub'>本月结余 · 支出 {money(summary.expense)} · 预算用了 {budgetPercent}%</Text>
        <View className='dashboard-progress'>
          <View className='dashboard-progress-bar' style={{ width: budgetWidth }} />
        </View>
        <Text className='dashboard-advice'>{budgetAdvice}</Text>
        {(shoppingReportReceipt || groceryRecords.length > 0) && (
          <View className='report-ledger-flash' data-testid={shoppingReportReceipt ? 'records-shopping-receipt' : undefined}>
            <View>
              <Text className='report-ledger-flash-kicker'>
                {shoppingReportReceipt ? '本次采购已同步月报' : '买菜支出已进月报'}
              </Text>
              <Text className='report-ledger-flash-title'>
                {shoppingReportReceipt
                  ? `${shoppingReportReceipt.name} · ${money(shoppingReportReceipt.amount)}`
                  : `${latestGroceryRecord?.note || '买菜采购'} · ${money(latestGroceryRecord?.amount || 0)}`}
              </Text>
              <Text className='report-ledger-flash-sub'>
                {shoppingReportReceipt
                  ? `${shoppingReportReceipt.count} 项买菜已进入本月月报，预算和分类占比已更新。`
                  : `本月买菜 ${groceryRecords.length} 笔共 ${money(groceryTotal)}，支出和预算已同步。`}
              </Text>
            </View>
            <Text className='report-ledger-flash-pill'>已入账</Text>
          </View>
        )}
        <View className='report-hero-share'>
          <View>
            <Text className='report-hero-share-title'>
              {state.family.premiumEnabled ? '月报已可分享' : '先预览家庭月报'}
            </Text>
            <Text className='report-hero-share-sub'>
              收入、支出、买菜和预算已整理好，直接分享或继续补齐。
            </Text>
            <Text className='report-hero-share-note'>
              下一步：{heroSecondaryAction.label}
            </Text>
          </View>
          <View className='report-hero-share-actions'>
            <Button className='report-hero-share-btn' data-testid='records-export-hero' onClick={exportReport}>
              {state.family.premiumEnabled ? '分享月报' : '预览月报'}
            </Button>
            <Button
              className='report-hero-share-secondary'
              onClick={() => Taro.switchTab({ url: heroSecondaryAction.url })}
            >
              {heroSecondaryAction.label}
            </Button>
          </View>
        </View>
        <View className='report-hero-grid'>
          {reportHeroItems.map((item) => (
            <View className='report-hero-item' key={item.label}>
              <Text className='report-hero-value'>{item.value}</Text>
              <Text className='report-hero-label'>{item.label}</Text>
            </View>
          ))}
        </View>
        <View className='dashboard-strip'>
          <View>
            <Text className='strip-value amount-income'>{money(summary.income)}</Text>
            <Text className='strip-label'>收入</Text>
          </View>
          <View>
            <Text className='strip-value amount-expense'>{money(summary.expense)}</Text>
            <Text className='strip-label'>支出</Text>
          </View>
          <View>
            <Text className='strip-value'>{monthRecords.length}</Text>
            <Text className='strip-label'>流水</Text>
          </View>
        </View>
      </View>

      <View className='section report-review-hub'>
        <View className='report-review-main'>
          <Text className='command-eyebrow'>本月家庭复盘</Text>
          <Text className='report-review-title'>
            {reviewTone}，重点看{topCategory.name === '暂无' ? '第一笔记录' : topCategory.name}
          </Text>
          <Text className='report-review-story'>{reviewStory}</Text>
          <Text className='report-review-note'>{reviewLifeNote}</Text>
        </View>
        <View className='report-review-grid'>
          {reviewNextItems.map((item) => (
            <View className='report-review-item' key={item.label}>
              <View>
                <Text className='report-review-value'>{item.value}</Text>
                <Text className='report-review-label'>{item.label}</Text>
                <Text className='report-review-desc'>{item.desc}</Text>
              </View>
              <Button
                className={item.label === '家人共享' ? 'report-review-btn report-review-btn-share' : 'report-review-btn'}
                onClick={() => (item.label === '家人共享' ? exportReport() : Taro.switchTab({ url: item.url }))}
              >
                {item.action}
              </Button>
            </View>
          ))}
        </View>
      </View>

      <View className='section report-action-hub'>
        <View className='report-action-main'>
          <Text className='command-eyebrow'>月报行动台</Text>
          <Text className='report-action-title'>
            {state.family.premiumEnabled ? '本月月报可以直接分享给家人' : '月报导出是最清晰的高级版入口'}
          </Text>
          <Text className='report-action-sub'>
            把收入、支出、买菜和预算整理成家人能看懂的话，复制失败时也会直接显示正文。
          </Text>
          <View className='report-action-buttons'>
            <Button className='report-action-btn report-action-btn-dark' data-testid='records-export-top' onClick={exportReport}>
              {state.family.premiumEnabled ? '导出本月月报' : '解锁月报导出'}
            </Button>
            <Button className='report-action-btn' onClick={() => Taro.switchTab({ url: '/pages/entry/index' })}>
              继续记一笔
            </Button>
          </View>
          {exportReceipt && (
            <View className='report-export-receipt' data-testid='records-export-receipt'>
              <Text className='report-export-receipt-title'>{exportReceipt.title}</Text>
              <Text className='report-export-receipt-desc'>{exportReceipt.desc}</Text>
              <View className='report-export-copy' data-testid='records-export-copy'>
                {(exportReceipt.report || reportShareText).split('\n').map((line, index) => (
                  <Text className='report-export-copy-line' key={`${line}-${index}`}>
                    {line || ' '}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>
        <View className='report-action-grid'>
          {reportActionItems.map((item, index) => (
            <View className={index === 0 ? 'report-action-item report-action-item-active' : 'report-action-item'} key={item.label}>
              <Text className='report-action-value'>{item.value}</Text>
              <Text className='report-action-label'>{item.label}</Text>
              <Text className='report-action-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section report-radar-card'>
        <View>
          <Text className='command-eyebrow'>月报雷达</Text>
          <Text className='report-radar-title'>结余、预算和重点分类先扫一眼</Text>
          <Text className='report-radar-sub'>{budgetAdvice}</Text>
        </View>
        <View className='report-radar-grid'>
          {reportRadarItems.map((item) => (
            <View className={`report-radar-item report-radar-${item.tone}`} key={item.label}>
              <Text className='report-radar-value'>{item.value}</Text>
              <Text className='report-radar-label'>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section grid metric-grid'>
        <View className='stat-card'>
          <Text className='stat-label'>收入</Text>
          <Text className='stat-value amount-income'>{money(summary.income)}</Text>
        </View>
        <View className='stat-card'>
          <Text className='stat-label'>支出</Text>
          <Text className='stat-value amount-expense'>{money(summary.expense)}</Text>
        </View>
        <View className='stat-card'>
          <Text className='stat-label'>最大分类</Text>
          <Text className='stat-value'>{topCategory.name}</Text>
        </View>
        <View className='stat-card'>
          <Text className='stat-label'>分类金额</Text>
          <Text className='stat-value'>{money(topCategory.amount)}</Text>
        </View>
      </View>

      <View className='section report-pulse-card'>
        <View className='section-header'>
          <Text className='section-title'>趋势快照</Text>
          <Text className='section-link'>{budgetAdvice.includes('健康') ? '健康' : '关注'}</Text>
        </View>
        <View className='report-pulse-list'>
          {reportPulseItems.map((item) => (
            <View className='report-pulse-row' key={item.label}>
              <View className='category-bar-head'>
                <Text className='category-name'>{item.label}</Text>
                <Text className='category-amount'>{item.value}</Text>
              </View>
              <View className='report-pulse-track'>
                <View className={item.className} style={item.style} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className='section grocery-ledger-card'>
        <View>
          <Text className='command-eyebrow'>买菜入账</Text>
          <Text className='grocery-ledger-title'>
            {groceryRecords.length > 0 ? `${groceryRecords.length} 笔采购已进入本月月报` : '买完并记账后会自动进入这里'}
          </Text>
          <Text className='grocery-ledger-sub'>
            {latestGroceryRecord
              ? `最近一笔：${latestGroceryRecord.note || '买菜采购'}，金额 ${money(latestGroceryRecord.amount)}。`
              : '从买菜清单点“买完并记账”，这里会同步展示采购金额和月报影响。'}
          </Text>
        </View>
        <View className='grocery-ledger-stat'>
          <Text className='grocery-ledger-value'>{money(groceryTotal)}</Text>
          <Text className='grocery-ledger-label'>买菜合计</Text>
        </View>
      </View>

      <View className='section card compact-card'>
        <View className='section-header'>
          <Text className='section-title'>分类占比</Text>
          <Text className='section-link'>{topCategory.name}</Text>
        </View>
        {categoryBreakdown.length === 0 ? (
          <View className='empty'>这个月还没有支出分类。</View>
        ) : (
          <View className='category-bars'>
            {categoryBreakdown.map((item) => (
              <View className='category-bar-row' key={item.name}>
                <View className='category-bar-head'>
                  <Text className='category-name'>{item.name}</Text>
                  <Text className='category-amount'>{money(item.amount)}</Text>
                </View>
                <View className='category-track'>
                  <View
                    className='category-fill'
                    style={{ width: `${Math.max(Math.round((item.amount / topCategory.amount) * 100), 8)}%` }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <View className='section report-insight-card'>
        <View className='section-header'>
          <View>
            <Text className='command-eyebrow'>高级洞察</Text>
            <Text className='report-insight-title'>月报会自动总结本月值得关注的变化</Text>
          </View>
          <Text className={state.family.premiumEnabled ? 'status-badge status-done' : 'status-badge'}>
            {state.family.premiumEnabled ? '已解锁' : '高级版'}
          </Text>
        </View>
        <View className='report-insight-grid'>
          {reportInsightItems.map((item) => (
            <View className='report-insight-item' key={item.title}>
              <Text className='report-insight-item-title'>{item.title}</Text>
              <Text className='report-insight-item-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section export-glass-card'>
        <View className='export-glass-head'>
          <View>
            <Text className='command-eyebrow'>高级月报</Text>
            <Text className='export-glass-title'>
              {state.family.premiumEnabled ? '本月报告已准备好' : '把家庭账单整理成可分享月报'}
            </Text>
          </View>
          <Text className={state.family.premiumEnabled ? 'status-badge status-done' : 'status-badge'}>
            {state.family.premiumEnabled ? '已解锁' : '￥9.9/月'}
          </Text>
        </View>
        <Text className='export-glass-sub'>
          {state.family.premiumEnabled
            ? '把收入、支出、预算使用和明细自动整理成分享稿，现在就可以复制给家人复盘。'
            : '把收入、支出、预算使用和明细自动整理，先预览分享稿，再决定是否开通完整月报。'}
        </Text>
        <View className='export-highlight-grid'>
          {exportHighlights.map((item) => (
            <View className='export-highlight' key={item.label}>
              <Text className='export-highlight-value'>{item.value}</Text>
              <Text className='export-highlight-label'>{item.label}</Text>
            </View>
          ))}
        </View>
        <View className='export-step-row'>
          {exportSteps.map((item, index) => (
            <View className='export-step-chip' key={item}>
              <Text className='export-step-index'>{index + 1}</Text>
              <Text className='export-step-text'>{item}</Text>
            </View>
          ))}
        </View>
        <View className='report-value-row'>
          {reportValueItems.map((item) => (
            <View className='report-value-item' key={item.title}>
              <Text className='report-value-title'>{item.title}</Text>
              <Text className='report-value-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
        <View className='two-actions'>
          <Button className='primary-btn' data-testid='records-export' onClick={focusExportAction}>
            回到导出入口
          </Button>
          <Button
            className='secondary-btn'
            onClick={() => (state.family.premiumEnabled ? focusRecordList() : Taro.switchTab({ url: '/pages/profile/index' }))}
          >
            {state.family.premiumEnabled ? '查看流水' : '查看高级版'}
          </Button>
        </View>
      </View>

      <View className='section card filter-card' id='records-list-anchor'>
        <View className='filter-month-block'>
          <Text className='field-label'>月份</Text>
          <InputLike value={month} onChange={setMonth} />
        </View>
        <View className='filter-type-block'>
          <Text className='field-label'>筛选</Text>
          <View className='pill-row filter-segment-row'>
            {filters.map((item) => (
              <Button
                className={filter === item ? 'pill pill-active' : 'pill'}
                key={item}
                onClick={() => setFilter(item)}
              >
                {item === 'all' ? '全部' : item === 'expense' ? '支出' : '收入'}
              </Button>
            ))}
          </View>
        </View>
      </View>

      <View className='section list'>
        <View className='record-list-head'>
          <View>
            <Text className='command-eyebrow'>流水明细</Text>
            <Text className='record-list-title'>
              {records.length === 0 ? '当前筛选没有记录' : `${records.length} 条已进入本月账单`}
            </Text>
          </View>
          <Text className='record-list-note'>删除前需二次确认</Text>
        </View>
        {records.length === 0 ? (
          <View className='empty'>这个月份还没有记录。</View>
        ) : (
          records.map((record) => (
            <View className='list-item record-row' key={record.id}>
              <View className={record.type === 'income' ? 'record-dot record-dot-income' : 'record-dot'}>{record.category.slice(0, 1)}</View>
              <View className='record-main'>
                <View className='list-title-row'>
                  <Text className='list-title'>{record.category}</Text>
                  <Text className={record.type === 'income' ? 'list-title amount-income' : 'list-title amount-expense'}>
                    {record.type === 'income' ? '+' : '-'}
                    {money(record.amount)}
                  </Text>
                </View>
                <Text className='list-meta'>
                  {formatDateLabel(record.date)} · {record.note || '无备注'}
                </Text>
              </View>
              <Button
                className={pendingDeleteId === record.id ? 'record-delete-btn record-delete-btn-confirm' : 'record-delete-btn'}
                onClick={() => requestRemove(record.id)}
              >
                {pendingDeleteId === record.id ? '确认删除' : '删除'}
              </Button>
            </View>
          ))
        )}
      </View>
    </View>
  )
}

function InputLike({ value, onChange }: { value: string; onChange: (nextValue: string) => void }) {
  return (
    <Input
      className='input'
      value={value}
      onInput={(event) => onChange(event.detail.value)}
      placeholder='YYYY-MM'
    />
  )
}

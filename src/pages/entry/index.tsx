import { Button, Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { monthlySummary, useAppState } from '../../services/store'
import { RecordType } from '../../types'
import { today } from '../../utils/date'
import { money, toNumber } from '../../utils/money'

const expenseCategories = ['买菜', '餐饮', '日用', '交通', '孩子', '住房', '医疗']
const incomeCategories = ['工资', '奖金', '副业', '报销', '其他']
const quickAmounts = [12, 26, 58, 99]
const smartDrafts = [
  { label: '晚餐买菜', amount: '58', category: '买菜', note: '晚餐食材' },
  { label: '早餐补货', amount: '26', category: '买菜', note: '鸡蛋牛奶' },
  { label: '通勤出行', amount: '12', category: '交通', note: '地铁公交' }
]
const categoryShortName: Record<string, string> = {
  买菜: '买',
  餐饮: '餐',
  日用: '用',
  交通: '行',
  孩子: '孩',
  住房: '住',
  医疗: '医',
  工资: '薪',
  奖金: '奖',
  副业: '副',
  报销: '报',
  其他: '其'
}

export default function EntryPage() {
  const { state, actions } = useAppState()
  const [type, setType] = useState<RecordType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('买菜')
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [lastReceipt, setLastReceipt] = useState<{
    type: RecordType
    amount: number
    category: string
    note: string
    budgetLeft: number
    budgetRate: number
  } | null>(null)

  const categories = type === 'expense' ? expenseCategories : incomeCategories
  const summary = monthlySummary(state)
  const draftAmount = toNumber(amount)
  const previewExpense = type === 'expense' ? summary.expense + draftAmount : summary.expense
  const previewLeft = state.family.monthlyBudget - previewExpense
  const previewRate = Math.round((previewExpense / state.family.monthlyBudget) * 100)
  const previewWidth = `${Math.min(previewRate, 100)}%`
  const hasAmount = draftAmount > 0
  const entryReady = hasAmount && Boolean(category)
  const entryFlowItems = [
    { label: '金额', done: hasAmount },
    { label: '分类', done: Boolean(category) },
    { label: '入账', done: entryReady }
  ]
  const entryImpactItems = [
    { label: '保存金额', value: draftAmount > 0 ? money(draftAmount) : '待输入' },
    { label: '预算剩余', value: money(previewLeft) },
    { label: '使用进度', value: `${previewRate}%` }
  ]
  function changeType(nextType: RecordType) {
    setType(nextType)
    setCategory(nextType === 'expense' ? expenseCategories[0] : incomeCategories[0])
  }

  function revealReceipt() {
    setTimeout(() => {
      void Taro.pageScrollTo({ scrollTop: 180, duration: 260 })
    }, 30)
  }

  function submit() {
    const value = toNumber(amount)
    if (value <= 0) {
      Taro.showToast({ title: '请输入金额', icon: 'none' })
      return
    }

    actions.addRecord({
      type,
      amount: value,
      category,
      date,
      note
    })
    setLastReceipt({
      type,
      amount: value,
      category,
      note,
      budgetLeft: previewLeft,
      budgetRate: previewRate
    })
    setAmount('')
    setNote('')
    Taro.showToast({ title: '已记账', icon: 'success' })
    revealReceipt()
  }

  function addFavoriteQuickRecord() {
    const quickRecord = {
      type: 'expense' as RecordType,
      amount: 26,
      category: '买菜',
      date,
      note: '早餐补货'
    }
    const nextExpense = summary.expense + quickRecord.amount
    const nextBudgetLeft = state.family.monthlyBudget - nextExpense
    const nextBudgetRate = Math.round((nextExpense / state.family.monthlyBudget) * 100)

    actions.addRecord(quickRecord)
    setType(quickRecord.type)
    setCategory(quickRecord.category)
    setAmount('')
    setNote('')
    setLastReceipt({
      type: quickRecord.type,
      amount: quickRecord.amount,
      category: quickRecord.category,
      note: quickRecord.note,
      budgetLeft: nextBudgetLeft,
      budgetRate: nextBudgetRate
    })
    Taro.showToast({ title: '已快记一笔', icon: 'success' })
    revealReceipt()
  }

  function useSmartDraft(item: (typeof smartDrafts)[number]) {
    setType('expense')
    setAmount(item.amount)
    setCategory(item.category)
    setNote(item.note)
  }

  return (
    <View className='page immersive-page entry-immersive-page'>
      <ImmersiveBackdrop variant='entry' />
      <View className='hero immersive-hero entry-immersive-hero'>
        <Text className='hero-kicker'>记一笔</Text>
        <Text className='hero-title'>今天家里花了什么，马上记下来</Text>
        <Text className='hero-subtitle'>
          本月已支出 {money(summary.expense)}，预算还剩 {money(summary.budgetLeft)}。
        </Text>
        <View className='hero-depth-panel entry-depth-panel'>
          <Text className='hero-depth-kicker'>快记空间</Text>
          <Text className='hero-depth-value'>{draftAmount > 0 ? money(draftAmount) : '点金额开始'}</Text>
          <Text className='hero-depth-sub'>{draftAmount > 0 ? `${category} · 保存后预算 ${previewRate}%` : '常用金额和场景草稿都在下方。'}</Text>
        </View>
      </View>

      <View className='section entry-panel'>
        <View className='entry-speed-card'>
          <View>
            <Text className='command-eyebrow'>3 步快记</Text>
            <Text className='entry-speed-title'>
              {entryReady ? '金额和分类已就绪，确认后就能入账' : '先选金额，分类已经帮你备好'}
            </Text>
          </View>
          <View className='entry-speed-side'>
            <View className='entry-speed-pills'>
              {entryFlowItems.map((item) => (
                <View className={item.done ? 'entry-speed-pill entry-speed-pill-done' : 'entry-speed-pill'} key={item.label}>
                  {item.label}
                </View>
              ))}
            </View>
            <Button className='entry-favorite-quick-btn' data-testid='entry-favorite-quick' onClick={addFavoriteQuickRecord}>
              常用快记
            </Button>
          </View>
        </View>

        {lastReceipt && (
          <View className='entry-receipt-card entry-receipt-card-top' data-testid='entry-receipt'>
            <View className='entry-receipt-main'>
              <Text className='command-eyebrow'>保存完成</Text>
              <Text className='entry-receipt-title'>
                {lastReceipt.category} {lastReceipt.type === 'income' ? '收入' : '支出'} {money(lastReceipt.amount)} 已入账
              </Text>
              <Text className='entry-receipt-sub'>
                {lastReceipt.note || '这笔记录'} 已进入本月账本，预算剩余 {money(lastReceipt.budgetLeft)}，使用进度 {lastReceipt.budgetRate}%。
              </Text>
            </View>
            <View className='entry-receipt-stat'>
              <Text className='entry-receipt-value'>{money(lastReceipt.budgetLeft)}</Text>
              <Text className='entry-receipt-label'>预算剩余</Text>
            </View>
            <View className='entry-receipt-actions'>
              <Button className='entry-receipt-btn entry-receipt-btn-dark' onClick={() => Taro.navigateTo({ url: '/pages/records/index' })}>
                看月报
              </Button>
              <Button className='entry-receipt-btn' onClick={() => setLastReceipt(null)}>
                继续记
              </Button>
            </View>
          </View>
        )}

        <View className='entry-tabs'>
          <Button className={type === 'expense' ? 'entry-tab entry-tab-active' : 'entry-tab'} onClick={() => changeType('expense')}>
              支出
            </Button>
          <Button className={type === 'income' ? 'entry-tab entry-tab-active' : 'entry-tab'} onClick={() => changeType('income')}>
              收入
            </Button>
        </View>

        <View className='amount-box'>
          <Text className='amount-prefix'>{type === 'expense' ? '-' : '+'}</Text>
          <Input
            data-testid='entry-amount'
            className='amount-input'
            type='digit'
            placeholder='0.00'
            value={amount}
            onInput={(event) => setAmount(event.detail.value)}
          />
        </View>

        <View className='entry-quick-pick-panel'>
          <View>
            <Text className='command-eyebrow'>常用金额</Text>
            <View className='quick-amounts'>
              {quickAmounts.map((value) => (
                <Button className={amount === String(value) ? 'quick-chip quick-chip-active' : 'quick-chip'} key={value} onClick={() => setAmount(String(value))}>
                  {money(value)}
                </Button>
              ))}
            </View>
          </View>

          <View className={entryReady ? 'entry-fast-action entry-fast-action-ready' : 'entry-fast-action'}>
            <View>
              <Text className='entry-fast-kicker'>一键保存</Text>
              <Text className='entry-fast-title'>
                {entryReady ? `${category} ${money(draftAmount)}，保存后预算 ${previewRate}%` : '点金额后就能保存，备注可稍后补。'}
              </Text>
            </View>
            <Button className='entry-fast-save-btn' data-testid='entry-save-fast' onClick={submit}>
              {entryReady ? '确认' : '待输入'}
            </Button>
          </View>

          <View>
            <Text className='command-eyebrow'>场景草稿</Text>
            <View className='entry-smart-row'>
              {smartDrafts.map((item) => (
                <Button
                  className={note === item.note && amount === item.amount ? 'entry-smart-chip entry-smart-chip-active' : 'entry-smart-chip'}
                  key={item.label}
                  onClick={() => useSmartDraft(item)}
                >
                  <Text className='entry-smart-title'>{item.label}</Text>
                  <Text className='entry-smart-meta'>{money(toNumber(item.amount))}</Text>
                </Button>
              ))}
            </View>
          </View>
        </View>

        <View className='entry-category-strip'>
          {categories.map((item) => (
            <Button
              className={category === item ? 'entry-category-pill entry-category-pill-active' : 'entry-category-pill'}
              key={item}
              onClick={() => setCategory(item)}
            >
              <Text className='entry-category-dot'>{categoryShortName[item] || item.slice(0, 1)}</Text>
              {item}
            </Button>
          ))}
        </View>

        <View className='entry-impact-card'>
          <View>
            <Text className='command-eyebrow'>保存预览</Text>
            <Text className='entry-impact-title'>
              {draftAmount > 0 ? `${category}会让本月预算用到 ${previewRate}%` : '输入金额后立刻预览预算变化'}
            </Text>
          </View>
          <View className='entry-impact-grid'>
            {entryImpactItems.map((item) => (
              <View className='entry-impact-item' key={item.label}>
                <Text className='entry-impact-value'>{item.value}</Text>
                <Text className='entry-impact-label'>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className='entry-preview'>
          <View className='entry-preview-top'>
            <Text className='insight-eyebrow'>{category} · 保存后预算剩余</Text>
            <Text className='insight-main'>{money(previewLeft)}</Text>
          </View>
          <View className='progress entry-progress'>
            <View className='progress-bar' style={{ width: previewWidth }} />
          </View>
          <Text className='insight-sub'>
            {type === 'expense'
              ? `这笔保存后，本月支出会到 ${money(previewExpense)}。`
              : '收入不会消耗预算，会让家庭结余更好看。'}
          </Text>
        </View>

        <View className='entry-meta-grid'>
          <View>
            <Text className='field-label'>日期</Text>
            <Input
              data-testid='entry-date'
              className='input compact-input'
              type='text'
              placeholder='YYYY-MM-DD'
              value={date}
              onInput={(event) => setDate(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>备注</Text>
            <Input
              data-testid='entry-note'
              className='input compact-input'
              placeholder='例如 菜市场买晚餐'
              value={note}
              onInput={(event) => setNote(event.detail.value)}
            />
          </View>
        </View>

        <Button className='primary-btn entry-save-btn' data-testid='entry-save' onClick={submit}>
          {draftAmount > 0 ? `保存这笔 · ${money(draftAmount)}` : '先选金额'}
        </Button>
      </View>
    </View>
  )
}

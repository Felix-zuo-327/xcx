import { Button, Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { useAppState } from '../../services/store'
import { money, toNumber } from '../../utils/money'

const MENU_SHOPPING_RECEIPT_KEY = 'menu-shopping-receipt-v1'
const SHOPPING_REPORT_RECEIPT_KEY = 'shopping-report-receipt-v1'

const groceryPresets = [
  { name: '鸡蛋', quantity: '10个', price: '12', note: '早餐和蒸蛋' },
  { name: '时令青菜', quantity: '500g', price: '10', note: '晚餐配菜' },
  { name: '牛奶', quantity: '1箱', price: '49', note: '早餐囤货' },
  { name: '豆腐', quantity: '1盒', price: '5', note: '清淡家常菜' }
]
const auditShoppingDemoItems = [
  { name: '时令青菜', quantity: '500g', estimatedPrice: 10, note: '晚餐配菜' },
  { name: '鸡蛋', quantity: '10个', estimatedPrice: 12, note: '早餐和蒸蛋' },
  { name: '豆腐', quantity: '1盒', estimatedPrice: 5, note: '清淡家常菜' }
]

function compactList(values: string[], fallback = '按需采购') {
  const compacted = Array.from(new Set(values.filter(Boolean)))
  if (compacted.length === 0) return fallback
  if (compacted.length <= 2) return compacted.join(' + ')
  return `${compacted.slice(0, 2).join(' + ')} 等 ${compacted.length} 种`
}

function shoppingSourceKey(item: { note: string }) {
  return item.note.includes('食材') ? item.note : '手动补货'
}

export default function ShoppingPage() {
  const { state, actions } = useAppState()
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [estimatedPrice, setEstimatedPrice] = useState('')
  const [note, setNote] = useState('')
  const [lastLedgerReceipt, setLastLedgerReceipt] = useState<{
    name: string
    amount: number
    count: number
  } | null>(null)
  const [menuShoppingReceipt, setMenuShoppingReceipt] = useState<{
    title: string
    count: number
    cost: number
  } | null>(null)

  const pendingItems = state.shopping.filter((item) => !item.purchased)
  const purchasedItems = state.shopping.filter((item) => item.purchased)
  const menuLinkedItems = state.shopping.filter((item) => item.note.includes('食材'))
  const menuLinkedPendingItems = pendingItems.filter((item) => item.note.includes('食材'))
  const pendingGroups = pendingItems.reduce<Array<{
    key: string
    name: string
    sourceKey: string
    items: typeof pendingItems
    totalPrice: number
    quantities: string[]
    notes: string[]
  }>>((groups, item) => {
    const sourceKey = shoppingSourceKey(item)
    const existing = groups.find((group) => group.name === item.name && group.sourceKey === sourceKey)
    if (existing) {
      existing.items.push(item)
      existing.totalPrice += item.estimatedPrice
      existing.quantities.push(item.quantity)
      if (item.note) existing.notes.push(item.note)
      return groups
    }

    groups.push({
      key: `${sourceKey}-${item.name}`,
      name: item.name,
      sourceKey,
      items: [item],
      totalPrice: item.estimatedPrice,
      quantities: [item.quantity],
      notes: item.note ? [item.note] : []
    })
    return groups
  }, [])
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const nextMenuItem = menuLinkedPendingItems[0]
  const convertedCount = purchasedItems.filter((item) => item.convertedRecordId).length
  const latestConvertedItem = purchasedItems.find((item) => item.convertedRecordId)
  const unrecordedPurchasedItems = purchasedItems.filter((item) => !item.convertedRecordId)
  const nextUnrecordedItem = unrecordedPurchasedItems[0]
  const unrecordedTotal = unrecordedPurchasedItems.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const purchasedTotal = purchasedItems.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const menuLinkedTotal = menuLinkedPendingItems.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const cartPreviewTotal = pendingTotal + toNumber(estimatedPrice)
  const cartBudgetHint = cartPreviewTotal > 0 ? `这轮采购预计 ${money(cartPreviewTotal)}，买完可同步到买菜分类。` : '选一个常买物品，自动带出数量、价格和备注。'
  const relayOwner = state.family.members.find((member) => member.role !== 'owner') || state.family.members[0]
  const getShoppingMemberName = (memberName: string) => memberName.replace(/^审核员/, '') || memberName
  const relayOwnerName = relayOwner ? getShoppingMemberName(relayOwner.name) : '家人'
  const nextGroup = pendingGroups[0]
  const nextGroupIds = nextGroup?.items.map((item) => item.id) || []
  const shoppingActionItems = [
    { label: '下一项', value: nextGroup?.name || '无待买', desc: nextGroup ? compactList(nextGroup.quantities) : '今天不用采购' },
    { label: '来源', value: nextGroup?.notes.some((item) => item.includes('食材')) ? '菜单食材' : '手动补货', desc: nextGroup ? compactList(nextGroup.notes, '按需采购') : '清单为空' },
    { label: '入账进度', value: `${convertedCount} 项`, desc: '已同步到月报' }
  ]
  const shoppingStatusStats = [
    { value: `${pendingItems.length}`, label: '待买' },
    { value: money(menuLinkedTotal), label: '菜单食材' },
    { value: `${convertedCount}`, label: '已入账' }
  ]

  useDidShow(() => {
    try {
      const storedReceipt = Taro.getStorageSync(MENU_SHOPPING_RECEIPT_KEY)
      if (!storedReceipt) return
      setMenuShoppingReceipt(JSON.parse(storedReceipt))
      Taro.removeStorageSync(MENU_SHOPPING_RECEIPT_KEY)
    } catch {
      setMenuShoppingReceipt(null)
    }
  })

  function usePreset(item: (typeof groceryPresets)[number]) {
    setName(item.name)
    setQuantity(item.quantity)
    setEstimatedPrice(item.price)
    setNote(item.note)
  }

  function addItem() {
    if (!name.trim()) {
      Taro.showToast({ title: '请输入菜名或物品', icon: 'none' })
      return
    }

    actions.addShopping({
      name: name.trim(),
      quantity: quantity.trim() || '1份',
      estimatedPrice: toNumber(estimatedPrice),
      note: note.trim()
    })
    setName('')
    setQuantity('')
    setEstimatedPrice('')
    setNote('')
    Taro.showToast({ title: '已加入清单', icon: 'success' })
  }

  function markGroupPurchased(itemIds: string[]) {
    itemIds.forEach((itemId) => actions.toggleShopping(itemId))
    Taro.showToast({ title: '已标记已买', icon: 'success' })
  }

  function convertGroupToRecord(itemIds: string[]) {
    const selectedItems = state.shopping.filter((item) => itemIds.includes(item.id) && !item.convertedRecordId)
    const receiptAmount = selectedItems.reduce((sum, item) => sum + item.estimatedPrice, 0)
    itemIds.forEach((itemId) => actions.convertShoppingToRecord(itemId))
    if (selectedItems.length > 0) {
      const receipt = {
        name: selectedItems.length === 1 ? selectedItems[0].name : `${selectedItems[0].name}等 ${selectedItems.length} 项`,
        amount: receiptAmount,
        count: selectedItems.length
      }
      setLastLedgerReceipt(receipt)
      Taro.setStorageSync(SHOPPING_REPORT_RECEIPT_KEY, JSON.stringify(receipt))
    }
  }

  function prepareAuditShoppingDemo() {
    auditShoppingDemoItems.forEach((item) => actions.addShopping(item))
    Taro.showToast({ title: '已放入晚餐清单', icon: 'success' })
  }

  return (
    <View className='page immersive-page shopping-immersive-page'>
      <ImmersiveBackdrop variant='shopping' />
      <View className='hero immersive-hero shopping-immersive-hero'>
        <Text className='hero-kicker'>买菜清单</Text>
        <Text className='hero-title'>先列清单，买完一键记到账里</Text>
        <Text className='hero-subtitle'>待买 {pendingItems.length} 项，预计 {money(pendingTotal)}。</Text>
        <View className='hero-depth-panel shopping-depth-panel'>
          <Text className='hero-depth-kicker'>采购空间</Text>
          <Text className='hero-depth-value'>{nextGroup?.name || '清单清爽'}</Text>
          <Text className='hero-depth-sub'>{nextGroup ? `下一组 ${compactList(nextGroup.quantities)}` : '去菜单页补一个晚餐计划。'}</Text>
        </View>
      </View>

      <View className='section shopping-action-hub'>
        <View className='shopping-action-main'>
          <Text className='command-eyebrow'>采购行动台 · {pendingItems.length} 项待买 · {money(pendingTotal)}</Text>
          <Text className='shopping-action-title'>
            {nextGroup ? `先处理 ${nextGroup.name}，买完直接入账` : '今天没有待买项，可以去菜单页补计划'}
          </Text>
          <Text className='shopping-action-sub'>
            {nextGroup
              ? `这一组预计 ${money(nextGroup.totalPrice)}，家人打开也能接着买，完成后会进入买菜分类和月报。`
              : '清单为空时，先从菜单推荐或常买补货开始添加。'}
          </Text>
          {lastLedgerReceipt && (
            <View className='shopping-action-receipt'>
              <View>
                <Text className='shopping-action-receipt-title'>{lastLedgerReceipt.name} 已入账</Text>
                <Text className='shopping-action-receipt-sub'>
                  已进买菜分类和本月月报，可直接查看影响。
                </Text>
              </View>
              <Text className='shopping-action-receipt-amount'>{money(lastLedgerReceipt.amount)}</Text>
              <Button
                className='shopping-action-receipt-btn'
                data-testid='shopping-receipt-report'
                onClick={() => Taro.navigateTo({ url: '/pages/records/index' })}
              >
                查看月报
              </Button>
            </View>
          )}
          {menuShoppingReceipt && (
            <View className='shopping-menu-receipt' data-testid='shopping-menu-receipt'>
              <View>
                <Text className='shopping-menu-receipt-title'>{menuShoppingReceipt.title} 已同步</Text>
                <Text className='shopping-menu-receipt-sub'>
                  {menuShoppingReceipt.count} 项菜单食材已到清单，买完可直接入账进月报。
                </Text>
              </View>
              <Text className='shopping-menu-receipt-amount'>{money(menuShoppingReceipt.cost)}</Text>
            </View>
          )}
          <View className='shopping-action-buttons'>
            {nextGroup ? (
              <>
                <Button className='shopping-action-btn' onClick={() => markGroupPurchased(nextGroupIds)}>
                  标记已买
                </Button>
                <Button className='shopping-action-btn shopping-action-btn-dark' data-testid='shopping-action-convert' onClick={() => convertGroupToRecord(nextGroupIds)}>
                  买完并记账
                </Button>
              </>
            ) : (
              <>
                <Button className='shopping-action-btn shopping-action-btn-dark' onClick={() => Taro.switchTab({ url: '/pages/menu/index' })}>
                  去菜单补一餐
                </Button>
                <Button className='shopping-action-btn' onClick={() => usePreset(groceryPresets[0])}>
                  快速补货
                </Button>
              </>
            )}
          </View>
        </View>
        <View className='shopping-action-grid'>
          {shoppingActionItems.map((item, index) => (
            <View className={index === 0 ? 'shopping-action-item shopping-action-item-active' : 'shopping-action-item'} key={item.label}>
              <Text className='shopping-action-value'>{item.value}</Text>
              <Text className='shopping-action-label'>{item.label}</Text>
              <Text className='shopping-action-desc'>{item.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {pendingGroups.length === 0 && (
        <View className='section shopping-demo-card' data-testid='shopping-demo-card'>
          <View>
            <Text className='command-eyebrow'>晚餐补货</Text>
            <Text className='shopping-demo-title'>去菜单选一餐，食材自动进清单</Text>
            <Text className='shopping-demo-sub'>
              清单空着时，先从菜单生成晚餐食材；想省事也可以直接放入常备晚餐。
            </Text>
          </View>
          <View className='shopping-demo-list'>
            {auditShoppingDemoItems.map((item) => (
              <View className='shopping-demo-item' key={item.name}>
                <Text className='shopping-demo-name'>{item.name}</Text>
                <Text className='shopping-demo-meta'>
                  {item.quantity} · {money(item.estimatedPrice)}
                </Text>
              </View>
            ))}
          </View>
          <View className='shopping-demo-actions'>
            <Button className='shopping-demo-btn shopping-demo-btn-dark' data-testid='shopping-demo-menu' onClick={() => Taro.switchTab({ url: '/pages/menu/index' })}>
              去菜单生成清单
            </Button>
            <Button className='shopping-demo-btn shopping-demo-btn-light' data-testid='shopping-demo-prepare' onClick={prepareAuditShoppingDemo}>
              快速放入晚餐
            </Button>
          </View>
        </View>
      )}

      <View className='section card form shopping-form'>
        <View className='section-header'>
          <Text className='section-title'>快速加菜</Text>
          <Text className='section-link'>常买补货</Text>
        </View>
        <View className='quick-grocery-row'>
          {groceryPresets.map((item) => (
            <Button
              className={name === item.name ? 'quick-grocery quick-grocery-active' : 'quick-grocery'}
              key={item.name}
              onClick={() => usePreset(item)}
            >
              <Text className='quick-grocery-name'>{item.name}</Text>
              <Text className='quick-grocery-meta'>{money(toNumber(item.price))}</Text>
            </Button>
          ))}
        </View>
        <View className='shopping-basket-preview'>
          <View>
            <Text className='command-eyebrow'>采购篮预览</Text>
            <Text className='shopping-basket-title'>{cartBudgetHint}</Text>
          </View>
          <View className='shopping-basket-pill'>
            <Text>{name || '待添加'}</Text>
          </View>
        </View>
        <View className='shopping-quick-form'>
          <View className='shopping-name-field'>
            <Text className='field-label'>菜名 / 物品</Text>
            <Input
              data-testid='shopping-name'
              className='input compact-input'
              value={name}
              placeholder='例如 西兰花'
              onInput={(event) => setName(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>数量</Text>
            <Input
              data-testid='shopping-quantity'
              className='input compact-input'
              value={quantity}
              placeholder='例如 1颗'
              onInput={(event) => setQuantity(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>预计价格</Text>
            <Input
              data-testid='shopping-price'
              className='input compact-input'
              type='digit'
              value={estimatedPrice}
              placeholder='例如 9'
              onInput={(event) => setEstimatedPrice(event.detail.value)}
            />
          </View>
        </View>
        <View className='shopping-note-row'>
          <Text className='field-label'>备注</Text>
          <Input
            data-testid='shopping-note'
            className='input compact-input'
            value={note}
            placeholder='例如 做晚餐'
            onInput={(event) => setNote(event.detail.value)}
          />
        </View>
        <Button className='primary-btn' data-testid='shopping-add' onClick={addItem}>
          加入买菜清单
        </Button>
      </View>

      <View className='section shopping-status-card shopping-status-compact'>
        <View>
          <Text className='command-eyebrow'>家人接力</Text>
          <Text className='shopping-status-title'>
            {nextGroup ? `${relayOwnerName}可以接着买 ${nextGroup.name}` : '今天清单已经清爽'}
          </Text>
          <Text className='shopping-status-sub'>
            {nextMenuItem
              ? `菜单还有 ${menuLinkedPendingItems.length} 项食材待买，下一项 ${nextMenuItem.name}。`
              : '菜单、补货和入账都在同一个家庭账本里。'}
          </Text>
          <View className='shopping-status-members'>
            {state.family.members.slice(0, 3).map((member) => (
              <View className='shopping-status-member' key={member.id}>
                <View className='shopping-status-avatar'>
                  {getShoppingMemberName(member.name).slice(0, 1)}
                </View>
                <Text className='shopping-status-name'>{getShoppingMemberName(member.name)}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className='shopping-status-side'>
          <View className='shopping-status-grid'>
            {shoppingStatusStats.map((item) => (
              <View className='shopping-status-stat' key={item.label}>
                <Text className='shopping-status-value'>{item.value}</Text>
                <Text className='shopping-status-label'>{item.label}</Text>
              </View>
            ))}
          </View>
          <Button className='shopping-status-btn' onClick={() => Taro.switchTab({ url: '/pages/menu/index' })}>
            推荐菜单
          </Button>
        </View>
      </View>

      {pendingGroups.length === 0 && !lastLedgerReceipt && latestConvertedItem && (
        <View className='section ledger-receipt-card'>
          <View>
            <Text className='command-eyebrow'>入账回执</Text>
            <Text className='ledger-receipt-title'>
              {latestConvertedItem.name} 已同步到账本
            </Text>
            <Text className='ledger-receipt-sub'>
              已进入买菜分类和本月月报，预算和分类占比已同步更新。
            </Text>
          </View>
          <View className='ledger-receipt-stat'>
            <Text className='ledger-receipt-value'>{money(latestConvertedItem.estimatedPrice)}</Text>
            <Text className='ledger-receipt-label'>1 项已入账</Text>
          </View>
          <Button className='secondary-btn ledger-receipt-btn' onClick={() => Taro.navigateTo({ url: '/pages/records/index' })}>
            查看月报
          </Button>
        </View>
      )}

      <View className='section'>
        <View className='section-header'>
          <Text className='section-title'>待买</Text>
        </View>
        <View className='list'>
          {pendingGroups.length === 0 ? (
            <View className='shopping-empty-card'>
              <Text className='shopping-empty-title'>还没有待买项</Text>
              <Text className='shopping-empty-sub'>先去菜单补一餐，食材会自动回到这里；也可以直接放入一组常备晚餐。</Text>
              <View className='shopping-empty-actions'>
                <Button className='shopping-empty-btn shopping-empty-btn-dark' data-testid='shopping-empty-menu' onClick={() => Taro.switchTab({ url: '/pages/menu/index' })}>
                  去菜单补一餐
                </Button>
                <Button className='shopping-empty-btn' data-testid='shopping-empty-prepare' onClick={prepareAuditShoppingDemo}>
                  放入常备晚餐
                </Button>
              </View>
            </View>
          ) : (
            pendingGroups.map((group) => (
              <View className='list-item task-card shopping-item' key={group.key}>
                <View className='shopping-check'>{group.items.length > 1 ? group.items.length : '待'}</View>
                <View className='shopping-item-main'>
                  <View className='list-title-row'>
                    <Text className='list-title'>{group.name}</Text>
                    <View className='shopping-item-tags'>
                      <Text className='shopping-source-tag'>
                        {group.notes.some((item) => item.includes('食材')) ? '菜单食材' : '手动添加'}
                      </Text>
                      <Text className='price-badge'>{money(group.totalPrice)}</Text>
                    </View>
                  </View>
                  <Text className='list-meta'>
                    {compactList(group.quantities)} · {compactList(group.notes, '无备注')}
                  </Text>
                  <Text className='shopping-merge-meta'>
                    {group.items.length > 1 ? `已合并 ${group.items.length} 条` : '买完可入账'}
                  </Text>
                  <View className='shopping-item-actions'>
                    <Button className='shopping-item-convert-btn' data-testid={`shopping-convert-${group.key}`} onClick={() => convertGroupToRecord(group.items.map((item) => item.id))}>
                      买完并记账
                    </Button>
                    <Button className='shopping-item-mark-btn' onClick={() => markGroupPurchased(group.items.map((item) => item.id))}>
                      标记已买
                    </Button>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      <View className='section'>
        <View className='section-header'>
          <Text className='section-title'>已买</Text>
          {purchasedItems.length > 0 && (
            <Text className='shopping-purchased-count'>{convertedCount}/{purchasedItems.length} 已入账</Text>
          )}
        </View>
        {nextUnrecordedItem && (
          <View className='shopping-unrecorded-alert'>
            <View>
              <Text className='shopping-unrecorded-kicker'>待补记到账</Text>
              <Text className='shopping-unrecorded-title'>
                {unrecordedPurchasedItems.length} 项已买未入账，共 {money(unrecordedTotal)}
              </Text>
              <Text className='shopping-unrecorded-sub'>
                下一项：{nextUnrecordedItem.name}，补记后会进入本月月报。
              </Text>
            </View>
            <Button className='shopping-unrecorded-btn' onClick={() => convertGroupToRecord([nextUnrecordedItem.id])}>
              补记
            </Button>
          </View>
        )}
        <View className='list'>
          {purchasedItems.length === 0 ? (
            <View className='empty'>买完的物品会出现在这里。</View>
          ) : (
            purchasedItems.map((item) => (
              <View className='list-item task-card task-card-done shopping-purchased-item' key={item.id}>
                <View className={item.convertedRecordId ? 'shopping-purchased-check shopping-purchased-check-done' : 'shopping-purchased-check'}>
                  {item.convertedRecordId ? '账' : '买'}
                </View>
                <View className='shopping-purchased-main'>
                  <View className='list-title-row'>
                    <Text className='list-title'>{item.name}</Text>
                    <Text className={item.convertedRecordId ? 'status-badge status-done' : 'status-badge'}>
                      {item.convertedRecordId ? '已记账' : '待补记'}
                    </Text>
                  </View>
                  <Text className='list-meta'>
                    {item.quantity} · {item.note || '家庭采购'}
                  </Text>
                </View>
                <View className='shopping-purchased-side'>
                  <Text className='shopping-purchased-amount'>{money(item.estimatedPrice)}</Text>
                  {!item.convertedRecordId && (
                    <Button className='shopping-purchased-btn' onClick={() => convertGroupToRecord([item.id])}>
                      补记到账
                    </Button>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  )
}

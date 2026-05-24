import { Button, Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { ImmersiveBackdrop } from '../../components/ImmersiveBackdrop'
import { recommendMenus } from '../../services/menu'
import { useAppState } from '../../services/store'
import { money, toNumber } from '../../utils/money'

const MENU_SHOPPING_RECEIPT_KEY = 'menu-shopping-receipt-v1'

export default function MenuPage() {
  const { state, actions } = useAppState()
  const [people, setPeople] = useState('3')
  const [budget, setBudget] = useState('80')
  const [taste, setTaste] = useState('家常')
  const [generated, setGenerated] = useState(false)
  const [menuReceipt, setMenuReceipt] = useState<{
    title: string
    count: number
    cost: number
  } | null>(null)

  const menus = useMemo(
    () =>
      recommendMenus({
        people: Math.max(Math.round(toNumber(people)), 1),
        budget: toNumber(budget) || 80,
        taste,
        shopping: state.shopping
      }),
    [budget, people, state.shopping, taste]
  )
  const bestBudgetMenu = menus.reduce((best, current) => (current.cost < best.cost ? current : best), menus[0])
  const inBudgetCount = menus.filter((menu) => menu.cost <= (toNumber(budget) || 80)).length
  const pendingShoppingCount = state.shopping.filter((item) => !item.purchased).length
  const bestIngredientCost = bestBudgetMenu.ingredients.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const tastePresets = ['家常', '清淡', '下饭', '孩子爱吃']
  const flowSteps = ['选菜单', '加买菜', '买完记账']
  const dinnerMoodItems = [
    { label: '今晚风格', value: taste },
    { label: '人均成本', value: money(bestBudgetMenu.cost / Math.max(Math.round(toNumber(people)), 1)) },
    { label: '准备事项', value: `${bestBudgetMenu.ingredients.length} 项` }
  ]
  const dinnerTimelineItems = [
    { title: '先定菜单', desc: bestBudgetMenu.title },
    { title: '同步清单', desc: `${bestBudgetMenu.ingredients.length} 项食材` },
    { title: '买完入账', desc: '自动进月报' }
  ]
  const pendingShopping = state.shopping.filter((item) => !item.purchased)
  const bestBudgetMenuNote = `${bestBudgetMenu.title} 食材`
  const missingBestIngredients = bestBudgetMenu.ingredients.filter(
    (ingredient) =>
      !pendingShopping.some(
        (item) => item.name === ingredient.name && item.quantity === ingredient.quantity && item.note === bestBudgetMenuNote
      )
  )
  const bestMenuSynced = missingBestIngredients.length === 0
  const missingBestIngredientCost = missingBestIngredients.reduce((sum, item) => sum + item.estimatedPrice, 0)
  const menuSyncItems = [
    { value: `${bestBudgetMenu.ingredients.length}项`, label: bestMenuSynced ? '已同步食材' : '食材进清单' },
    { value: money(bestMenuSynced ? bestIngredientCost : missingBestIngredientCost), label: bestMenuSynced ? '本餐采购' : '待加入采购' },
    { value: `${pendingShoppingCount + missingBestIngredients.length}项`, label: bestMenuSynced ? '当前待买' : '加入后待买' }
  ]
  const dinnerActionItems = [
    { label: '今晚首选', value: bestBudgetMenu.title, active: true },
    { label: '预计采购', value: money(bestIngredientCost), active: false },
    { label: missingBestIngredients.length > 0 ? '加入后待买' : '已在清单', value: `${pendingShoppingCount + missingBestIngredients.length}项`, active: false }
  ]

  function missingIngredientsForMenu(menu: (typeof menus)[number]) {
    const note = `${menu.title} 食材`
    return menu.ingredients.filter(
      (ingredient) =>
        !pendingShopping.some(
          (item) => item.name === ingredient.name && item.quantity === ingredient.quantity && item.note === note
        )
    )
  }

  function addIngredients(menuId: string, options: { successToast?: boolean } = {}) {
    const menu = menus.find((candidate) => candidate.id === menuId)
    if (!menu) return 0

    const note = `${menu.title} 食材`
    const nextIngredients = menu.ingredients.filter(
      (ingredient) =>
        !pendingShopping.some(
          (item) => item.name === ingredient.name && item.quantity === ingredient.quantity && item.note === note
        )
    )

    if (nextIngredients.length === 0) {
      if (options.successToast !== false) {
        Taro.showToast({ title: '食材已在清单里', icon: 'none' })
      }
      return 0
    }

    nextIngredients.forEach((ingredient) => {
      actions.addShopping({
        name: ingredient.name,
        quantity: ingredient.quantity,
        estimatedPrice: ingredient.estimatedPrice,
        note
      })
    })
    setMenuReceipt({
      title: menu.title,
      count: nextIngredients.length,
      cost: nextIngredients.reduce((sum, ingredient) => sum + ingredient.estimatedPrice, 0)
    })
    if (options.successToast !== false) {
      Taro.showToast({ title: `已加入${nextIngredients.length}项`, icon: 'success' })
    }
    return nextIngredients.length
  }

  function addIngredientsAndOpenShopping(menuId: string) {
    const menu = menus.find((candidate) => candidate.id === menuId)
    if (!menu) return

    const note = `${menu.title} 食材`
    const nextIngredients = menu.ingredients.filter(
      (ingredient) =>
        !pendingShopping.some(
          (item) => item.name === ingredient.name && item.quantity === ingredient.quantity && item.note === note
        )
    )
    const addedCount = addIngredients(menuId, { successToast: false })
    Taro.setStorageSync(
      MENU_SHOPPING_RECEIPT_KEY,
      JSON.stringify({
        title: menu.title,
        count: addedCount || menu.ingredients.length,
        cost: addedCount > 0
          ? nextIngredients.reduce((sum, ingredient) => sum + ingredient.estimatedPrice, 0)
          : menu.ingredients.reduce((sum, ingredient) => sum + ingredient.estimatedPrice, 0)
      })
    )
    Taro.switchTab({ url: '/pages/shopping/index' })
  }

  return (
    <View className='page immersive-page menu-immersive-page'>
      <ImmersiveBackdrop variant='menu' />
      <View className='hero immersive-hero menu-immersive-hero'>
        <Text className='hero-kicker'>菜单推荐</Text>
        <Text className='hero-title'>按人数和预算，帮家里想今天吃什么</Text>
        <Text className='hero-subtitle'>选好菜单后，食材可以直接进买菜清单，买完还能一键记账。</Text>
        <View className='hero-depth-panel menu-depth-panel'>
          <Text className='hero-depth-kicker'>晚餐空间</Text>
          <Text className='hero-depth-value'>{bestBudgetMenu.title}</Text>
          <Text className='hero-depth-sub'>{money(bestBudgetMenu.cost)} · {bestBudgetMenu.ingredients.length} 项食材</Text>
        </View>
      </View>

      <View className='section command-card menu-command'>
        <View className='menu-command-main'>
          <Text className='command-eyebrow'>今晚推荐</Text>
          <Text className='menu-command-title'>{bestBudgetMenu.title}</Text>
          <Text className='menu-command-sub'>
            {inBudgetCount} 套在预算内，预计 {money(bestBudgetMenu.cost)}，{missingBestIngredients.length > 0 ? `还差 ${missingBestIngredients.length} 项食材` : '食材已在清单里'}。
          </Text>
        </View>
        <View className='menu-command-rail'>
          <View className='menu-command-pill menu-command-pill-active'>
            <Text className='menu-command-pill-value'>{people}人</Text>
            <Text className='menu-command-pill-label'>今晚用餐</Text>
          </View>
          <View className='menu-command-pill'>
            <Text className='menu-command-pill-value'>{money(bestBudgetMenu.cost)}</Text>
            <Text className='menu-command-pill-label'>预计花费</Text>
          </View>
          <View className='menu-command-pill'>
            <Text className='menu-command-pill-value'>{pendingShoppingCount + missingBestIngredients.length}项</Text>
            <Text className='menu-command-pill-label'>{missingBestIngredients.length > 0 ? '加入后待买' : '当前待买'}</Text>
          </View>
        </View>
      </View>

      <View className='section dinner-action-hub'>
        <View className='dinner-action-main'>
          <Text className='command-eyebrow'>{menuReceipt || missingBestIngredients.length === 0 ? '已同步清单' : '晚餐行动台'}</Text>
          <Text className='dinner-action-title'>
            {menuReceipt || missingBestIngredients.length === 0 ? `${bestBudgetMenu.title} 可以去采购了` : `${bestBudgetMenu.title}，现在就能变成采购清单`}
          </Text>
          <Text className='dinner-action-sub'>
            {menuReceipt
              ? `${menuReceipt.count} 项食材已加入，去买菜页处理后会自动进入家庭月报。`
              : missingBestIngredients.length === 0
                ? '这道菜的食材已经在清单里，直接去买菜页处理下一项就好。'
                : `还缺 ${missingBestIngredients.length} 项，预计 ${money(missingBestIngredients.reduce((sum, item) => sum + item.estimatedPrice, 0))}，加入后家人就能接着买。`}
          </Text>
          <View className='dinner-action-ingredients'>
            {bestBudgetMenu.ingredients.slice(0, 4).map((item) => (
              <Text className='dinner-action-chip' key={item.name}>
                {item.name}
              </Text>
            ))}
          </View>
          {(menuReceipt || missingBestIngredients.length === 0) && (
            <View className='dinner-action-next'>
              <View>
                <Text className='dinner-action-next-title'>下一步去买菜页</Text>
                <Text className='dinner-action-next-sub'>家人可以直接接着买，买完一键入账并同步月报。</Text>
              </View>
              <Text className='dinner-action-next-pill'>{pendingShoppingCount} 项待买</Text>
            </View>
          )}
          <View className={missingBestIngredients.length === 0 ? 'dinner-action-buttons dinner-action-buttons-single' : 'dinner-action-buttons'}>
            <Button
              className='dinner-action-btn dinner-action-btn-dark'
              data-testid='menu-action-add-best'
              onClick={() => addIngredientsAndOpenShopping(bestBudgetMenu.id)}
            >
              {missingBestIngredients.length === 0 ? '去买菜处理清单' : '加入并去买菜'}
            </Button>
            {missingBestIngredients.length > 0 && (
              <Button
                className='dinner-action-btn'
                data-testid='menu-action-add-only'
                onClick={() => addIngredients(bestBudgetMenu.id)}
              >
                只加入清单
              </Button>
            )}
          </View>
        </View>
        <View className='dinner-action-grid'>
          {dinnerActionItems.map((item) => (
            <View className={item.active ? 'dinner-action-item dinner-action-item-active' : 'dinner-action-item'} key={item.label}>
              <Text className='dinner-action-value'>{item.value}</Text>
              <Text className='dinner-action-label'>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section dinner-mood-card'>
        <View>
          <Text className='command-eyebrow'>今晚餐桌计划</Text>
          <Text className='dinner-mood-title'>把“吃什么、买什么、记什么”提前想好</Text>
          <Text className='dinner-mood-sub'>
            {bestBudgetMenu.title} 适合 {people} 人，预算内完成，买完后会自然沉淀到家庭月报。
          </Text>
        </View>
        <View className='dinner-mood-grid'>
          {dinnerMoodItems.map((item) => (
            <View className='dinner-mood-item' key={item.label}>
              <Text className='dinner-mood-value'>{item.value}</Text>
              <Text className='dinner-mood-label'>{item.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section menu-hero-card'>
        <View>
          <Text className='command-eyebrow'>今日首选</Text>
          <Text className='menu-feature-title'>{bestBudgetMenu.title}</Text>
          <Text className='list-meta'>{bestBudgetMenu.reason}</Text>
          <View className='menu-ingredient-strip'>
            {bestBudgetMenu.ingredients.slice(0, 3).map((item) => (
              <Text className='menu-ingredient-chip' key={item.name}>
                {item.name}
              </Text>
            ))}
          </View>
        </View>
        <View className='menu-feature-price'>
          <Text className='mini-stat-value'>{money(bestBudgetMenu.cost)}</Text>
          <Text className='mini-stat-label'>预计成本</Text>
        </View>
        {bestMenuSynced ? (
          <View className='menu-feature-status'>
            <Text className='menu-feature-status-title'>食材已在清单里</Text>
            <Text className='menu-feature-status-sub'>从上方行动台进入买菜，家人也能接着处理。</Text>
          </View>
        ) : (
          <Button
            className='primary-btn menu-feature-btn'
            data-testid={`menu-add-${bestBudgetMenu.id}`}
            onClick={() => addIngredients(bestBudgetMenu.id)}
          >
            加入买菜清单
          </Button>
        )}
      </View>

      <View className='section menu-flow-card'>
        <View>
          <Text className='command-eyebrow'>晚餐闭环</Text>
          <Text className='menu-flow-title'>从推荐到入账，只保留 3 步</Text>
        </View>
        <View className='menu-flow-steps'>
          {flowSteps.map((item, index) => (
            <View className={index === 0 ? 'menu-flow-step menu-flow-step-active' : 'menu-flow-step'} key={item}>
              <Text className='menu-flow-index'>{index + 1}</Text>
              <Text className='menu-flow-label'>{item}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className='section dinner-timeline-card'>
        {dinnerTimelineItems.map((item, index) => (
          <View className='dinner-timeline-item' key={item.title}>
            <Text className='dinner-timeline-index'>{index + 1}</Text>
            <View>
              <Text className='dinner-timeline-title'>{item.title}</Text>
              <Text className='dinner-timeline-desc'>{item.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {!bestMenuSynced && (
        <View className='section menu-sync-card'>
          <View>
            <Text className='command-eyebrow'>同步预览</Text>
            <Text className='menu-sync-title'>加入后，买菜和记账会自动接上</Text>
            <Text className='menu-sync-sub'>
              当前首选菜单会生成 {bestBudgetMenu.ingredients.length} 条采购项，买完后直接沉淀到买菜分类和月报里。
            </Text>
          </View>
          <View className='menu-sync-grid'>
            {menuSyncItems.map((item) => (
              <View className='menu-sync-item' key={item.label}>
                <Text className='menu-sync-value'>{item.value}</Text>
                <Text className='menu-sync-label'>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {menuReceipt && (
        <View className='section menu-receipt-card'>
          <View>
            <Text className='command-eyebrow'>菜单回执</Text>
            <Text className='menu-receipt-title'>{menuReceipt.title} 已进入买菜清单</Text>
            <Text className='menu-receipt-sub'>
              {menuReceipt.count} 项食材已同步，家人打开买菜页就能继续采购，买完后可记入月报。
            </Text>
            <View className='menu-receipt-next'>
              <Text>下一步</Text>
              <Text>去买菜页处理第一项，完成后报表会自动更新。</Text>
            </View>
          </View>
          <View className='menu-receipt-stat'>
            <Text className='menu-receipt-value'>{money(menuReceipt.cost)}</Text>
            <Text className='menu-receipt-label'>预计采购</Text>
          </View>
          <Button className='secondary-btn menu-receipt-btn' onClick={() => Taro.switchTab({ url: '/pages/shopping/index' })}>
            去买菜
          </Button>
        </View>
      )}

      <View className='section card form menu-form'>
        <View className='section-header'>
          <Text className='section-title'>今晚条件</Text>
          <Text className='section-link'>{inBudgetCount} 套可选</Text>
        </View>
        <View className='grid'>
          <View>
            <Text className='field-label'>用餐人数</Text>
            <Input
              data-testid='menu-people'
              className='input compact-input'
              type='number'
              value={people}
              placeholder='例如 3'
              onInput={(event) => setPeople(event.detail.value)}
            />
          </View>
          <View>
            <Text className='field-label'>预算</Text>
            <Input
              data-testid='menu-budget'
              className='input compact-input'
              type='digit'
              value={budget}
              placeholder='例如 80'
              onInput={(event) => setBudget(event.detail.value)}
            />
          </View>
        </View>
        <View>
          <Text className='field-label'>口味偏好</Text>
          <View className='quick-grocery-row taste-row'>
            {tastePresets.map((item) => (
              <Button className={taste === item ? 'quick-grocery quick-grocery-active' : 'quick-grocery'} key={item} onClick={() => setTaste(item)}>
                {item}
              </Button>
            ))}
          </View>
          <Input
            data-testid='menu-taste'
            className='input compact-input'
            value={taste}
            placeholder='例如 清淡、下饭、孩子爱吃'
            onInput={(event) => setTaste(event.detail.value)}
          />
        </View>
        <Button className='primary-btn' data-testid='menu-generate' onClick={() => setGenerated(true)}>
          生成晚餐
        </Button>
      </View>

      <View className='section'>
        <View className='section-header'>
          <Text className='section-title'>推荐结果</Text>
          <Text className='section-link'>{generated ? '可加入清单' : '预览'}</Text>
        </View>
        {!generated ? (
          <View className='preview-list menu-preview-grid'>
            {menus.map((menu) => (
              <View className='menu-teaser menu-teaser-rich' key={menu.id}>
                <View className='menu-thumb'>{menu.title.slice(0, 1)}</View>
                <View className='menu-teaser-main'>
                  <Text className='list-title'>{menu.title}</Text>
                  <Text className='list-meta'>
                    {money(menu.cost)} · {menu.tags.slice(0, 3).join(' / ')}
                  </Text>
                </View>
                <Text className='list-meta'>
                  需买：{menu.ingredients.slice(0, 3).map((item) => item.name).join('、')}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View className='list'>
            {menus.map((menu) => {
              const missingIngredients = missingIngredientsForMenu(menu)
              const synced = missingIngredients.length === 0

              return (
                <View className='list-item menu-card' key={menu.id}>
                  <View className='menu-card-head'>
                    <View className='menu-thumb'>{menu.title.slice(0, 1)}</View>
                    <Text className={synced ? 'status-badge status-done' : 'price-badge'}>
                      {synced ? '已同步' : money(menu.cost)}
                    </Text>
                  </View>
                  <View className='list-title-row'>
                    <Text className='list-title'>{menu.title}</Text>
                  </View>
                  <Text className='list-meta'>{menu.reason}</Text>
                  <View className='pill-row section'>
                    {menu.tags.map((tag) => (
                      <Text className='pill' key={tag}>
                        {tag}
                      </Text>
                    ))}
                  </View>
                  <Text className='list-meta'>
                    食材：{menu.ingredients.map((item) => `${item.name}${item.quantity}`).join('、')}
                  </Text>
                  <Text className='list-meta'>做法：{menu.steps.join('；')}</Text>
                  <View className='two-actions'>
                    <Button
                      className={synced ? 'secondary-btn menu-card-action-synced' : 'primary-btn'}
                      data-testid={`menu-add-${menu.id}`}
                      onClick={() => (synced ? addIngredientsAndOpenShopping(menu.id) : addIngredients(menu.id))}
                    >
                      {synced ? '已在清单，去买菜' : `加入缺少的 ${missingIngredients.length} 项`}
                    </Button>
                  </View>
                </View>
              )
            })}
          </View>
        )}
      </View>

      <View className='section notice'>
        这里先按家常口味和预算给出稳定推荐，之后可以继续补充更多家庭偏好。
      </View>
    </View>
  )
}

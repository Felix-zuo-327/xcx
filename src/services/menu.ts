import { MenuRecommendation, ShoppingItem } from '../types'

interface MenuInput {
  people: number
  budget: number
  taste: string
  shopping: ShoppingItem[]
}

const baseMenus = [
  {
    title: '番茄牛肉炖饭',
    tags: ['省心', '一锅出'],
    ingredients: [
      { name: '牛肉', quantity: '300g', estimatedPrice: 32 },
      { name: '番茄', quantity: '3个', estimatedPrice: 8 },
      { name: '土豆', quantity: '2个', estimatedPrice: 6 },
      { name: '米饭', quantity: '2碗', estimatedPrice: 4 }
    ],
    steps: ['牛肉焯水后翻炒', '加入番茄和土豆炖煮', '收汁后盖在米饭上'],
    reason: '主食和菜合在一起，适合工作日晚餐，预算也容易控制。'
  },
  {
    title: '清炒时蔬配鸡蛋羹',
    tags: ['清淡', '老人小孩友好'],
    ingredients: [
      { name: '时令青菜', quantity: '500g', estimatedPrice: 10 },
      { name: '鸡蛋', quantity: '4个', estimatedPrice: 7 },
      { name: '豆腐', quantity: '1盒', estimatedPrice: 5 }
    ],
    steps: ['青菜快炒保留口感', '鸡蛋加温水蒸成蛋羹', '豆腐凉拌或煎香'],
    reason: '清淡好消化，适合想控制开销和油盐的一餐。'
  },
  {
    title: '香煎鸡腿饭',
    tags: ['高蛋白', '便当'],
    ingredients: [
      { name: '鸡腿肉', quantity: '500g', estimatedPrice: 24 },
      { name: '西兰花', quantity: '1颗', estimatedPrice: 9 },
      { name: '胡萝卜', quantity: '2根', estimatedPrice: 4 },
      { name: '米饭', quantity: '2碗', estimatedPrice: 4 }
    ],
    steps: ['鸡腿肉腌制后煎熟', '蔬菜焯水后调味', '搭配米饭分装'],
    reason: '饱腹感强，还可以多做一份留作第二天午餐。'
  }
]

export function recommendMenus(input: MenuInput): MenuRecommendation[] {
  const ownedNames = new Set(input.shopping.map((item) => item.name))

  return baseMenus.map((menu, index) => {
    const discount = menu.ingredients.filter((item) => ownedNames.has(item.name)).length * 3
    const peopleScale = Math.max(input.people, 1) / 2
    const cost = Math.max(
      Math.round(menu.ingredients.reduce((sum, item) => sum + item.estimatedPrice, 0) * peopleScale - discount),
      8
    )
    const budgetFit = cost <= input.budget ? '预算内' : '略超预算'

    return {
      id: `menu-${index + 1}`,
      title: menu.title,
      cost,
      people: input.people,
      tags: [budgetFit, input.taste || '家常', ...menu.tags],
      ingredients: menu.ingredients,
      steps: menu.steps,
      reason: `${menu.reason} 当前按 ${input.people} 人估算，${budgetFit}。`
    }
  })
}

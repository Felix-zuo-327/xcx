export type RecordType = 'expense' | 'income'

export interface FamilyMember {
  id: string
  name: string
  role: 'owner' | 'member'
}

export interface Family {
  id: string
  name: string
  inviteCode: string
  monthlyBudget: number
  members: FamilyMember[]
  premiumEnabled: boolean
  premiumStartedAt?: string
}

export interface UserAccount {
  registered: boolean
  nickname: string
  phone: string
  loginProvider: 'demo' | 'wechat'
  synced: boolean
  createdAt: string
}

export interface AccountRecord {
  id: string
  type: RecordType
  amount: number
  category: string
  date: string
  note: string
  memberId: string
}

export interface ShoppingItem {
  id: string
  name: string
  quantity: string
  estimatedPrice: number
  note: string
  purchased: boolean
  convertedRecordId?: string
}

export interface MemoItem {
  id: string
  content: string
  tag: string
  pinned: boolean
  done: boolean
  createdAt: string
}

export interface MenuRecommendation {
  id: string
  title: string
  cost: number
  people: number
  tags: string[]
  ingredients: Array<{
    name: string
    quantity: string
    estimatedPrice: number
  }>
  steps: string[]
  reason: string
}

export interface AppState {
  currentUserId: string
  currentFamilyId: string
  account: UserAccount
  family: Family
  records: AccountRecord[]
  shopping: ShoppingItem[]
  memos: MemoItem[]
}

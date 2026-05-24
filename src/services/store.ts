import Taro from '@tarojs/taro'
import { useEffect, useMemo, useState } from 'react'
import { AccountRecord, AppState, MemoItem, ShoppingItem, UserAccount } from '../types'
import { currentMonth, today } from '../utils/date'

const STORAGE_KEY = 'family-ledger-state-v1'

const initialState: AppState = {
  currentUserId: 'member-1',
  currentFamilyId: 'family-1',
  account: {
    registered: false,
    nickname: '我',
    phone: '',
    loginProvider: 'demo',
    synced: false,
    createdAt: today()
  },
  family: {
    id: 'family-1',
    name: '我们的小家',
    inviteCode: 'FAMILY2026',
    monthlyBudget: 4200,
    premiumEnabled: false,
    members: [
      { id: 'member-1', name: '我', role: 'owner' },
      { id: 'member-2', name: '家人', role: 'member' }
    ]
  },
  records: [
    {
      id: 'record-1',
      type: 'expense',
      amount: 86,
      category: '买菜',
      date: today(),
      note: '晚餐食材',
      memberId: 'member-1'
    },
    {
      id: 'record-2',
      type: 'income',
      amount: 8000,
      category: '工资',
      date: `${currentMonth()}-01`,
      note: '本月收入',
      memberId: 'member-1'
    }
  ],
  shopping: [
    {
      id: 'shop-1',
      name: '鸡蛋',
      quantity: '10个',
      estimatedPrice: 12,
      note: '早餐和蒸蛋',
      purchased: false
    }
  ],
  memos: [
    {
      id: 'memo-1',
      content: '周末检查水电燃气账单',
      tag: '缴费',
      pinned: true,
      done: false,
      createdAt: today()
    }
  ]
}

let state = readState()
const listeners = new Set<() => void>()

function readState(): AppState {
  try {
    const stored = Taro.getStorageSync(STORAGE_KEY)
    return stored ? normalizeState(JSON.parse(stored)) : initialState
  } catch {
    return initialState
  }
}

function normalizeState(candidate: Partial<AppState>): AppState {
  const account: UserAccount = {
    ...initialState.account,
    ...candidate.account
  }

  return {
    ...initialState,
    ...candidate,
    account,
    family: {
      ...initialState.family,
      ...candidate.family,
      members: candidate.family?.members || initialState.family.members,
      inviteCode: candidate.family?.inviteCode || initialState.family.inviteCode,
      premiumEnabled: Boolean(candidate.family?.premiumEnabled)
    },
    records: candidate.records || initialState.records,
    shopping: candidate.shopping || initialState.shopping,
    memos: candidate.memos || initialState.memos
  }
}

function saveState(nextState: AppState) {
  state = nextState
  Taro.setStorageSync(STORAGE_KEY, JSON.stringify(nextState))
  listeners.forEach((listener) => listener())
}

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

function update(updater: (current: AppState) => AppState) {
  saveState(updater(state))
}

export function resetDemoData() {
  saveState(initialState)
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getState() {
  return state
}

export function useAppState() {
  const [snapshot, setSnapshot] = useState(state)

  useEffect(() => {
    const unsubscribe = subscribe(() => setSnapshot(getState()))
    return () => {
      unsubscribe()
    }
  }, [])

  const actions = useMemo(
    () => ({
      addRecord(record: Omit<AccountRecord, 'id' | 'memberId'>) {
        update((current) => ({
          ...current,
          records: [
            {
              ...record,
              id: id('record'),
              memberId: current.currentUserId
            },
            ...current.records
          ]
        }))
      },
      deleteRecord(recordId: string) {
        update((current) => ({
          ...current,
          records: current.records.filter((record) => record.id !== recordId),
          shopping: current.shopping.map((item) =>
            item.convertedRecordId === recordId ? { ...item, convertedRecordId: undefined } : item
          )
        }))
      },
      addShopping(item: Omit<ShoppingItem, 'id' | 'purchased'>) {
        update((current) => ({
          ...current,
          shopping: [
            {
              ...item,
              id: id('shop'),
              purchased: false
            },
            ...current.shopping
          ]
        }))
      },
      toggleShopping(itemId: string) {
        update((current) => ({
          ...current,
          shopping: current.shopping.map((item) =>
            item.id === itemId ? { ...item, purchased: !item.purchased } : item
          )
        }))
      },
      convertShoppingToRecord(itemId: string) {
        update((current) => {
          const item = current.shopping.find((candidate) => candidate.id === itemId)
          if (!item || item.convertedRecordId) return current

          const record: AccountRecord = {
            id: id('record'),
            type: 'expense',
            amount: item.estimatedPrice,
            category: '买菜',
            date: today(),
            note: `${item.name} ${item.quantity}${item.note ? `，${item.note}` : ''}`,
            memberId: current.currentUserId
          }

          return {
            ...current,
            records: [record, ...current.records],
            shopping: current.shopping.map((candidate) =>
              candidate.id === itemId
                ? { ...candidate, purchased: true, convertedRecordId: record.id }
                : candidate
            )
          }
        })
      },
      addMemo(memo: Omit<MemoItem, 'id' | 'createdAt' | 'done'>) {
        update((current) => ({
          ...current,
          memos: [
            {
              ...memo,
              id: id('memo'),
              createdAt: today(),
              done: false
            },
            ...current.memos
          ]
        }))
      },
      toggleMemo(memoId: string) {
        update((current) => ({
          ...current,
          memos: current.memos.map((memo) => (memo.id === memoId ? { ...memo, done: !memo.done } : memo))
        }))
      },
      registerAccount(nickname: string, phone: string) {
        update((current) => ({
          ...current,
          account: {
            registered: true,
            nickname,
            phone,
            loginProvider: process.env.TARO_ENV === 'h5' ? 'demo' : 'wechat',
            synced: process.env.TARO_ENV !== 'h5',
            createdAt: current.account.createdAt || today()
          },
          family: {
            ...current.family,
            members: current.family.members.map((member) =>
              member.id === current.currentUserId ? { ...member, name: nickname } : member
            )
          }
        }))
      },
      updateFamily(name: string, monthlyBudget: number) {
        update((current) => ({
          ...current,
          family: {
            ...current.family,
            name,
            monthlyBudget
          }
        }))
      },
      openPremium() {
        update((current) => ({
          ...current,
          family: {
            ...current.family,
            premiumEnabled: true,
            premiumStartedAt: today()
          }
        }))
      },
      simulateJoinFamily(inviteCode?: string) {
        update((current) => {
          if (inviteCode && inviteCode !== current.family.inviteCode) return current
          if (current.family.members.some((member) => member.id === 'member-3')) return current

          return {
            ...current,
            family: {
              ...current.family,
              members: [
                ...current.family.members,
                { id: 'member-3', name: '新家人', role: 'member' }
              ]
            }
          }
        })
      },
      resetDemoData
    }),
    []
  )

  return { state: snapshot, actions }
}

export function monthlySummary(appState: AppState, month = currentMonth()) {
  const records = appState.records.filter((record) => record.date.startsWith(month))
  const income = records
    .filter((record) => record.type === 'income')
    .reduce((sum, record) => sum + record.amount, 0)
  const expense = records
    .filter((record) => record.type === 'expense')
    .reduce((sum, record) => sum + record.amount, 0)

  return {
    income,
    expense,
    balance: income - expense,
    budgetLeft: appState.family.monthlyBudget - expense,
    budgetRate: Math.min(expense / appState.family.monthlyBudget, 1)
  }
}

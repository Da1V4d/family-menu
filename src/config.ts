import type { Account, MealOption } from './types'

// 全局配置
export const APP = {
  name: '家庭点餐',
  dataKey: 'family-menu:data',
  sessionKey: 'family-menu:session',
  settingsKey: 'family-menu:settings',
  gistFile: 'family-menu-data.json',
  gistDescription: '家庭点餐系统数据（family-menu app data）',
  sessionDays: 7,
  maxVotesPerUser: 3,
  topNConfirm: 3,
  syncInterval: 30000,
} as const

// 家庭成员账号
export const USERS: Account[] = [
  {
    username: 'daiwei',
    displayName: '大伟',
    avatar: '🧑‍🍳',
    passwordHash: '687c62d5423482108768414c59041a741a37ad2acb7b1a5f0136db2da1511145',
  },
  {
    username: 'zhangwencheng',
    displayName: '文程',
    avatar: '👩‍🍳',
    passwordHash: 'a3b80e1a4578284a57811a09a0c8ecfabd034a559c1c3c7b7449acca1ee2de49',
  },
]

export const MEALS: MealOption[] = [
  { id: 'lunch', name: '午餐', icon: '🌞' },
  { id: 'dinner', name: '晚餐', icon: '🌙' },
]

export const CATEGORIES: string[] = ['蔬菜', '肉类', '蛋奶', '水产', '豆制品', '主食', '调料', '其他']

export const UNITS: string[] = ['个', '克', '斤', '袋', '瓶', '盒', '根', '颗', '把', '块']

export const DISH_EMOJIS: string[] = [
  '🍳', '🍅', '🥬', '🥕', '🥦', '🌽', '🥔', '🍆', '🫑', '🧄',
  '🍗', '🍖', '🥩', '🍤', '🐟', '🦆', '🥚', '🫘', '🍄', '🥒',
  '🍜', '🍚', '🥘', '🍲', '🥟', '🍛', '🥗', '🌮', '🍝', '🥣',
]

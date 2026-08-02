// 全局配置
export const APP = {
  name: '家庭点餐',
  // localStorage keys
  dataKey: 'family-menu:data',
  sessionKey: 'family-menu:session',
  settingsKey: 'family-menu:settings',
  // Gist 中存放数据的文件名
  gistFile: 'family-menu-data.json',
  gistDescription: '家庭点餐系统数据（family-menu app data）',
  sessionDays: 7,
  // 投票规则：每人每餐最多投几道菜；确认时取票数前几名
  maxVotesPerUser: 3,
  topNConfirm: 3,
  // 自动同步间隔（毫秒）
  syncInterval: 30000,
}

// 家庭成员账号（密码以 SHA-256 哈希存储，纯前端仅用于区分身份、防误触）
// 默认密码：daiwei → dw123456，zhangwencheng → zwc123456
// 如需修改：printf '新密码' | shasum -a 256，替换下面的 passwordHash 即可
export const USERS = [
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

export const MEALS = [
  { id: 'lunch', name: '午餐', icon: '🌞' },
  { id: 'dinner', name: '晚餐', icon: '🌙' },
]

export const CATEGORIES = ['蔬菜', '肉类', '蛋奶', '水产', '豆制品', '主食', '调料', '其他']

export const UNITS = ['个', '克', '斤', '袋', '瓶', '盒', '根', '颗', '把', '块']

// 菜谱图标备选 emoji
export const DISH_EMOJIS = [
  '🍳', '🍅', '🥬', '🥕', '🥦', '🌽', '🥔', '🍆', '🫑', '🧄',
  '🍗', '🍖', '🥩', '🍤', '🐟', '🦆', '🥚', '🫘', '🍄', '🥒',
  '🍜', '🍚', '🥘', '🍲', '🥟', '🍛', '🥗', '🌮', '🍝', '🥣',
]

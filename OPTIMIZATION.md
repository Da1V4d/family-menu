# Family Menu 优化建议

> 分析日期：2026-08-02

---

## 一、点餐页面（Order.tsx）交互优化

### 问题 1：投票按钮状态逻辑存在死代码

**位置**：`src/pages/Order.tsx` 第 217-227 行

```tsx
// 当前代码
className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
  n > 0 && voted
    ? 'bg-[var(--apple-blue)] text-white'
    : voted
    ? 'bg-[var(--apple-blue)] text-white'    // ← 和上一分支完全一样
    : 'bg-gray-100 text-gray-400'
}`}
```

当 `voted` 为 true 时，无论 `n > 0` 还是 `n === 0`，最终都是蓝色背景白色文字。建议简化为：

```tsx
className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
  voted
    ? 'bg-[var(--apple-blue)] text-white'
    : 'bg-gray-100 text-gray-400'
}`}
```

### 问题 2：投满 3 票后，未投菜品缺少不可点状态提示

**位置**：`src/pages/Order.tsx` 第 187-234 行

当用户已投满 `APP.maxVotesPerUser`（3）票后，再点击未投票的菜品仅通过 toast 提示"每人每餐最多投 3 道"，但那些菜品本身没有视觉上的"禁用"状态，用户需反复尝试才能理解限制。

**建议**：投满票后，未投菜品应呈现明显禁用态（如降低透明度、灰显、不显示投按钮），并在 hover/active 时给出明确提示。

### 问题 3：按票数排序

当前可点菜品按菜谱创建顺序排列。随着菜谱增多，高票菜品可能沉在列表底部。

**建议**：可点菜品按当前票数倒序排列，让用户快速看到最热选项。

### 问题 4：确认菜单按钮条件展示

**位置**：`src/pages/Order.tsx` 第 167-172 行

无论是否有人投票，"确认菜单 ›" 按钮始终存在且可点。点击后进入弹窗才提示"还没有人投票"。

**建议**：没有投票时，按钮置灰或不展示，避免无效操作路径。

### 问题 5：我的已投票数显示不够醒目

投了 2/3 票和已投 0/3 票，视觉效果差别不大。用户可能不记得自己投了几道。

**建议**：头部信息区域增加一个小进度指示（如 ●●○ 圆点或进度条），让用户一眼知道已投数量。

---

## 二、图标优化

### 现状

项目全局使用 emoji 作为图标，跨平台渲染不一致、大小不统一、缺乏统一风格。以下是全量清单：

| 使用位置 | 当前图标 | 用途 |
|---------|---------|------|
| BottomNav - 点餐 | `🍽️` | 导航 |
| BottomNav - 食材 | `🥬` | 导航 |
| BottomNav - 菜谱 | `📖` | 导航 |
| BottomNav - 我的 | `⚙️` | 导航 |
| 确认状态 | `✅` | 状态 |
| 同步成功 | `✅` | Toast |
| 错误提示 | `❌` | Toast |
| 警告提示 | `⚠️` | Toast/删除确认 |
| 云端同步标题 | `☁️` | 设置页 |
| 空状态 - 缺菜 | `🛒` | Order |
| 空状态 - 没人投票 | `🗳️ | Order 确认弹窗 |
| Modal 关闭 | `✕` | Modal 组件 |
| 删除按钮 | `🗑️` | 食材 列表项 |
| 减少数量 | `−` | 食材 数量调节 |
| 增加数量 | `+` | 添加食材 |
| 删除配料 | `×` | IngredientPicker |

### 建议方案

引入一套轻量 SVG 图标（如 Lucide Icons 或直接内联 SVG），保证：
- 所有图标线条粗细、尺寸风格统一
- 可通过 `currentColor` 继承 text 颜色
- 跨平台渲染一致（emoji 在 Windows/Android 上容貌差异很大）
- 支持无障碍（aria-hidden、aria-label）

**替代 Emoji 的场景**：导航图标、操作图标、状态图标均应用 SVG。  
**保留 Emoji 的场景**：菜谱卡片上的菜 icon（`🍅`、`🍗` 等）——这是用户自定义的内容，应保持自由选 emoji 的体验。

---

## 三、成员配置确认

### 当前实现（正确）

成员定义全部在 `src/config.ts` 文件的 `USERS` 常量中硬编码：

```ts
export const USERS: Account[] = [
  { username: 'daiwei', displayName: '大伟', avatar: '🧑‍🍳', passwordHash: '...' },
  { username: 'zhangwencheng', displayName: '文程', avatar: '👩‍🍳', passwordHash: '...' },
]
```

登录时通过 `store.tsx` 的 `login()` 匹配 `USERS` 列表 + 校验 SHA-256 密码哈希。  
设置页（Settings.tsx）中没有任何"管理成员""新增/删除用户"的 UI。

### ✅ 确认结论

这是**正确的设计决策**——家庭成员固定且少（仅 2 人），成员信息属于"业务配置"而非"运行时数据"，写在代码中合理，不需要通过 UI 管理。无需在此点上做修改。

---

## 四、其他细节优化

### 问题 1：useMemo 依赖数组冗余

**位置**：`src/pages/Order.tsx` 第 31 行

```tsx
}, [data, meal, data.recipes, data.ingredients])
```

`data.recipes` 和 `data.ingredients` 已包含在 `data` 变化中，重复声明会误导开发者认为有独立的追踪逻辑。简化为：

```tsx
}, [data, meal])
```

### 问题 2：无障碍支持缺失

- 投票按钮缺 `aria-pressed` 属性
- 投票数字区域缺 `aria-live`
- 增减数量按钮缺 `aria-label`
- 已确认菜单中的菜品列表缺语义化标记（可用 `<ol>`）

### 问题 3：食材单位"克"扣减精度

**位置**：`src/lib/data.ts` 第 27 行 `changeQty` 使用 delta = ±1

当食材单位为"克"时，步进 1 克过小（应该 50 或 100），而为"个"时步进 1 正好。建议根据 `unit` 设置不同步长。

---

## 五、优先级建议

| 优先级 | 问题 | 原因 |
|:------:|------|------|
| P0 | 图标统一 | 影响整体观感，多处平台渲染差异明显 |
| P0 | 投票投满后禁用态 | 当前交互会让用户困惑，直接影响核心功能 |
| P1 | 按票数排序 | 菜谱多了之后体验下降 |
| P1 | 确认菜单按钮条件 | 消除无效操作路径 |
| P2 | useMemo 依赖清理 | 代码可维护性 |
| P2 | 食材单位步长 | 影响操作效率 |
| P3 | 无障碍支持 | 渐进增强 |
| P3 | 删除投票死代码 | 可读性 |

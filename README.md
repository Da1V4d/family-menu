# 🍚 家庭点餐系统

手机端 H5 家庭点餐小应用：管理食材库存 → 按库存匹配可点的菜 → 两人投票（午/晚餐）→ 确认后自动扣减食材。

## 功能

- **今日点餐**：午/晚餐分区，宽松模式匹配（主料有货即可点），每人每餐最多投 3 道，确认菜单取票数前 3 名并自动按菜谱配料扣减食材库存；取消确认自动返还。
- **食材管理**：分类分组、搜索、数量快速增减、增删改。
- **菜谱管理**：增删改查，emoji 图标 + 可选网络图片，主/辅料及用量，适用餐别，做法备注；可输入新食材名自动建档。
- **登录**：固定家庭账号，纯前端校验（SHA-256），localStorage 会话 7 天有效。
- **云同步**：数据存 GitHub 私有 Gist（单个 JSON 文件），配置 Token 后自动同步，两台手机共享数据；未配置时仅本机 localStorage。

## 账号

| 用户名 | 默认密码 |
|---|---|
| `daiwei` | `dw123456` |
| `zhangwencheng` | `zwc123456` |

改密码：`printf '新密码' | shasum -a 256`，把输出的哈希替换 `src/config.js` 中对应用户的 `passwordHash`。

## 本地开发

```bash
npm install
npm run dev
```

## 部署到 GitHub Pages（一次性操作）

1. 在 GitHub 新建 **Public** 仓库 `family-menu`（不要勾选 README）。
2. 推送代码：
   ```bash
   git init && git add -A && git commit -m "init"
   git branch -M main
   git remote add origin git@github.com:Da1V4d/family-menu.git
   git push -u origin main
   ```
3. 仓库 Settings → Pages → Source 选 **GitHub Actions**。
4. push 后 Action 自动构建发布，访问 `https://da1v4d.github.io/family-menu/`。
5. 手机浏览器打开后"添加到主屏幕"，即得类 App 体验。

## 配置云端同步（每台手机一次）

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens**，生成一个只勾 **gist** 权限的 Token。
2. App 内「我的」页粘贴 Token，保存并同步。首次会自动创建私有 Gist，之后两台手机自动共享数据（每 30 秒拉取一次）。

## 技术栈

React 18 + Vite + Tailwind CSS + HashRouter，GitHub Actions 自动部署 Pages。

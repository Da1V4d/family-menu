---
name: deploy-monitor
description: 检查 family-menu 项目的 GitHub Actions 部署状态和线上可用性。当用户提到部署、deploy、CI、workflow、构建、build、push、commit、线上状态、在线、网站能否访问、Actions 跑完了没、部署完了没、是否有更新在线上等，立即触发本技能。
---

# Deploy Monitor

监控 family-menu 项目的 GitHub Actions 部署状态和线上页面可用性。

## 检查流程

按以下顺序执行全部三项检查，然后汇总报告。

### 1. GitHub Actions 工作流状态（核心检查）

通过 GitHub API 获取最近一次 workflow 运行信息：

```
web_fetch: https://api.github.com/repos/Da1V4d/family-menu/actions/runs?per_page=1
```

从返回的 `workflow_runs[0]` 中提取：
- `status`: `queued` / `in_progress` / `completed`
- `conclusion`: `success` / `failure` / `cancelled` / `skipped` / `timed_out`（进行中时为 `null`）
- `head_sha`: 本次构建对应的 commit 前 7 位
- `head_commit.message`: commit 信息第一行
- `head_commit.timestamp`: commit 时间
- `created_at`: 运行开始时间（转本地时间）
- `updated_at`: 最近更新/结束时间
- `html_url`: 工作流日志页面（供用户点击查看详细日志）

### 2. GitHub Pages 状态（辅助检查，可选）

```
web_fetch: https://api.github.com/repos/Da1V4d/family-menu/pages
```

从返回中提取：
- `status`: `built` / `building` / `errored` / `not_built`
- `html_url`: 线上地址
- `source.branch`: 部署分支

> ⚠️ 注意：部分仓库此 API 可能返回 404（需要特定权限或 Pages 配置差异）。返回 404 时跳过此项，在报告中注明"Pages API 不可用，以实际页面检查为准"。

### 3. 线上页面可用性（权威检查）

```
web_fetch: https://da1v4d.github.io/family-menu/
```

- 响应 200 且页面包含「家庭点餐」或 `root` 标识，即表示页面上线正常。
- 如返回非 200 或超时，标记为不可用。
- 这是部署是否成功的**最终判据**——即使 Actions 成功，页面不畅就是有问题。

## 输出格式

汇总为一段简洁的状态报告，不要贴裸 JSON。示例：

```
📦 部署状态报告 — family-menu

🔄 GitHub Actions
状态：已完成 · 成功 ✅
Commit: a1b2c3d - fix: 修复投票按钮样式
时间: 2026-08-02 15:32 → 15:35（耗时 3 分钟）
日志: https://github.com/Da1V4d/family-menu/actions/runs/1234567890

🚀 Pages 部署
状态：API 不可用，以实际页面检查为准
地址: https://da1v4d.github.io/family-menu/

🌐 页面访问
HTTP 200 · 响应正常 ✅

━━━━━━━━━━━━━━━━━━━━━━━━━━
结论：一切正常，线上可访问 ✅
```

## 状态解读

| Actions status | Pages status | 页面 | 含义 |
|:---:|:---:|:---:|---|
| in_progress | building | — | 正在构建部署中，稍等即可 |
| completed · success | built / 404 | 200 | 正常（404 时以页面为准） |
| completed · success | errored | 200 | Pages 部署失败但历史版本仍在线 |
| completed · failure | — | — | 构建失败，需查看 Actions 日志 |
| completed · success | built | 非 200 | 构建成功但页面异常，CDN 刷新延迟或路由配置有误 |

## 异常处理

- API 限速（HTTP 403 / 429）：提示 GitHub API 到达速率限制（无 token 时 60 次/小时），建议稍后重试。
- 仓库更名/删除：提示确认仓库路径 `Da1V4d/family-menu` 是否仍有效。
- Actions 无任何运行记录：提示该项目可能从未触发 Actions，或 workflow 文件配置有误。

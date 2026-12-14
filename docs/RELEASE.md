# 发布记录 · 残灯 WICKBONE 手机版

2026-12-15 首次公开发布手机版（Asia/Shanghai）。

## 链接

- 线上试玩（手机横屏 / 桌面）：<https://wickbone.pages.dev/>
- GitHub 公开仓库：<https://github.com/Rener08/wickbone>
- Cloudflare Pages 项目：`wickbone`（Production 分支 `main`）

## 线上部署

- 部署对应源码提交：`77f81636b9e3eb31a2d730fc5622a8a8f18e0864`
- Deployment ID：`2f612a00-fce2-4e56-9ae9-1ff6ec3b3e5e`
- 本次部署 URL（wrangler 返回的部署别名）：<https://2f612a00.wickbone.pages.dev/>——记录时该别名 HTTPS 握手失败，公开访问请使用下方已验收的正式域名。
- 正式域名（已验收）：<https://wickbone.pages.dev/>
- 构建产物：`dist/index.html`，246,120 字节（240 KB），SHA-256 `0e4cccf622c4f50679fe58a2ca9d42b54fa90525a02d094497e40981ea0ef860`；与根目录 `残灯.html` 一致。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| `npm run build` | BUILD OK · 240 KB 单文件 |
| `npm test` | 19 项冒烟测试全部通过 |
| 独立手机 Playwright QA（844×390 横屏） | 56 通过 / 0 失败；覆盖大字菜单、≥44px 热区、鼠标↔触控切换、双摇杆、帮助 / 档案滚动、死亡 / 结局与桌面回归 |
| `curl -sSL https://wickbone.pages.dev/` | HTTP 200，246,120 字节，`<title>残灯 WICKBONE · 一场暗黑童话守夜</title>` |
| 线上与本地构建比对 | 下载 HTML 的 SHA-256 与本地 `dist/index.html` 完全一致（`0e4cccf6…`） |
| GitHub 公开访问 | `Rener08/wickbone` 为 PUBLIC，默认分支 `main` |

手机端截图见 [docs/screenshots/](screenshots/) 的 `mobile-*.png`；完整本地 QA 记录在 `qa/`（未提交到仓库）。

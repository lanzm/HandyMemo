# 🎨 随手笺记 · HandyMemo 品牌与视觉资源规范 (Brand Assets)

本项目遵循**极简、专注、纯粹**的家族设计美学，与 `随手词卡 · HandyCards`、`随手阅 · HandyReader` 保持统一视觉骨架，所有视觉资源归档于 `docs/images/`。

---

## 1. 官方 Logo 规范（双卡叠层 · 右下折角便签标）

Logo 复用家族标准双卡微倾斜叠层骨架（`512×512` 画布，前卡 `231×297`，`rx=35`，后卡 `-10°` / 前卡 `+6°`，品牌蓝 **`#2B82F6`**），前景卡采用**右下小折角 + 简洁笔记横杠**，一眼传递“随手记下此刻想法”的产品心智。

提供三套配色（均含 `512×512` 透明底 PNG 及无损 SVG 矢量源文件）：

| 经典蓝底 (Classic Blue) | 极简白底 (Clean White) | 暗黑模式 (Midnight Dark) |
| :---: | :---: | :---: |
| <img src="images/logo-blue-white.png" width="180" alt="HandyMemo Logo Blue White" style="border-radius: 24px; box-shadow: 0 8px 20px rgba(43, 130, 246, 0.25);" /> | <img src="images/logo-white-blue.png" width="180" alt="HandyMemo Logo White Blue" style="border-radius: 24px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);" /> | <img src="images/logo-dark-blue.png" width="180" alt="HandyMemo Logo Dark Blue" style="border-radius: 24px; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);" /> |
| [PNG](images/logo-blue-white.png) · [SVG](images/logo-blue-white.svg) | [PNG](images/logo-white-blue.png) · [SVG](images/logo-white-blue.svg) | [PNG](images/logo-dark-blue.png) · [SVG](images/logo-dark-blue.svg) |
| **主品牌色** / 官方图标 | 浅色主题 / 文档与白底排版 | 深色主题 / 暗黑模式适配 |

---

## 2. 微信小程序官方头像 (WeChat Mini Program Avatar)

针对微信小程序移动端列表、聊天界面、搜索卡片等圆形裁剪场景设计的纯白全出血头像。

- **文件位置**：[`docs/images/wechat-avatar.png`](images/wechat-avatar.png) · [`docs/images/wechat-avatar.svg`](images/wechat-avatar.svg)（512×512）
- **视觉特征**：
  - **纯白全出血背景**：与微信浅色界面无缝融合；
  - **居中微倾双卡折角便签**：小尺寸下依旧清晰易辨，圆形裁剪留白均衡。

---

## 3. 官方小程序码 (Mini Program QR Code)

- **高清展示原图**：[`docs/images/wechat-mp-qrcode.jpg`](images/wechat-mp-qrcode.jpg)（用于 GitHub README 与在线扫码预览）
- **主包体积优化**：不打包进小程序主包，分享统一使用原生 5:4 卡片封面。

---

## 4. 微信分享卡片 (5:4 WeChat Share Cover)

针对微信好友、群聊及朋友圈分享场景定制的黄金比例（`5:4` / `1000×800`）分享封面。

<div align="center">
  <img src="images/share-cover.jpg" width="480" alt="HandyMemo WeChat Share Cover" style="border-radius: 14px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;" />
  <br/>
  <sub><b>微信分享卡片效果图（存储于 <code>src/static/share-cover.jpg</code> 与 <code>docs/images/share-cover.jpg</code>）</b></sub>
</div>

### 视觉规范
- **左上角微标**：纯白圆形浮标内嵌 `随手笺记` 图标；
- **居中排版**：超大字号中文 `随手笺记` + 轻盈副标 `HandyMemo`；
- **底部 Slogan**：`开源 · 无广 · 无登录 · 打开即用`。

---

## 5. 品牌色与几何参数

| 维度 | 规范值 |
| :--- | :--- |
| 主品牌蓝 | `#2B82F6` |
| 折角浅蓝（白底/暗黑） | `#93C5FD` |
| 折角浅蓝（蓝底） | `#BFDBFE` |
| 暗黑底板 | `#0F172A` |
| 浅色底板 / 描边 | `#F8FAFC` / `#E2E8F0` |
| 外层圆角矩形 | `x="20" y="20" width="472" height="472" rx="116"` |
| 前卡 / 后卡尺寸 | `231×297`，`rx="35"`（宽高比 `0.778`） |
| 卡片倾角 | 后卡 `-10°`，前卡 `+6°` |

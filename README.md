<div align="center">

<img src="docs/images/wechat-mp-qrcode.jpg" width="130" alt="随手笺记 小程序码" style="border-radius: 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.1);" />

# 随手笺记 · HandyMemo

**⚡ 开源 · 零广告 · 免登录 · 本地优先 · 打开即用**
<br/>
<sub>一款专注极简、克制优雅的本地优先灵感与记录微信小程序</sub>

<p align="center">
  <a href="https://lanzm.github.io/HandyMemo/"><img src="https://img.shields.io/badge/Website-Official%20Site-2563eb?style=flat-square" /></a>
  <a href="https://mp.weixin.qq.com/"><img src="https://img.shields.io/badge/Platform-WeChat%20MiniProgram-07C160?style=flat-square&logo=wechat&logoColor=white" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-CC%20BY--NC%204.0-red?style=flat-square" /></a>
  <a href="docs/BRAND.md"><img src="https://img.shields.io/badge/Brand-Design%20Assets-8250df?style=flat-square" /></a>
  <a href="#"><img src="https://img.shields.io/badge/Tech-UniApp%20%7C%20Vue3%20%7C%20TS%20%7C%20UnoCSS-41B883?style=flat-square" /></a>
</p>

</div>

---

## ✨ 核心特性

- ⚡ **打开即记**：首页大日期画幅与居中悬浮胶囊岛，免登录、零广告，抬手记录此刻想法。
- ✍️ **富文本与手绘**：支持加粗 / 斜体 / 下划线 / 删除线 / 标题 / 引用，内置手绘涂鸦板与图片、标签、链接插入面板。
- 🗂️ **清爽记录管理**：`全部 / 置顶 / 回收站` 三栏分类，支持关键词与 `#标签` 筛选，右上角 `···` 浮层操作；回收站自动保留 **30 天** 并提供删除二次确认。
- 🌤️ **离线地区天气**：内置省市区坐标表（3,237 条），按所选省市区自动展示首页与编辑态天气，无需定位授权。
- 🌓 **浅色 / 深色主题**：全站卡片与控件统一视觉规范，支持浅色与深色模式无缝切换。
- 📤 **通用导出与备份**：支持一键复制 Markdown 备份与记录导出，数据掌握在自己手中。
- ☁️ **可选云端同步与图床**：默认纯本地存储，同时开放用户自选配置：
  - **数据同步**：无（仅本地） / Memos / WebDAV
  - **图床服务**：仅本地持久存储 / Memos 附件 / SM.MS / 自定义接口

---

## 📱 界面与操作演示

<div align="center">
  <img src="docs/images/demo-editor.gif" width="280" alt="随手笺记 首页记录与编辑演示" style="border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.12); margin: 8px;" />
  <img src="docs/images/demo-settings.gif" width="280" alt="随手笺记 设置与深浅色主题演示" style="border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.12); margin: 8px;" />
  <br/>
  <sub><b>左：打开即记与富文本工具栏 &nbsp;&nbsp;|&nbsp;&nbsp; 右：设置面板、深浅色与同步配置</b></sub>
</div>

---

## 🚀 快速开始与本地构建

### 1. 克隆与安装

```bash
git clone https://github.com/lanzm/HandyMemo.git
cd HandyMemo
pnpm install
```

### 2. 本地开发与调试

```bash
pnpm run dev:mp-weixin
```

打开 **微信开发者工具** -> 导入项目 -> 选择 `dist/dev/mp-weixin` 即可预览与调试。

### 3. 类型检查与生产构建

```bash
pnpm run type-check
pnpm run build:mp-weixin
```

编译产物位于 `dist/build/mp-weixin`，在微信开发者工具中导入后点击 **「上传」** 即可发布审核。

### 4. 可选服务器域名配置

如需在微信正式环境中使用天气、云端同步或自定义图床，请在 [微信公众平台](https://mp.weixin.qq.com/) 的 **「开发管理 -> 开发设置 -> 服务器域名」** 中按需配置合法域名（如 `request` / `uploadFile` 域名）。

---

## 📁 目录结构

```text
HandyMemo/
├── docs/
│   ├── BRAND.md                 # 品牌与视觉资产规范
│   └── images/                  # Logo (SVG/PNG)、微信头像、分享封面
├── src/
│   ├── components/              # 首页日期头、编辑器、工具栏、手绘板、记录卡片
│   ├── data/                    # 离线省市区坐标数据
│   ├── pages/                   # 首页、全部记录、设置、同步配置、图床配置
│   ├── services/                # 天气、同步、图床与配置服务
│   ├── static/                  # 小程序内静态图标与分享封面
│   └── utils/                   # 仓储、Markdown 转换、图标工具
├── LICENSE
└── package.json
```

---

## 🎨 品牌与视觉资产

官方 Logo（蓝底 / 白底 / 暗黑三套 PNG + SVG）、微信圆形头像及 5:4 分享封面规范详见 **[🎨 docs/BRAND.md 品牌设计规范](docs/BRAND.md)**。

> ⚠️ **版权与独占声明**：「随手笺记」与「HandyMemo」名称、官方 Logo、小程序码及全部视觉资产版权归原作者独家所有，严禁未经授权用于商业仿冒、换皮牟利或冒用官方名义。

---

## 🤝 开源与版权协议

本项目遵循 **[CC BY-NC 4.0（知识共享-署名-非商业性使用 4.0 国际许可）](LICENSE)** 协议开源：

- ✅ **个人免费学习研究**：允许个人学习研究、技术交流及个人部署自用；
- ❌ **严禁商业营利变现**：**严禁任何个人或机构将本项目代码打包转售、上架付费应用、或二次植入商业广告（包括但不限于小程序流量主各类广告）上线变现**；
- ❌ **严禁品牌仿冒**：未经书面授权，不得使用「随手笺记」或「HandyMemo」的品牌名称与 Logo 进行二次分发，保留依法追究侵权下架之权利。

---

### ❤️ 支持与体验官方版

官方小程序永久秉持 **纯粹 · 零广告 · 免登录 · 本地优先**，欢迎扫描顶部小程序码体验！

如果随手笺记在你的日常记录中有所帮助，欢迎在 GitHub 点个 **Star ⭐️** 支持作者，也欢迎推荐给身边喜欢极简笔记的朋友！

<p align="center">
  <img src="./public/favicon.svg" width="76" height="76" alt="微光塔罗 LUMEN" />
</p>

<h1 align="center">微光塔罗 · LUMEN</h1>

<p align="center"><em>把牌面，读成你此刻的心事。</em></p>

<p align="center">
  <a href="https://github.com/Fang-creater"><img alt="Author" src="https://img.shields.io/badge/author-Fang--creater-d6b57a" /></a>
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="CI" src="https://github.com/Fang-creater/lumen-tarot/actions/workflows/ci.yml/badge.svg" />
  <img alt="License" src="https://img.shields.io/badge/license-All%20Rights%20Reserved-lightgrey" />
</p>

<p align="center">
  中文塔罗应用，支持 Android 和浏览器。内置 78 张牌、5 种牌阵，支持离线解读和可选的 AI 深读。
</p>

<p align="center">
  <a href="https://github.com/Fang-creater/lumen-tarot/releases/download/v1.3.0/lumen-tarot-1.3.0.apk"><strong>下载 Android 版 v1.3.0</strong></a> ·
  <a href="https://github.com/Fang-creater/lumen-tarot/releases/tag/v1.3.0">更新说明与校验文件</a> ·
  <a href="https://fang-creater.github.io/lumen-tarot/">打开网页版</a>
</p>

<p align="center">
  <img src="./docs/android/home.png" width="29%" alt="星夜主题首页与今日一牌" />
  <img src="./docs/android/draw.png" width="29%" alt="选牌时可保留已选牌并自动补齐" />
  <img src="./docs/android/reveal.png" width="29%" alt="岔路之镜五张牌的翻牌结果" />
</p>

---

## 为什么做这个

情感、考研、实习、去留——这些事最容易被「算命」消费。但真正让人卡住的，往往不是「未来会怎样」，而是：

- 我到底在怕什么？
- 这段关系里，我一直在给，还是在收？
- 两个选项都不完美，我愿意为哪一个付代价？
- 我是在等答案，还是在等一个不用做决定的理由？

LUMEN 把塔罗还原成一面镜子：牌面提供象征，你把自己的处境投射进去，于是看见平时被忽略的部分。**做决定的始终是你。**

所以它不写「你一定会」「命中注定」，也不给「注意沟通、保持平衡」这类空话。每张牌都配有具体到时间、对象、动作的建议，最后把问题交还给你。

## 功能

| 模块 | 说明 |
| --- | --- |
| **78 张牌义** | 22 张大阿卡纳 + 56 张小阿卡纳；正位 / 逆位各一套情感、学业、自我透镜，附开放式自问与可执行建议 |
| **5 个牌阵** | 此刻之镜（1）、时间之流（3）、关系之桥（3）、岔路之镜（5）、月亮周期（4） |
| **脚本化抽牌** | 加权、不重复、带时间因子；牌堆可亲手点选，也可以「让牌替我选」 |
| **本地镜读** | 不联网也能生成逐牌解读、元素分布、大阿卡纳比例、相邻牌关系、镜像牌、数字共振、经典组合，以及「起点 → 张力 → 转折 → 出口 → 回响」 |
| **72 小时跟进** | 把「出口」写成一件具体的小事，三天后回到记录里标记做到 / 没做到，并补一句复盘 |
| **AI 深读** | 接入任意 OpenAI 兼容接口，结合问题、近况与心情，流式输出更贴身的解读 |
| **追问对话** | 基于同一组牌继续聊；未配置 AI 时用本地镜读回应并明确标注 |
| **我的记录** | 本地保存、回看、写复盘、删除或清空 |
| **今日一牌** | 以日期为种子，每天一张 |
| **牌义速查** | 78 张牌的正逆位、三层透镜与建议，支持按花色筛选和搜索 |
| **安全边界** | 自伤表达会暂停占卜并给出援助资源；聊天中的危机表达也会中断；不做医疗、法律、投资判断 |
| **Android APK** | Capacitor 7 原生壳，可离线使用本地镜读；接入 API Key 后通过原生 HTTP 直连 AI |

## 一次抽牌是什么样子

```text
写下心事 → 选择牌阵 → 洗牌 / 亲手点选 → 翻牌
        → 本地镜读（逐牌 + 牌间关系 + 综合解读）
        → 写下一件 72 小时内要做的小事
        → 可选 AI 深读 → 追问 → 保存记录 / 三天后回来回看
```

界面是深色星图风格，牌面为项目自绘的 SVG 抽象符号，不依赖任何第三方图片。桌面与手机端均已适配，并提供 Capacitor Android 壳。

## Android APK

在 Android 6.0 及以上设备上[下载 APK](https://github.com/Fang-creater/lumen-tarot/releases/download/v1.3.0/lumen-tarot-1.3.0.apk) 并打开安装。若已安装同签名的 1.2.0 版，可直接覆盖升级。卸载会清除本机记录。

移动端界面位于 `mobile/`，网页版位于 `src/`。两端共享牌义、抽牌算法、本地解读引擎和存储结构，记录各自保存在本机。

仓库包含 `android/` Capacitor 工程，可直接用 Android Studio 打开，也可以命令行构建。

要求：

- Node.js 20+
- JDK 21
- Android SDK Platform 35、Build-Tools 35.0.0
- Gradle 8.11.1（仓库已带 wrapper，distribution 使用腾讯云镜像）

```bash
npm install
npm run android:sync     # 构建 mobile/dist 并同步到 android/
cd android
gradlew.bat assembleDebug
# Windows PowerShell: .\gradlew.bat assembleDebug
```

也可以直接：

```bash
npm run android:apk
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`。

`android/local.properties` 需要指向本机 SDK（Android Studio 会自动生成；命令行可写 `sdk.dir=D\:\\Android\\Sdk`），该文件已在 `.gitignore` 中。若项目路径含中文，`android/gradle.properties` 已设置 `android.overridePathCheck=true`。

**移动端设计**

- 底部五个入口为首页、牌库、抽牌、记录、我的，抽牌按钮位于中间
- 星夜湖面、月相牌背与中文标题字体均随 APK 打包，离线可用
- 内容区独立滚动，底部导航是布局中的兄弟节点，不会盖住正文
- 首页可直接翻开今日一牌、查看牌义或从四个主题进入提问
- 抽牌是独立的全屏流程：问题 → 牌阵 → 洗牌选牌 → 翻牌 → 解读
- 选牌使用 4 列网格，支持取消已选牌或自动补选。选齐后即保存记录
- 问题页与牌阵页的主按钮位于内容区之外的固定底栏，表单在按钮上方滚动
- 解读页为移动端专用的卡片、折叠逐牌、时间线综合解读，而不是桌面双栏
- 牌库按屏幕宽度显示 2 或 3 列，支持中英文搜索、关键词和花色筛选
- Android 返回键优先关闭牌义详情，抽牌时可逐步返回修改问题

**设计参考**

首页使用生成的星夜插画 `mobile/public/starlake.webp`，叠加可翻转的 SVG 塔罗牌。中文标题使用 Noto Serif SC 的字形子集，字体许可位于 `mobile/public/NotoSerifSC-OFL.txt`。

**App 信息**

- 包名：`com.fangcreater.lumen`
- 名称：微光塔罗
- 版本：1.3.0（versionCode 6）
- minSdk 23 / targetSdk 35
- 图标与启动图：`resources/icon.png`、`resources/splash.png`，可用 `npx capacitor-assets generate --android` 重新生成
- 数据：只存在应用 WebView 的 localStorage；`android:allowBackup="false"`

**Android 里的 AI**

APK 没有本地 Node 代理，AI 会通过 Capacitor 的原生 HTTP 直连你填写的 Base URL（例如 `https://api.deepseek.com/v1`），避免 WebView 的 CORS 限制。原生端不支持 SSE 流式，结果会一次性返回；本地镜读、记录、牌库等功能不受影响。

**签名**

`npm run android:apk` 生成调试包。[v1.3.0 安装包](https://github.com/Fang-creater/lumen-tarot/releases/tag/v1.3.0) 使用 release 构建，沿用 1.2.0 的 Android Debug 证书以支持覆盖升级。此包供直接安装，应用商店发布需使用独立的正式签名。

## 技术栈

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4
- Capacitor 7（Android 壳，原生 HTTP 直连 AI）
- 纯前端、无账号、无数据库
- 可选零依赖 Node 代理 `server.mjs`（静态托管 + `/api/chat` 流式转发）
- 牌面为项目自绘 SVG「星图」系统，不依赖任何第三方图片

## 快速开始

要求：**Node.js 20+**、npm。

```bash
git clone https://github.com/Fang-creater/lumen-tarot.git
cd lumen-tarot
npm install
npm run build
npm start
```

打开 **http://127.0.0.1:8787**。

开发模式：

```bash
npm run dev
# http://127.0.0.1:5273
```

开发模式下如需 AI 深读，请在另一个终端同时运行 `npm start`（Vite 会把 `/api` 代理到 `127.0.0.1:8787`）。

## AI 配置（可选）

**不配置 AI 也能完整使用**：本地镜读会生成逐牌、牌间关系与综合解读，不发出任何网络请求。

想要更贴身的 AI 深读与追问，打开页面右上角「AI 设置」：

| 连接方式 | 适用场景 | 说明 |
| --- | --- | --- |
| **本地镜读** | 默认 | 无需 Key、无需联网 |
| **本地代理（推荐）** | 本机运行 `npm start` | 请求经 `server.mjs` 转发，规避浏览器跨域限制 |
| **浏览器直连** | 纯静态部署 / 支持 CORS 的接口 | 浏览器直接请求你的接口 |

需要填写：Base URL、API Key、模型名、温度。设置页也提供一个可选的「代理令牌」，只有你在 `server.mjs` 设置了 `PROXY_TOKEN` 时才需要填写。密钥只保存在当前浏览器的 `localStorage`，不会上传到任何第三方；AI 请求只会发往你填写的接口。

### DeepSeek

- Base URL：`https://api.deepseek.com/v1`
- 模型：`deepseek-flash`（也可按账号可用模型调整）
- **注意：DeepSeek API 是预付费按量计费，需要先充值；它的网页版 / App 聊天免费，但不包含 API。**
- 单次塔罗解读（约 2k 输入 + 1k 输出）通常不到 1 美分；具体以官方账单为准。

### 完全免费的本地方案（Ollama）

```bash
ollama pull qwen2.5:7b        # 或 14b / 32b，按显存选择
ollama serve                   # 默认 http://127.0.0.1:11434
```

在「AI 设置」里填：

- 连接方式：本地代理
- Base URL：`http://127.0.0.1:11434/v1`
- API Key：任意非空值，例如 `ollama`
- 模型：`qwen2.5:7b`

不联网、不按 token 计费；解读质量取决于本机模型大小。

## 项目结构

```text
lumen-tarot/
├─ src/                # Web 版 React 界面与共享组件
│  ├─ components/
│  ├─ data/            # 78 张牌义、逆位透镜、牌阵、牌库索引
│  ├─ lib/             # 抽牌、本地镜读、AI 客户端、提示词、存储、安全、焦点陷阱
│  ├─ types/
│  ├─ App.tsx
│  └─ index.css
├─ mobile/             # Android APK 专用的移动端 React 界面
│  ├─ src/
│  │  ├─ screens/      # 首页、抽牌流程、解读、记录、牌库、设置
│  │  ├─ components/   # 底部导航、报告、卡牌详情、AI 深读、追问
│  │  ├─ MobileApp.tsx
│  │  └─ index.css
│  └─ index.html
├─ tests/              # Vitest：抽牌、解读、逆位数据、安全、代理策略、72h 跟进
├─ tools/              # 数据体检、端到端测试、AI 链路测试、移动端冒烟、截图工具
├─ android/            # Capacitor Android 工程（Gradle、图标、启动图）
├─ resources/          # 图标与启动图源文件
├─ .github/workflows/  # CI：typecheck、单测、牌库体检、构建
├─ public/
├─ server.mjs          # 静态托管 + AI 代理（零依赖）
├─ server-security.mjs # 上游白名单、SSRF 防护、限流
├─ vite.config.ts      # Web 版构建
├─ vite.mobile.config.ts # APK 移动端构建
└─ package.json
```

## 隐私

- 没有账号系统，没有埋点、统计或追踪脚本。
- 抽牌记录、72 小时行动、复盘笔记、AI 配置只存在当前浏览器的 `localStorage`；清理浏览器数据会一并删除。
- 只有在你点击「生成 AI 深读 / 发送追问」时，问题、近况、心情与牌面才会发往你配置的接口。
- AI 解读可能不准确，请把它当作另一种视角，而不是结论。

## 安全边界

塔罗解读仅供自我觉察与娱乐，**不构成医疗、心理诊断、法律或投资建议**，也不替你做出重大人生决定。

如果你正经历自伤念头、暴力、性骚扰或人身危险，请暂停使用，优先联系可信任的人与专业资源：

- 全国心理援助热线：**400-161-9995**
- 北京心理危机研究与干预中心：**010-82951332**
- 紧急医疗：**120** ｜ 报警：**110**

## 测试

```bash
# 1. 单元测试：抽牌确定性、逆位透镜、牌间关系、安全词、代理策略
npm test

# 2. 牌库体检：78 张、ID、字段长度、重复文本、宿命论表达
node tools/validate-cards.mjs

# 3. 端到端（需先 npm start）
node tools/e2e.mjs

# 4. 72 小时跟进 + 焦点陷阱 + SVG ID（需先 npm start）
node tools/followup-test.mjs

# 5. 移动端 UI 冒烟（需先 serve mobile/dist，例如 python -m http.server 5280 --directory mobile/dist）
node tools/mobile-e2e.mjs

# 6. AI 代理链路（mock 上游 + 流式渲染，需先 npm start）
node tools/ai-test.mjs
```

- CI（`.github/workflows/ci.yml`）会在 push / PR 时运行 typecheck、单测、牌库体检与构建；E2E 依赖本机浏览器，放在本地运行。
- 端到端测试使用本机 Edge 的无头模式，默认路径为
  `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`；
  其他系统或 Chrome 可用 `EDGE_PATH` 覆盖。
- 截图输出到 `.shots/`（已在 `.gitignore` 中忽略）。
- `tools/ai-test.mjs` 使用本地 mock 接口，不需要真实 API Key，也不会产生费用。
- `tools/shot.mjs` 可用于单独截取某个页面：

```bash
node tools/shot.mjs --url http://127.0.0.1:8787 --out .shots/home.png --width 1440 --full
```

## 部署

### 在线版

HTML 版已经通过 GitHub Pages 部署：

**https://fang-creater.github.io/lumen-tarot/**

由 `.github/workflows/pages.yml` 在 `main` 更新时自动构建并发布。Pages 是纯静态托管，不包含 `server.mjs` 的 AI 代理，因此：

- 本地镜读、抽牌、记录、牌库、72 小时跟进全部可用
- AI 深读需要浏览器直连，且你的 API 服务必须允许 CORS；否则请使用下面的 Node 服务版本

### 纯静态

```bash
npm run build
```

把 `dist/` 上传到任意静态托管（GitHub Pages、Vercel、Netlify 等）。由于使用 `base: './'`，子路径部署也可以直接工作。

纯静态模式下 AI 只能使用「浏览器直连」，需要你的 API 服务允许 CORS；不支持 CORS 的接口会被浏览器拦截。

### Node 服务（带 AI 代理）

```bash
npm run build
node server.mjs
```

可选环境变量：

```bash
PORT=8787
HOST=127.0.0.1
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-xxx
LLM_MODEL=deepseek-flash
LLM_ALLOWED_HOSTS=api.example.com      # 追加可信上游域名，逗号分隔
PROXY_TOKEN=change-me                  # 可选：要求请求头 x-proxy-token
PROXY_RATE_LIMIT=30/60                 # 每 IP 30 次 / 60 秒
PROXY_MAX_TOKENS=4000                  # 单次输出 token 上限
```

> `server.mjs` 只允许已知服务商与本机回环地址；非本机上游必须 https，并拒绝解析到内网的域名。设置 `LLM_BASE_URL` 后服务端会忽略客户端传入的地址；`PROXY_TOKEN`、限流与输出上限用于公开部署时的最低防线。
> **不要在没有鉴权、限流与地址白名单的情况下把它暴露到公网**，否则可能被用来发起 SSRF 或消耗你的额度。

## 作者

**Fang-creater** · [GitHub](https://github.com/Fang-creater)

独立设计与开发：产品、界面、牌义整理、牌面 SVG、解读引擎与 AI 提示词。

如果这个项目对你有帮助，欢迎点一个 Star。

## 版权与许可

Copyright © 2026 **Fang-creater**. All rights reserved.

本仓库以「源码可见」方式公开，用于展示与交流；**未授予开源许可**。未经作者事先书面许可，不得复制、修改、分发、再许可或用于商业用途。Fork 后的使用同样需要遵守此约定。

完整条款见 [LICENSE](./LICENSE)。如需授权、合作或转载，请通过 [GitHub @Fang-creater](https://github.com/Fang-creater) 联系。

## 免责声明

本项目按「现状」提供，不附带任何明示或暗示的担保。塔罗、牌义与 AI 生成内容均不构成专业建议；使用者应自行判断并承担相关决定的责任。

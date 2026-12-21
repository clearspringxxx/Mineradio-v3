# Mineradio v3.0.0 · 社区修改版 / Community Fork

> 基于 Mineradio v2.2.0 源码整理的非官方公开修改版  
> An unofficial public fork based on Mineradio v2.2.0 source code

![Mineradio 预览](./docs/assets/readme/cinema-beat-smoke.png)

## 原项目与署名 / Original Project & Attribution

- 原仓库 / Original repository: [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio)（GitHub 已重定向到 [XxHuberrr/Mineradio-paused](https://github.com/XxHuberrr/Mineradio-paused)）
- 原作者 / Original author: [XxHuberrr](https://github.com/XxHuberrr)
- 基准版本 / Base version: `v2.2.0`（commit `649c787d22fd283b5431899eca3ee6a509319247`）
- 本仓库版本 / This repository: `v3.0.0`
- 本仓库维护者 / Maintainer: [clearspringxxx](https://github.com/clearspringxxx)
- 许可证 / License: `GPL-3.0-only`

本项目基于原仓库 `v2.2.0` 源码继续修改和维护，属于**非官方修改版**，与原项目作者没有隶属关系，也不代表原作者的官方发布渠道。Mineradio 名称、MR Logo、界面视觉设计、启动动画方向、粒子视觉体验与电影镜头系统的原创表达归原作者所有；第三方组件与社区贡献的完整署名见 [NOTICE.md](./NOTICE.md)。

This project is an **unofficial community fork** based on the original `v2.2.0` source code. It is not affiliated with or endorsed by the original author, and it is not an official release channel. The Mineradio name, MR logo, interface visual design, startup animation direction, particle visual experience, and cinematic camera system belong to the original author. Full third-party and community attribution is documented in [NOTICE.md](./NOTICE.md).

> 本仓库仅提供源码，不发布安装包或更新资产。如需原版安装包与发布说明，请前往原仓库或原作者渠道。  
> This repository provides source code only. No installers or update assets are published here. For original installers and release notes, please refer to the original repository or the original author's channels.

---

## 项目简介 / Overview

Mineradio 是一款 Windows 沉浸式桌面音乐播放器，使用 Electron 构建，集成桌面模式、歌词舞台、粒子视觉、3D 歌单架、Wallpaper Engine 壁纸联动与本地曲库能力。

Mineradio is an immersive Windows desktop music player built with Electron. It combines desktop mode, a lyric stage, particle visuals, a 3D playlist shelf, Wallpaper Engine integration, and local library support.

---

## 相对原仓库 v2.2.0 的主要修复与优化 / Fixes & Improvements over the Original v2.2.0

相对原仓库 `v2.2.0`，本版本 `v3.0.0` 的代码与资源改动覆盖 43 个文件（新增 12 个、修改 31 个），主要集中在本地音效、网易云音质、Wallpaper Engine DWM 运行时、安装器、视觉控制台和回归测试。

Compared with the original `v2.2.0`, this `v3.0.0` fork changes 43 source/resource files (12 added, 31 modified), focusing on local sound effects, Netease quality tiers, the Wallpaper Engine DWM runtime, the installer, the visual console, and regression tests.

| 模块 | 原仓库 v2.2.0 | 本版本 v3.0.0 |
| --- | --- | --- |
| 本地音效 | 无本地音效处理 | 新增 8 种纯本地 DSP 音效、强度调节、逐曲特征分析与缓存 |
| 网易云音质 | 最高档位为 `jymaster` 超清母带 | 新增 `sky` 沉浸环绕声（5.1），统一 SVIP 校验并回传实际解析档位 |
| Wallpaper Engine | 60ms 轮询跟随；DWM 辅助窗口会进入任务栏/Alt+Tab；拖拽、切换与缩放易出现错位或闪回 | 捕获壳按需显隐并可靠恢复；事件驱动跟随；Z 序、裁剪、圆角、切换帧与回退预览全面修复 |
| 桌面窗口 | 页面与原生 DWM 场景分别处理圆角与裁剪 | 统一的 34px 圆角窗口轮廓与描边，去除重复裁剪 |
| 视觉控制台 | 鼠标悬停即显示，缺少稳定的固定/收起方式 | 点击圆钮可固定显示/收起，悬停不会在指针停留时立刻重开 |
| 安装器 | 强制优先 D-Z 盘并限制 C 盘；高 DPI 下文字和侧边图发虚 | 默认当前用户 Programs 目录；PerMonitorV2；微软雅黑；1:1 完成页侧边图 |
| 性能与工程 | — | 减少冗余原生窗口调用、复用采样画布、缓存控制通道就绪状态；新增回归测试 |

### 1. 新增本地音效系统

- 新增 8 种纯本地音效预设：原声、智能音效、8D 环绕、360° 环绕、超重低音、摇滚经典、清澈人声、高解析人声。
- 使用 Web Audio API 搭建本地 DSP 链：低/中/高架均衡、中频峰值、人声存在感提升、高通、压缩器、立体声声像、延时回声与卷积混响，并支持 0–100% 强度调节。
- 智能音效会基于当前歌曲的频谱分布、动态范围和能量进行逐曲分析，并将最多 48 首歌曲的特征缓存到本地，用于自动调整音效参数。
- 音效链已接入主播放音频图，并在切源、音频图恢复、切换歌曲和应用重置时正确挂载、断开和释放节点，避免残留节点或重复叠加。
- 新增音效弹层、状态提示和本曲特征表（低频/人声/高频/动态）；与音质、音量、视觉控制台弹层互斥，并在 DIY 模式与沉浸模式下隐藏。
- 所有分析与处理均在本地完成，不联网、不上传音频。
- 对应回归测试：[tests/sound-effects.test.js](./tests/sound-effects.test.js)。

### 2. 网易云音乐音质补齐与修复

- 新增 `sky`（沉浸环绕声 / 5.1）档位，并置于网易云音质菜单最上方；同时支持 `immersive`、`surround`、`c51` 等别名归一化。
- `sky` 与 `jymaster` 统一按网易云 SVIP 档位处理：在直接播放、缓存预取、无缝播放和音质切换入口共用同一套 SVIP 校验逻辑。
- 解析接口返回的真实档位（包括 `jyeffect` → 高清环绕声），并在结果中回传实际 `level` 与显示名称，避免请求档位与实际返回不一致。
- `sky` 仅走 v1 接口，不降级到旧版 `song_url` 接口；非网易云播放源不会误用 `sky`，会按平台映射为合适档位。
- 同步更新音质标签、短标签、排序权重、降级判断与提示文案。
- 对应回归测试：[tests/netease-quality-tiers.test.js](./tests/netease-quality-tiers.test.js)。

### 3. Wallpaper Engine 与桌面窗口稳定性修复

- **捕获壳隔离与恢复**：DWM 原生辅助窗口默认隐藏在任务栏和 Alt+Tab 之外；仅在 WGC 枚举窗口时临时恢复为可捕获窗口，捕获完成、失败、窗口隐藏或最小化时都会恢复隐藏状态，避免永久残留。
- **事件驱动贴合宿主**：原生辅助窗口改为监听宿主窗口的 `WM_MOVE` / `WM_SIZE` 与 Windows WinEvent Hook 即时跟随，保留 16ms 定时器兜底，替换原先 60ms 轮询，修复拖拽和缩放时壁纸画面滞后、撕裂的问题。
- **Z 序与嵌入修复**：辅助窗口启动后直接置于宿主下方；启动 Wallpaper Engine 场景时临时将宿主置顶并在 `finally` 中恢复，避免场景弹窗盖住界面；原生窗口激活后重新确保辅助窗口位于宿主下方。
- **跨线程移动与防残影**：Wallpaper Engine 源窗口的移动改由工作线程执行，避免阻塞辅助窗口 UI 线程；源窗口通过移出屏幕或透明分层隐藏，避免慢速源窗口在拖拽时露出残影。
- **DWM 裁剪、圆角与缩放修复**：按可见裁剪区域计算源矩形与目标矩形，只对可见区域应用圆角；源窗口尺寸变化后重新应用缩略图属性，修复缩放或启动时的错位、黑边和方形露出；视觉缩放通过超采样源窗口 + 裁剪子区域实现，保持 1:1 缩略图输出。
- **场景切换过渡**：切换原生 Wallpaper Engine 场景时，使用 WGC 玻璃采样器的实时帧冻结旧场景并平滑淡出，避免切换瞬间露出原背景；运行时启动失败时回退到项目预览，并在界面提示可再次点击重试。
- **Windows 环境与命令健壮性**：清理继承自 PowerShell 7 的 `PSModulePath`，避免原生辅助脚本被错误模块路径污染；调用 Wallpaper Engine 控制命令时保留完整可执行路径与带引号的 `argv0`，兼容含空格路径；原生窗口控制改为临时脚本文件，避免 Windows 命令行长度限制。
- **统一桌面圆角**：页面、启动层与原生 DWM 场景共用同一个 34px 圆角轮廓和描边；移除壁纸层重复的圆角裁剪，并去掉最小化/恢复动画中的模糊滤镜，减少 GPU 开销和边缘伪影。
- 对应测试与检查：[tests/wallpaper-engine-idle-dispose.test.js](./tests/wallpaper-engine-idle-dispose.test.js)、[tests/wallpaper-engine-minimize-resident.test.js](./tests/wallpaper-engine-minimize-resident.test.js)。

### 4. 安装器与高 DPI 清晰度优化

- 全新安装默认使用当前用户标准程序目录 `%LOCALAPPDATA%\Programs\Mineradio`，`LOCALAPPDATA` 为空时回退到 `%USERPROFILE%\AppData\Local\Programs\Mineradio`；已有旧版本安装时继续沿用注册表中的原安装目录。
- 取消原先强制优先 D-Z 盘以及存在 D-Z 盘时禁止安装到 C 盘的限制，允许用户自由选择磁盘或文件夹；仍强制写入独立 `Mineradio` 子目录，并阻止选择非空且无法识别为 Mineradio 的目录。
- 安装器启用 `ManifestDPIAware true` 与 `PerMonitorV2`，统一使用 `Microsoft YaHei UI` 字体（正文 10pt、辅助文字 9pt），改善高缩放下文字发虚的问题。
- 调整欢迎页、目录页和完成页的布局、字号、对比度与长路径换行；欢迎页显示版本号，完成页标题、正文与运行复选框使用深色文字。
- 完成页侧边图按 100%–300% 常用缩放档位生成为 1:1 原生位图（`build/installer-finish/`），由 [scripts/generate-installer-bitmaps.ps1](./scripts/generate-installer-bitmaps.ps1) 生成，并在打包时排除，避免 NSIS 二次缩放导致模糊。
- 安装器样式与验证说明同步更新至 [docs/INSTALLER_STYLE.md](./docs/INSTALLER_STYLE.md)。

### 5. 视觉控制台与界面细节

- 视觉控制台圆钮改为点击固定显示 / 再次点击收起，并同步 `aria-pressed`、提示文字与激活状态；指针停留在按钮上时不会因悬停逻辑立刻重新打开，离开触发区后恢复悬停。
- 音效弹层采用独立的深色玻璃背景，在明亮壁纸或亮色背景上保持可读；弹层响应式宽度与滚动行为适配小窗口。
- 音质面板、音量面板与音效面板打开时互相关闭；音效控件在 DIY 玩家模式与沉浸模式下隐藏。
- 桌面窗口新增统一圆角描边层，最大化、全屏和壁纸模式下自动隐藏。

### 6. 性能与工程质量

- 缓存主窗口最小尺寸计算结果，仅在档位变化时调用原生 `setMinimumSize`，避免移动/缩放过程中重复触发原生窗口边框计算。
- Wallpaper Engine 控制通道就绪状态可跨场景切换复用，每次启动仍会校验引擎 PID 并执行新的进程探测，减少场景切换时两次额外的就绪往返。
- 玻璃采样器的像素采样复用固定的 24×14 离屏画布，避免高频创建临时 canvas。
- 音效分析仅在播放中按需执行，并限制智能参数的刷新频率。
- 版本号统一更新为 `3.0.0`（`package.json`、服务端、前端状态、更新弹窗、更新元数据），并扩展 `scripts/quick-check.js` 回归检查。

### 7. 范围说明

- 本仓库只提供源码；`package.json` 中的应用内更新配置仍指向原项目仓库，本仓库不发布安装包、补丁或 Release 资产。
- 本项目不是任何音乐平台的官方客户端；使用第三方音乐服务时请遵守对应平台的服务协议、版权规则和会员权益规则。

---

## 运行与构建 / Run & Build

环境要求：Windows 10/11 x64、Node.js 与 npm。Wallpaper Engine 联动功能需要本机安装 Wallpaper Engine。

Requirements: Windows 10/11 x64 with Node.js and npm. Wallpaper Engine integration requires a local Wallpaper Engine installation.

```powershell
npm install

# 开发运行 / Run in development
npm start

# 构建 Windows NSIS 安装包 / Build Windows NSIS installer
npm run build:win

# 仅构建未打包目录 / Build unpacked directory only
npm run build:win:dir

# 内部测试版安装包 / Internal beta installer
npm run build:win:internal-beta
```

回归测试 / Regression tests:

```powershell
node --test tests/sound-effects.test.js tests/netease-quality-tiers.test.js tests/update-external-only.test.js tests/wallpaper-engine-idle-dispose.test.js tests/wallpaper-engine-minimize-resident.test.js
```

---

## 许可与致谢 / License & Credits

- 本项目沿用原项目的 `GPL-3.0-only` 许可证，完整条款见 [LICENSE](./LICENSE)。
- 原项目：Mineradio，作者 [XxHuberrr](https://github.com/XxHuberrr)，原仓库 [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio)。
- 第三方库、社区贡献与原创设计归属见 [NOTICE.md](./NOTICE.md)。

- This project remains under the original `GPL-3.0-only` license. See [LICENSE](./LICENSE).
- Original project: Mineradio by [XxHuberrr](https://github.com/XxHuberrr), repository [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio).
- Third-party libraries, community contributions, and original design attribution are listed in [NOTICE.md](./NOTICE.md).

# Mineradio-v3

[English](./README.md) | [简体中文](./README.zh-CN.md)

![Mineradio 预览](./docs/assets/readme/cinema-beat-smoke.png)

基于原版 Mineradio ，进行了部分修复，因平时主要使用网易云，所以对网易云进行了部分优化

- 原仓库：[XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio)
- 原作者：[XxHuberrr](https://github.com/XxHuberrr)
- 基准版本：`v2.2.0`（commit `649c787d22fd283b5431899eca3ee6a509319247`）

## 主要改动

主要是相对原版 v2.2.0 的一些修复和优化：

- **本地音效**：加了一个纯本地的小音效模块，8 个预设（原声、智能、8D 环绕、360° 环绕、超重低音、摇滚经典、清澈人声、高解析人声），带强度调节和简单的逐曲分析。不联网、不上传音频。
- **网易云音质**：补了 `sky` 沉浸环绕声（5.1）档位；当前歌曲不支持的档位会灰显禁用，不再用其他音质替代；统一了 `sky` 和 `jymaster` 的 SVIP 判断与实际返回档位显示。
- **Wallpaper Engine**：修了拖拽/缩放时画面跟得慢、切换场景闪一下、原生辅助窗口跑到任务栏和 Alt+Tab、圆角和裁剪错位等几个问题；场景启动失败时会先显示项目预览。
- **安装器**：默认装到 `%LOCALAPPDATA%\Programs\Mineradio`，不再强制优先 D-Z 盘或拦着不让装 C 盘；开了 PerMonitorV2，换成了微软雅黑，高缩放下文字和完成页侧边图清楚了些。
- **视觉控制台**：右上角圆钮改成点击固定显示、再点收起；鼠标停在按钮上不会又自己弹出来。
- **桌面窗口**：页面和 Wallpaper Engine 原生画面统一成同一个 34px 圆角。
- **其他小优化**：少调几次没必要的 `setMinimumSize`、复用采样画布、缓存控制通道状态之类的；补了相关回归测试。

更细的改动可以直接看提交 `359d5fa` 相对 `v2.2.0` 的 diff。

## 说明

- 原版安装包和下载说明可以去原作者仓库看
- 原项目许可证是 `GPL-3.0-only`，第三方库和社区贡献的署名在 [LICENSE](./LICENSE) 和 [NOTICE.md](./NOTICE.md) 里，保留一下。

## 运行

需要 Windows 10/11 x64、Node.js 和 npm。

```powershell
npm install
npm start

npm run build:win
npm run build:win:dir
npm run build:win:internal-beta
```

相关回归测试：

```powershell
node --test tests/sound-effects.test.js tests/netease-quality-tiers.test.js tests/update-external-only.test.js tests/wallpaper-engine-idle-dispose.test.js tests/wallpaper-engine-minimize-resident.test.js
```

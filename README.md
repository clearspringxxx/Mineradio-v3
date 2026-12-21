# Mineradio v3.0.0（个人修改版 / Personal Tweaks）

![Mineradio 预览](./docs/assets/readme/cinema-beat-smoke.png)

## 中文

这是我在原版 Mineradio v2.2.0 源码基础上，按自己使用习惯做的一点小修小补。不是官方版，也不是什么大项目，就是个人的修改记录。

- 原仓库：[XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio)（GitHub 已重定向到 [XxHuberrr/Mineradio-paused](https://github.com/XxHuberrr/Mineradio-paused)）
- 原作者：[XxHuberrr](https://github.com/XxHuberrr)
- 基准版本：`v2.2.0`（commit `649c787d22fd283b5431899eca3ee6a509319247`）

### 我改了什么

主要是相对原版 v2.2.0 的一些修复和优化：

- **本地音效**：加了一个纯本地的小音效模块，8 个预设（原声、智能、8D 环绕、360° 环绕、超重低音、摇滚经典、清澈人声、高解析人声），带强度调节和简单的逐曲分析。不联网、不上传音频。
- **网易云音质**：补了 `sky` 沉浸环绕声（5.1）档位，顺手把 `sky` 和 `jymaster` 的 SVIP 判断、实际返回档位显示统一了一下。
- **Wallpaper Engine**：修了拖拽/缩放时画面跟得慢、切换场景闪一下、原生辅助窗口跑到任务栏和 Alt+Tab、圆角和裁剪错位等几个问题；场景启动失败时会先显示项目预览。
- **安装器**：默认装到 `%LOCALAPPDATA%\Programs\Mineradio`，不再强制优先 D-Z 盘或拦着不让装 C 盘；开了 PerMonitorV2，换成了微软雅黑，高缩放下文字和完成页侧边图清楚了些。
- **视觉控制台**：右上角圆钮改成点击固定显示、再点收起；鼠标停在按钮上不会又自己弹出来。
- **桌面窗口**：页面和 Wallpaper Engine 原生画面统一成同一个 34px 圆角。
- **其他小优化**：少调几次没必要的 `setMinimumSize`、复用采样画布、缓存控制通道状态之类的；补了相关回归测试。

更细的改动可以直接看提交 `359d5fa` 相对 `v2.2.0` 的 diff。

### 说明

- 只是个人修改版，这里只放源码，没有安装包、没有 Release，也没有做自动更新。
- 原版安装包和下载说明还是去原作者仓库看；软件里的更新提示也仍然指向原仓库。
- 原项目许可证是 `GPL-3.0-only`，第三方库和社区贡献的署名在 [LICENSE](./LICENSE) 和 [NOTICE.md](./NOTICE.md) 里，保留一下。

### 怎么跑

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

## English

This is just my personal tweaked version of Mineradio v2.2.0, based on the original source. It is not an official release and not affiliated with the original author — I just changed a few things for my own use.

- Original repo: [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio) (now redirected to [XxHuberrr/Mineradio-paused](https://github.com/XxHuberrr/Mineradio-paused))
- Original author: [XxHuberrr](https://github.com/XxHuberrr)
- Base version: `v2.2.0` (commit `649c787d22fd283b5431899eca3ee6a509319247`)

### What I changed

Some small fixes and tweaks compared with the original v2.2.0:

- **Local sound effects**: added a small offline sound-effects module with 8 presets (Original, Smart, 8D Surround, 360° Surround, Bass, Rock, Vocal, Hi-res Vocal), intensity control, and simple per-track analysis. Everything runs locally; no audio is uploaded.
- **Netease quality**: added the `sky` immersive surround (5.1) tier and cleaned up the SVIP checks and actual resolved quality-level display for `sky` and `jymaster`.
- **Wallpaper Engine**: fixed slow following during drag/resize, flashes when switching scenes, the helper window showing up in the taskbar / Alt+Tab, and a few rounding/cropping glitches. If a scene fails to start, it now falls back to the project preview.
- **Installer**: defaults to `%LOCALAPPDATA%\Programs\Mineradio` instead of forcing D–Z drives or blocking C; enabled PerMonitorV2, switched to Microsoft YaHei UI, and made text and the finish-page sidebar sharper at high DPI.
- **Visual console**: clicking the round button now pins/unpins the panel; hovering over the button no longer immediately reopens it.
- **Desktop window**: the page and the native Wallpaper Engine scene now share the same 34px rounded corners.
- **Other small stuff**: fewer redundant `setMinimumSize` calls, reused sampling canvas, cached control-channel readiness, plus a few regression tests.

For the full details, see the diff of commit `359d5fa` against `v2.2.0`.

### Notes

- This is just a personal source copy. No installers, no releases, no auto-updater here.
- For original installers and release notes, check the original repository. The in-app update prompt still points to the original repo too.
- The original project is under `GPL-3.0-only`. Third-party and community credits are in [LICENSE](./LICENSE) and [NOTICE.md](./NOTICE.md) — please keep them.

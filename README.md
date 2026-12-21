# Mineradio-v3

[English](./README.md) | [简体中文](./README.zh-CN.md)

![Mineradio preview](./docs/assets/readme/cinema-beat-smoke.png)

Based on the original Mineradio, with some fixes and tweaks. Since I mainly use Netease Cloud Music, some of the improvements focus on Netease.

- Original repo: [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio)
- Original author: [XxHuberrr](https://github.com/XxHuberrr)
- Base version: `v2.2.0` (commit `649c787d22fd283b5431899eca3ee6a509319247`)

## Main changes

Some fixes and improvements over the original v2.2.0:

- **Local sound effects**: added a small offline sound-effects module with 8 presets (Original, Smart, 8D Surround, 360° Surround, Bass, Rock, Vocal, Hi-res Vocal), intensity control, and simple per-track analysis. Everything runs locally; no audio is uploaded.
- **Netease quality**: added the `sky` immersive surround (5.1) tier, grayed out quality tiers unsupported by the current song instead of substituting another tier, and made the SVIP checks and actual resolved quality-level display consistent for `sky` and `jymaster`.
- **Wallpaper Engine**: fixed slow following during drag/resize, flashes when switching scenes, the helper window showing up in the taskbar / Alt+Tab, and a few rounding/cropping glitches. If a scene fails to start, it now falls back to the project preview.
- **Installer**: defaults to `%LOCALAPPDATA%\Programs\Mineradio` instead of forcing D–Z drives or blocking C; enabled PerMonitorV2, switched to Microsoft YaHei UI, and made text and the finish-page sidebar sharper at high DPI.
- **Visual console**: clicking the round button now pins/unpins the panel; hovering over the button no longer immediately reopens it.
- **Desktop window**: the page and the native Wallpaper Engine scene now share the same 34px rounded corners.
- **Other small stuff**: fewer redundant `setMinimumSize` calls, reused sampling canvas, cached control-channel readiness, plus a few regression tests.

For the full details, see the diff of commit `359d5fa` against `v2.2.0`.

## Notes

- For original installers and download instructions, check the original author's repository.
- The original project is under `GPL-3.0-only`. Third-party and community credits are in [LICENSE](./LICENSE) and [NOTICE.md](./NOTICE.md) — please keep them.

## Run

Requires Windows 10/11 x64, Node.js and npm.

```powershell
npm install
npm start

npm run build:win
npm run build:win:dir
npm run build:win:internal-beta
```

Regression tests:

```powershell
node --test tests/sound-effects.test.js tests/netease-quality-tiers.test.js tests/update-external-only.test.js tests/wallpaper-engine-idle-dispose.test.js tests/wallpaper-engine-minimize-resident.test.js
```

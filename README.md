# Mineradio v3.0.0 (Personal Tweaks)

[English](./README.md) | [简体中文](./README.zh-CN.md)

![Mineradio preview](./docs/assets/readme/cinema-beat-smoke.png)

This is just my personal tweaked version of Mineradio v2.2.0, based on the original source. It is not an official release and not affiliated with the original author — I just changed a few things for my own use.

- Original repo: [XxHuberrr/Mineradio](https://github.com/XxHuberrr/Mineradio) (now redirected to [XxHuberrr/Mineradio-paused](https://github.com/XxHuberrr/Mineradio-paused))
- Original author: [XxHuberrr](https://github.com/XxHuberrr)
- Base version: `v2.2.0` (commit `649c787d22fd283b5431899eca3ee6a509319247`)

## What I changed

Some small fixes and tweaks compared with the original v2.2.0:

- **Local sound effects**: added a small offline sound-effects module with 8 presets (Original, Smart, 8D Surround, 360° Surround, Bass, Rock, Vocal, Hi-res Vocal), intensity control, and simple per-track analysis. Everything runs locally; no audio is uploaded.
- **Netease quality**: added the `sky` immersive surround (5.1) tier and cleaned up the SVIP checks and actual resolved quality-level display for `sky` and `jymaster`.
- **Wallpaper Engine**: fixed slow following during drag/resize, flashes when switching scenes, the helper window showing up in the taskbar / Alt+Tab, and a few rounding/cropping glitches. If a scene fails to start, it now falls back to the project preview.
- **Installer**: defaults to `%LOCALAPPDATA%\Programs\Mineradio` instead of forcing D–Z drives or blocking C; enabled PerMonitorV2, switched to Microsoft YaHei UI, and made text and the finish-page sidebar sharper at high DPI.
- **Visual console**: clicking the round button now pins/unpins the panel; hovering over the button no longer immediately reopens it.
- **Desktop window**: the page and the native Wallpaper Engine scene now share the same 34px rounded corners.
- **Other small stuff**: fewer redundant `setMinimumSize` calls, reused sampling canvas, cached control-channel readiness, plus a few regression tests.

For the full details, see the diff of commit `359d5fa` against `v2.2.0`.

## Notes

- This is just a personal source copy. No installers, no releases, no auto-updater here.
- For original installers and release notes, check the original repository. The in-app update prompt still points to the original repo too.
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

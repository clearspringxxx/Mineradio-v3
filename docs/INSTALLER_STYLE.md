# 2026-06-25 P0 Installer Safety Notes

- Full setup adoption rule: the installer may adopt an existing registered install only when the registered path itself is a dedicated `...\Mineradio` directory and contains Mineradio files or `.mineradio-install-root`; mixed parent folders and drive roots must stay blocked/quarantined.
- Quick patch rule: installer/uninstaller safety bugs cannot be fixed by a quick patch JSON alone, because the Windows uninstaller and install registry must be replaced by the full NSIS setup.

# 2026-06-26 Fixed Installer Packaging Baseline

- Future Windows releases must keep the repaired `v1.1.1` installer shape: custom NSIS pages and safety logic from `build/installer.nsh`, full setup `.exe`, `.blockmap`, `latest.yml`, and `SHA256SUMS`.
- Baseline release asset: `Mineradio-1.1.1-Setup.exe`, SHA256 `1d35750c5b9c5099bd608baa4cc8564d5a08a183dccb2aa7ab85ef613fd536f7`, size `115090051` bytes.
- Do not publish installer/uninstaller safety fixes as quick patch JSON only. They must be delivered by a full setup package so the Windows uninstaller and registry are replaced.
- Never remove `customRemoveFiles` or restore electron-builder's default recursive `$INSTDIR` deletion path. Keep deletion limited to known Mineradio/Electron top-level files and non-recursive empty-directory cleanup.
- Keep safe overwrite behavior: existing dedicated `...\Mineradio` folders containing Mineradio files can be overwritten; mixed folders, parent folders, drive roots, and user data folders must stay blocked or quarantined.

# Mineradio Installer Style

2026-06-22 用户确认保留当前安装包格式。以后发布安装包，默认沿用这套样式和流程，除非用户明确要求重做。

## 视觉方向

- 中文极简安装器。
- 主色：白底 `#FFFFFF`，主文字 `#111827`，正文 `#374151`，辅助文字 `#4B5563`，蓝色点缀 `#3257F7`。
- 不要再使用红色 MR、深色大卡片、复杂装饰、英文大段说明或黑底黑字。
- 顶部横幅和侧边图保持黑白蓝极简：`build/installerHeader.bmp`、`build/installerSidebar.bmp`。
- 安装器正文使用 `Microsoft YaHei UI`，正文 10pt、辅助文字 9pt，避免 NSIS 简体中文默认宋体小字号造成的发虚和模糊。

## 页面结构

- 欢迎页只保留：
  - `MINERADIO · v版本号`
  - `Mineradio 安装`
  - 简短中文说明
  - `默认安装位置` 标题和独立路径标签（支持长路径自动换行，不得裁切）
- 安装目录页只保留：
  - `选择安装位置`
  - 简短中文说明
  - `安装目录` 输入框（长路径优先完整显示，输入框与按钮等高）
  - `浏览...` 按钮
  - `Mineradio v版本号 · 全新安装默认使用当前用户的 Programs 目录。`

## 技术边界

- 使用 `build/installer.nsh` 的自定义欢迎页和自定义安装目录页。
- 欢迎页默认路径拆成标题和路径两个标签，路径标签高度至少 `30u`，禁止把“默认位置：”和完整路径塞进 `12u` 高的单行标签。
- `package.json` 中 `build.nsis.allowToChangeInstallationDirectory` 保持 `false`，避免 electron-builder 原生目录页读取旧安装注册表后回填到 `AppData\Local\Programs\Mineradio`。
- 自定义目录页必须保留可编辑输入框和 `浏览...` 按钮。
- 默认路径通过 `MineradioUsePreferredInstallDir` 设置为 `%LOCALAPPDATA%\Programs\Mineradio`；命令行 `/D=` 参数仍可覆盖。
- 默认路径必须带空值兜底：`$LOCALAPPDATA` 为空时回退到 `%USERPROFILE%\AppData\Local\Programs\Mineradio`。
- 用户选择盘符根目录时，通过 `MineradioNormalizeInstallDir` 自动补成 `盘符:\Mineradio`。
- 顶部横幅和侧边图不得硬编码安装盘符；可用 `scripts/generate-installer-bitmaps.ps1` 重新生成。兼容资源 `build/installerHeader.bmp`（`450x171`）与 `build/installerSidebar.bmp`（`492x942`）保持 3 倍分辨率。
- 安装器启用 `ManifestDPIAware true` 与 `ManifestDPIAwareness PerMonitorV2`，避免 Windows 在 125%、150% 等缩放下对整窗做 DPI 虚拟化导致文字和位图发虚。
- 完成页不使用 NSIS 二次缩放侧边图。生成器额外输出 `build/installer-finish/` 下的 1:1 位图（100%–300% 常用缩放档位）；完成页在 `SHOW` 阶段读取图片控件实际像素尺寸，选择最接近的原生位图后通过 `LoadImage` 以原生尺寸加载并替换句柄，同时更新 `$mui.FinishPage.Image.Bitmap`。
- `build/installer-finish/` 仅用于 NSIS 编译，不随应用本体打包；`package.json` 的 `files` 中保留对应排除项。

## 发布前验证

发布前必须本地打开新生成的 `dist\Mineradio-版本-Setup.exe` 验证：

- 欢迎页显示中文极简样式，全新安装默认位置为 `%LOCALAPPDATA%\Programs\Mineradio`。
- 安装目录页输入框显示 `%LOCALAPPDATA%\Programs\Mineradio`（已有旧版本安装时沿用原注册目录）。
- `浏览...` 按钮能弹出中文文件夹选择窗口。
- 完成页标题、正文、运行复选框为深色文字，侧边图在系统缩放比例下保持清晰，无额外独立窗口。
- 验证时不要点 `安装`，确认后取消退出。

## 2026-06-25 安装安全补充

- 默认安装路径为当前用户的标准程序目录 `%LOCALAPPDATA%\Programs\Mineradio`；已有旧版本安装仍沿用注册表记录的原安装目录。
- 用户手动选择目录时，安装器必须强制落到独立 `Mineradio` 子文件夹；允许选择 C 盘或其他磁盘。
- 非空且无法识别为 Mineradio 的目录必须阻止安装，避免卸载阶段删除用户其它文件。
- 新安装器写入 `.mineradio-install-root` 标记；新卸载器必须先验证路径和标记/主程序/卸载器，再进入卸载。
- 新卸载器禁止使用 `RMDir /r $INSTDIR` 删除整个安装根目录，也禁止递归删除 `resources`、`locales` 等应用子目录；只能删除 Mineradio/Electron 顶层已知文件，最后用非递归 `RMDir "$INSTDIR"` 尝试移除空目录。
- 安装新版本时，若检测到旧版本没有 `.mineradio-install-root` 安全标记，必须跳过旧卸载器，只删除旧目录中的 `Uninstall Mineradio.exe` 单文件并清理卸载注册表，避免触发历史安装包的整目录递归删除逻辑。

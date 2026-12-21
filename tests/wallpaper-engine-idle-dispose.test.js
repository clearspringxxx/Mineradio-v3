'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  WallpaperEngineRuntime,
  stableWindowsPowerShellModulePath,
  nativeDwmThumbnailSurfaceScript,
} = require('../desktop/wallpaper-engine-runtime');

test('idle Wallpaper Engine runtime disposes as a verified clean state', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mineradio-we-idle-dispose-'));
  try {
    const runtime = new WallpaperEngineRuntime({
      nativeTempPath: tempRoot,
      desktopCapturer: null,
      useDesktopShellBroker: false,
      nativeSleep: async () => {},
    });
    const result = await runtime.dispose();
    assert.deepEqual(result, {
      ok: true,
      stopped: true,
      active: false,
      sessionId: '',
      reason: '',
    });
    assert.equal(runtime.active, null);
    assert.equal(runtime.pending, null);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('single DWM surface accepts bounded visual settings without another native layer', () => {
  const writes = [];
  const runtime = new WallpaperEngineRuntime({
    desktopCapturer: null,
    useDesktopShellBroker: false,
    nativeSleep: async () => {},
  });
  runtime.active = {
    sessionId: '1234567890abcdef12345678',
    dwmSurfaceReady: true,
    dwmSurfaceProcess: {
      stdin: {
        destroyed: false,
        writableEnded: false,
        write(value) { writes.push(value); },
      },
    },
  };
  assert.equal(runtime.updateDwmVisualSettings(runtime.active.sessionId, {
    opacity: 0.62,
    positionX: 0.25,
    positionY: -0.4,
    scale: 1.22,
  }), true);
  assert.deepEqual(writes, ['V|158|250000|-400000|1220000\n']);
  assert.equal(runtime.active.dwmVisualOpacity, 0.62);
  assert.equal(runtime.active.dwmVisualScale, 1.22);

  const helper = nativeDwmThumbnailSurfaceScript();
  assert.match(helper, /command\.StartsWith\("V\|"/);
  assert.match(helper, /properties\.opacity = \(byte\)visualOpacity/);
  assert.match(helper, /ShowInTaskbar = false/);
  assert.match(helper, /command\.StartsWith\("T\|"/);
  assert.match(helper, /SetCaptureShellVisible\(false\)/);
  assert.doesNotMatch(helper, /Mineradio WE Glass Refraction/);
});

test('Windows PowerShell helpers ignore inherited PowerShell 7 module paths', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mineradio-we-powershell-env-'));
  const originalModulePath = process.env.PSModulePath;
  const polluted = [
    'C:\\Users\\Lenovo\\Documents\\PowerShell\\Modules',
    'C:\\Program Files\\PowerShell\\Modules',
    'C:\\Program Files\\WindowsApps\\Microsoft.PowerShell_7.7.1.0_x64__8wekyb3d8bbwe\\Modules',
    'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\Modules',
  ].join(';');
  try {
    const sanitized = stableWindowsPowerShellModulePath({
      SystemRoot: 'C:\\Windows',
      ProgramFiles: 'C:\\Program Files',
      ProgramW6432: 'C:\\Program Files',
      USERPROFILE: 'C:\\Users\\Lenovo',
      PSModulePath: polluted,
    });
    const entries = sanitized.split(';');
    assert.equal(entries[0].toLowerCase(), 'c:\\windows\\system32\\windowspowershell\\v1.0\\modules');
    assert(!entries.some((entry) => /\\Documents\\PowerShell\\Modules$/i.test(entry)));
    assert(!entries.some((entry) => /\\Program Files\\PowerShell\\Modules$/i.test(entry)));
    assert(!entries.some((entry) => /\\WindowsApps\\Microsoft\.PowerShell_/i.test(entry)));

    process.env.PSModulePath = polluted;
    const captured = [];
    const runtime = new WallpaperEngineRuntime({
      nativeTempPath: tempRoot,
      desktopCapturer: null,
      useDesktopShellBroker: false,
      nativeSleep: async () => {},
    });
    runtime._execFileText = async (_file, _args, options) => {
      captured.push(options);
      return JSON.stringify({ status: 'Valid', subject: 'CN=Skutta Software GmbH' });
    };
    const valid = await runtime._verifyExecutableSignature('C:\\Wallpaper Engine\\wallpaper64.exe', { size: 1, mtimeMs: 1 });
    assert.equal(valid, true);
    assert.equal(captured.length, 1);
    assert.match(captured[0].env.PSModulePath, /WindowsPowerShell\\v1\.0\\Modules/i);
    assert.doesNotMatch(captured[0].env.PSModulePath, /\\Program Files\\PowerShell\\Modules|\\WindowsApps\\Microsoft\.PowerShell_/i);
  } finally {
    if (originalModulePath === undefined) delete process.env.PSModulePath;
    else process.env.PSModulePath = originalModulePath;
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('verbatim Wallpaper Engine controls keep the full executable path and quoted argv0', async () => {
  const calls = [];
  const runtime = new WallpaperEngineRuntime({
    useDesktopShellBroker: false,
    controlExecFile(file, args, options, callback) {
      calls.push({ file, args: [...args], options: { ...options } });
      queueMicrotask(() => callback(null, '', ''));
    },
  });
  await runtime._runTransientControl('C:\\Program Files\\Wallpaper Engine\\wallpaper64.exe', [
    '-control',
    'applyProperties',
    '-properties',
    'RAW~({"volume":0})~END',
    '-location',
    'Mineradio Wallpaper spaced-path-test',
  ]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].file, 'C:\\Program Files\\Wallpaper Engine\\wallpaper64.exe');
  assert.equal(calls[0].options.argv0, '"C:\\Program Files\\Wallpaper Engine\\wallpaper64.exe"');
  assert.equal(calls[0].options.cwd, 'C:\\Program Files\\Wallpaper Engine');
  assert.equal(calls[0].options.windowsVerbatimArguments, true);
});

test('native window control avoids the Windows command-line size limit', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mineradio-we-window-script-'));
  try {
    const calls = [];
    const runtime = new WallpaperEngineRuntime({
      nativeTempPath: tempRoot,
      desktopCapturer: null,
      useDesktopShellBroker: false,
      nativeSleep: async () => {},
      nativeExecFile(file, args, options, callback) {
        calls.push({ file, args: [...args], options: { ...options } });
        queueMicrotask(() => callback(null, JSON.stringify({ ok: true, closed: true }), ''));
      },
    });
    const result = await runtime._nativeWindowControl('close', {
      sourceId: 'window:4242:0',
      locationTitle: 'Mineradio Wallpaper test',
      executable: 'C:\\Program Files\\Wallpaper Engine\\wallpaper64.exe',
    });
    assert.equal(result.ok, true);
    assert.equal(calls.length, 1);
    assert(!calls[0].args.includes('-EncodedCommand'));
    const fileIndex = calls[0].args.indexOf('-File');
    assert(fileIndex >= 0);
    const helperFile = calls[0].args[fileIndex + 1];
    assert.equal(path.dirname(helperFile), tempRoot);
    assert(fs.existsSync(helperFile));
    assert.match(fs.readFileSync(helperFile, 'utf8'), /class MineradioWeWindowControl/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('failed DWM glass capture source discovery restores the hidden helper shell', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mineradio-we-capture-shell-'));
  try {
    const commands = [];
    let clock = 0;
    const session = {
      sessionId: '1234567890abcdef12345678',
      stopping: false,
      dwmSurfaceReady: true,
      dwmSurfaceActive: false,
      dwmGlassSurfaceReady: true,
      dwmGlassSurfaceActive: true,
      dwmSurfaceWindowId: 6262,
      dwmGlassSurfaceWindowId: 6262,
      dwmSurfaceCaptureShellVisible: false,
      dwmSurfaceCaptureShellAckVisible: false,
      dwmSurfaceCaptureShellAckOk: false,
      dwmSurfaceCaptureShellAckToken: 0,
    };
    session.dwmSurfaceProcess = {
      stdin: {
        destroyed: false,
        writableEnded: false,
        write(value) {
          const command = String(value || '').trim();
          commands.push(command);
          if (/^T\|[01]$/.test(command)) {
            const visible = command === 'T|1';
            session.dwmSurfaceCaptureShellAckOk = true;
            session.dwmSurfaceCaptureShellAckVisible = visible;
            session.dwmSurfaceCaptureShellVisible = visible;
            session.dwmSurfaceCaptureShellAckToken += 1;
          }
          return true;
        },
      },
    };
    const runtime = new WallpaperEngineRuntime({
      nativeTempPath: tempRoot,
      now: () => clock,
      sleep: async (milliseconds) => { clock += Number(milliseconds) || 20; },
      useDesktopShellBroker: false,
      nativeSleep: async () => {},
      desktopCapturer: { getSources: async () => [] },
    });
    runtime.active = session;
    await assert.rejects(
      () => runtime.getDwmGlassCaptureSource(session.sessionId, {
        timeoutMs: 200,
        pollIntervalMs: 20,
      }),
      (error) => error && error.code === 'WALLPAPER_ENGINE_DWM_GLASS_CAPTURE_SOURCE_TIMEOUT'
    );
    assert.deepEqual(commands, ['T|1', 'T|0']);
    assert.equal(session.dwmSurfaceCaptureShellVisible, false);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

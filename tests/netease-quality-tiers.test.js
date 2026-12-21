'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function loadPlaybackQualityContext() {
  const storeText = read('public/js/modules/00-state/00-core-stores.js');
  const optionsMatch = storeText.match(/var PLAYBACK_QUALITY_OPTIONS = (\{[\s\S]*?\n\});/);
  assert.ok(optionsMatch, 'PLAYBACK_QUALITY_OPTIONS must be present');
  const options = vm.runInNewContext('(' + optionsMatch[1] + ')', {}, { filename: 'playback-quality-options.js' });
  const toasts = [];
  const context = vm.createContext({
    console: { warn() {} },
    PLAYBACK_QUALITY_OPTIONS: options,
    playbackQualityPrefs: {},
    playbackQuality: 'hires',
    playbackQualityRuntimeCaps: {},
    playQueue: [],
    currentIdx: -1,
    loginStatus: { loggedIn: false, vipLevel: 'none', isVip: false, isSvip: false },
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ textContent: '', innerHTML: '' }),
    },
    localStorage: { getItem: () => null, setItem() {} },
    audio: null,
    hasProviderSvip: () => false,
    hasPlatformLogin: () => false,
    showToast: message => toasts.push(message),
    showSourceFallbackNotice() {},
    openProviderLogin() {},
    songProviderKey: song => song && song.provider || 'netease',
  });
  vm.runInContext(read('public/js/modules/05-playback/00-api-quality-output.js'), context, {
    filename: '00-api-quality-output.js',
  });
  return { context, options, toasts };
}

test('netease quality menu exposes immersive surround above ultra master', () => {
  const { options } = loadPlaybackQualityContext();
  const neteaseKeys = Array.from(options.netease, item => item.key);
  assert.deepEqual(neteaseKeys.slice(0, 3), ['sky', 'jymaster', 'hires']);
  assert.equal(options.netease[0].title, '沉浸环绕声');
  assert.equal(options.netease[0].svip, true);
  assert.equal(neteaseKeys.includes('vivid'), false);
});

test('surround quality stays Netease-only and is treated as an SVIP tier', () => {
  const { context } = loadPlaybackQualityContext();
  assert.equal(context.normalizePlaybackQuality('sky'), 'sky');
  assert.equal(context.normalizePlaybackQuality('immersive'), 'sky');
  assert.equal(context.normalizePlaybackQualityForProvider('sky', 'netease'), 'sky');
  assert.equal(context.normalizePlaybackQualityForProvider('sky', 'qq'), 'hires');
  assert.equal(context.normalizePlaybackQualityForProvider('sky', 'kugou'), 'hires');
  assert.equal(context.normalizePlaybackQualityForProvider('sky', 'spotify'), 'standard');
  assert.equal(context.isNeteaseSvipQuality('sky', 'netease'), true);
  assert.equal(context.isNeteaseSvipQuality('jymaster', 'netease'), true);
  assert.equal(context.isNeteaseSvipQuality('hires', 'netease'), false);
  assert.equal(context.isNeteaseSvipQuality('sky', 'qq'), false);
});

test('surround quality labels, ranking, downgrade detection, and SVIP gating work', () => {
  const { context, toasts } = loadPlaybackQualityContext();
  assert.equal(context.playbackQualityLabel('sky', 'netease'), '沉浸环绕声');
  assert.equal(context.playbackQualityShortLabel('sky', 'netease'), '环绕');
  assert.equal(context.playbackQualityRank('sky', 'netease'), 6);
  assert.equal(context.playbackQualityRank('jymaster', 'netease'), 5);
  assert.equal(context.playbackQualityWasDowngraded('sky', 'jymaster', 'netease'), true);
  assert.equal(context.playbackQualityWasDowngraded('sky', 'sky', 'netease'), false);

  context.playQueue = [{ provider: 'netease', id: 'song-1' }];
  context.currentIdx = 0;
  context.loginStatus = { loggedIn: true, vipLevel: 'vip', isVip: true, isSvip: false };
  context.hasPlatformLogin = () => true;
  context.setPlaybackQuality('sky');
  assert.equal(context.playbackQualityPrefs.netease, undefined);
  assert.match(toasts[toasts.length - 1], /沉浸环绕声需要网易云 SVIP/);
});

test('server candidate order and resolved-level reporting support sky', () => {
  const serverText = read('server.js');
  const start = serverText.indexOf('const NETEASE_QUALITY_CANDIDATES');
  const end = serverText.indexOf('function hasNeteaseSvip', start);
  assert.ok(start > 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(
    serverText.slice(start, end) +
      '\nthis.__qualityExports = { NETEASE_QUALITY_CANDIDATES, normalizeQualityPreference, qualityCandidatesFrom, neteaseResolvedQualityLevel, neteaseQualityLabelForLevel };',
    context,
    { filename: 'server-quality-slice.js' }
  );
  const api = context.__qualityExports;
  assert.equal(api.normalizeQualityPreference('sky'), 'sky');
  assert.equal(api.NETEASE_QUALITY_CANDIDATES[0].level, 'sky');
  assert.equal(api.NETEASE_QUALITY_CANDIDATES[0].svip, true);
  assert.deepEqual(
    Array.from(api.qualityCandidatesFrom('sky', api.NETEASE_QUALITY_CANDIDATES).slice(0, 3), item => item.level),
    ['sky', 'jymaster', 'hires']
  );
  assert.equal(api.neteaseResolvedQualityLevel('sky', { level: 'jymaster' }), 'jymaster');
  assert.equal(api.neteaseQualityLabelForLevel('sky'), '沉浸环绕声');
  assert.equal(api.neteaseQualityLabelForLevel('jymaster'), '超清母带');
});

test('sky only uses the v1 endpoint and all playback gates use the shared SVIP helper', () => {
  const serverText = read('server.js');
  const skyStart = serverText.indexOf("if (q.level === 'sky')");
  const skyEnd = serverText.indexOf('} else {', skyStart);
  assert.ok(skyStart > 0 && skyEnd > skyStart);
  const skyBranch = serverText.slice(skyStart, skyEnd);
  assert.match(skyBranch, /song_url_v1\(/);
  assert.doesNotMatch(skyBranch, /song_url\(/);

  const playbackText = read('public/js/modules/05-playback/13-playback-start-audio.js');
  assert.doesNotMatch(playbackText, /requestedQuality === 'jymaster'/);
  assert.match(playbackText, /isNeteaseSvipQuality\(requestedQuality, 'netease'\)/);
});

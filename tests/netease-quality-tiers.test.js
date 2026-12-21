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
  const notices = [];
  const elements = {
    'quality-btn-label': { textContent: '' },
    'quality-btn': { title: '' },
    'quality-option-list': { innerHTML: '' },
  };
  const context = vm.createContext({
    console: { warn() {} },
    window: {},
    fetch: async () => ({ json: async () => ({ ok: false, levels: [], unknown: [] }) }),
    PLAYBACK_QUALITY_OPTIONS: options,
    playbackQualityPrefs: {},
    playbackQuality: 'hires',
    playbackQualityRuntimeCaps: {},
    playbackQualityAvailability: {},
    playbackQualityAvailabilityInflight: {},
    playbackQualityAvailabilityRetryAt: {},
    playQueue: [],
    currentIdx: -1,
    loginStatus: { loggedIn: false, vipLevel: 'none', isVip: false, isSvip: false },
    document: {
      getElementById: id => elements[id] || null,
      querySelectorAll: () => [],
      createElement: () => {
        const element = { innerHTML: '' };
        Object.defineProperty(element, 'textContent', {
          set(value) {
            element.innerHTML = String(value)
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');
          },
        });
        return element;
      },
    },
    localStorage: { getItem: () => null, setItem() {} },
    audio: null,
    hasProviderSvip: (provider, status) => !!(provider === 'netease' && status && (status.vipLevel === 'svip' || status.isSvip)),
    hasPlatformLogin: () => false,
    showToast: message => toasts.push(message),
    showSourceFallbackNotice: (title, body) => notices.push({ title, body }),
    openProviderLogin() {},
    songProviderKey: song => song && song.provider || 'netease',
  });
  vm.runInContext(read('public/js/modules/05-playback/00-api-quality-output.js'), context, {
    filename: '00-api-quality-output.js',
  });
  return { context, options, toasts, notices, elements };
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
  const end = serverText.indexOf('function mapArtists', start);
  assert.ok(start > 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(
    serverText.slice(start, end) +
      '\nthis.__qualityExports = { NETEASE_QUALITY_CANDIDATES, normalizeQualityPreference, qualityCandidatesFrom, neteaseQualityCandidatesForTarget, neteaseResolvedQualityLevel, neteaseQualityLabelForLevel };',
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
  assert.deepEqual(
    Array.from(api.neteaseQualityCandidatesForTarget('jymaster', true), item => item.level),
    ['jymaster']
  );
  assert.deepEqual(
    Array.from(api.neteaseQualityCandidatesForTarget('sky', true), item => item.level),
    ['sky']
  );
  assert.deepEqual(
    Array.from(api.neteaseQualityCandidatesForTarget('jymaster', false), item => item.level),
    []
  );
});

test('sky only uses the v1 endpoint and all playback gates use the shared SVIP helper', () => {
  const serverText = read('server.js');
  const skyStart = serverText.indexOf("if (q.level === 'sky' || q.level === 'jymaster')");
  const skyEnd = serverText.indexOf('} else {', skyStart);
  assert.ok(skyStart > 0 && skyEnd > skyStart);
  const skyBranch = serverText.slice(skyStart, skyEnd);
  assert.match(skyBranch, /song_url_v1\(/);
  assert.doesNotMatch(skyBranch, /song_url\(/);

  const playbackText = read('public/js/modules/05-playback/13-playback-start-audio.js');
  assert.doesNotMatch(playbackText, /requestedQuality === 'jymaster'/);
  assert.match(playbackText, /isNeteaseSvipQuality\(requestedQuality, 'netease'\)/);
});

test('netease v1 song url requests use the weapi channel', () => {
  const serverText = read('server.js');
  const start = serverText.indexOf('async function resolveNeteaseDirectSongUrl');
  const end = serverText.indexOf('async function resolveNeteaseSameTrackPlayback', start);
  assert.ok(start > 0 && end > start);
  const directResolveText = serverText.slice(start, end);
  const v1Calls = directResolveText.match(/song_url_v1\(\{[^}]*\}\)/g) || [];
  assert.equal(v1Calls.length, 2);
  v1Calls.forEach(call => {
    assert.match(call, /crypto:\s*'weapi'/);
  });
});

function loadNeteaseDirectResolver(responses) {
  const serverText = read('server.js');
  const qualityStart = serverText.indexOf('const NETEASE_QUALITY_CANDIDATES');
  const qualityEnd = serverText.indexOf('function mapArtists', qualityStart);
  const resolveStart = serverText.indexOf('async function resolveNeteaseDirectSongUrl');
  const resolveEnd = serverText.indexOf('async function resolveNeteaseSameTrackPlayback', resolveStart);
  assert.ok(qualityStart > 0 && qualityEnd > qualityStart);
  assert.ok(resolveStart > 0 && resolveEnd > resolveStart);

  const calls = [];
  const context = vm.createContext({
    console: { log() {} },
    userCookie: 'test-cookie',
    promiseWithTimeout: promise => promise,
    song_url_v1: async opts => {
      calls.push(opts.level);
      const level = responses[opts.level] || opts.level;
      if (level === '__throw__') throw new Error('mock v1 failure');
      return {
        body: {
          code: 200,
          data: [{
            code: 200,
            level,
            br: 1000000,
            url: 'https://media.example/' + opts.level,
          }],
        },
      };
    },
    song_url: async opts => {
      calls.push('legacy:' + opts.br);
      return {
        body: {
          code: 200,
          data: [{
            code: 200,
            level: 'hires',
            br: opts.br,
            url: 'https://media.example/legacy',
          }],
        },
      };
    },
    probePlaybackAudioUrl: async () => ({ ok: true, status: 206, bytes: 1024, magic: 'fLaC' }),
    classifyNeteasePlaybackRestriction: () => ({ category: 'url_unavailable', message: '' }),
    playbackRestriction: (provider, category, message, action, details) => ({ provider, category, message, action, details }),
  });

  vm.runInContext(
    serverText.slice(qualityStart, qualityEnd) +
      '\n' +
      serverText.slice(resolveStart, resolveEnd) +
      '\nthis.__resolveNeteaseDirectSongUrl = resolveNeteaseDirectSongUrl;',
    context,
    { filename: 'server-netease-resolver-slice.js' }
  );
  return { resolve: context.__resolveNeteaseDirectSongUrl, calls };
}

function loadNeteaseQualityAvailability(responses, loginInfo) {
  const serverText = read('server.js');
  const qualityStart = serverText.indexOf('const NETEASE_QUALITY_CANDIDATES');
  const qualityEnd = serverText.indexOf('function mapArtists', qualityStart);
  assert.ok(qualityStart > 0 && qualityEnd > qualityStart);
  const calls = [];
  const context = vm.createContext({
    console: { log() {}, warn() {} },
    userCookie: 'test-cookie',
    promiseWithTimeout: promise => promise,
    Date,
    song_url_v1: async opts => {
      calls.push(opts.level);
      const entry = responses[opts.level] || opts.level;
      if (entry === '__throw__') throw new Error('mock probe failure');
      const level = typeof entry === 'object' ? entry.level : entry;
      return {
        body: {
          code: 200,
          data: [{
            code: 200,
            level,
            br: 1000000,
            url: level === 'none' ? '' : 'https://media.example/' + opts.level,
            freeTrialInfo: typeof entry === 'object' && entry.trial ? { start: 0, end: 30 } : null,
          }],
        },
      };
    },
  });
  vm.runInContext(
    serverText.slice(qualityStart, qualityEnd) +
      '\nthis.__fetchQualityAvailability = fetchNeteaseSongQualityAvailability;',
    context,
    { filename: 'server-netease-quality-availability-slice.js' }
  );
  return {
    fetchAvailability: context.__fetchQualityAvailability,
    calls,
    loginInfo: loginInfo || { loggedIn: true, userId: 'user-1', vipLevel: 'svip', isSvip: true },
  };
}

test('netease availability reports master-only songs without marking sky available', async () => {
  const { fetchAvailability, calls, loginInfo } = loadNeteaseQualityAvailability({
    standard: 'standard',
    exhigh: 'exhigh',
    lossless: 'lossless',
    hires: 'hires',
    jymaster: 'jymaster',
    sky: 'exhigh',
  });
  const first = await fetchAvailability('master-only', loginInfo);
  assert.deepEqual(Array.from(first.levels), ['jymaster', 'hires', 'lossless', 'exhigh', 'standard']);
  assert.deepEqual(Array.from(first.unknown), []);
  assert.equal(first.complete, true);
  assert.equal(calls.includes('sky'), true);
  assert.equal(calls.includes('jymaster'), true);

  const second = await fetchAvailability('master-only', loginInfo);
  assert.deepEqual(Array.from(second.levels), Array.from(first.levels));
  assert.equal(calls.length, 6, 'availability result should be cached after the first probe');
});

test('netease availability reports sky-only songs without marking jymaster available', async () => {
  const { fetchAvailability, loginInfo } = loadNeteaseQualityAvailability({
    standard: 'standard',
    exhigh: 'exhigh',
    lossless: 'exhigh',
    hires: 'exhigh',
    jymaster: 'exhigh',
    sky: 'sky',
  });
  const entry = await fetchAvailability('sky-only', loginInfo);
  assert.deepEqual(Array.from(entry.levels), ['sky', 'exhigh', 'standard']);
  assert.equal(entry.levels.includes('jymaster'), false);
  assert.equal(entry.levels.includes('lossless'), false);
  assert.equal(entry.levels.includes('hires'), false);
});

test('netease availability skips SVIP probes for accounts without SVIP', async () => {
  const { fetchAvailability, calls } = loadNeteaseQualityAvailability({
    standard: 'standard',
    exhigh: 'exhigh',
    lossless: 'lossless',
    hires: 'hires',
  }, { loggedIn: false, vipLevel: 'none', isSvip: false });
  const entry = await fetchAvailability('guest-song', { loggedIn: false, vipLevel: 'none', isSvip: false });
  assert.deepEqual(Array.from(entry.levels), ['hires', 'lossless', 'exhigh', 'standard']);
  assert.deepEqual(calls.slice().sort(), ['exhigh', 'hires', 'lossless', 'standard']);
});

test('netease resolver requests only the selected tier instead of swapping svip tiers', async () => {
  const { resolve, calls } = loadNeteaseDirectResolver({ jymaster: 'exhigh', sky: 'sky' });
  const result = await resolve(
    'song-1',
    { loggedIn: true, vipLevel: 'svip', isSvip: true },
    'jymaster'
  );
  assert.equal(result.level, 'exhigh');
  assert.equal(result.qualityMismatch, true);
  assert.deepEqual(calls, ['jymaster']);
});

test('netease resolver never swaps sky to jymaster when sky is unavailable', async () => {
  const { resolve, calls } = loadNeteaseDirectResolver({ sky: 'jymaster', jymaster: 'jymaster' });
  const result = await resolve(
    'song-2',
    { loggedIn: true, vipLevel: 'svip', isSvip: true },
    'sky'
  );
  assert.equal(result.level, 'jymaster');
  assert.equal(result.qualityMismatch, true);
  assert.deepEqual(calls, ['sky']);
});

test('netease resolver marks legacy fallback candidates without treating them as final caps', async () => {
  const { resolve } = loadNeteaseDirectResolver({ hires: '__throw__' });
  const result = await resolve(
    'song-3',
    { loggedIn: true, vipLevel: 'svip', isSvip: true },
    'hires'
  );
  assert.equal(result.level, 'hires');
  assert.equal(result.legacyFallback, true);
});

test('netease resolver refuses SVIP tiers when the account is not SVIP', async () => {
  const { resolve, calls } = loadNeteaseDirectResolver({});
  const result = await resolve(
    'song-4',
    { loggedIn: true, vipLevel: 'vip', isVip: true, isSvip: false },
    'sky'
  );
  assert.equal(result.url, null);
  assert.equal(result.qualityUnavailable, true);
  assert.deepEqual(calls, []);
});

test('quality menu grays unsupported tiers for a master-only song and picks an available tier', () => {
  const { context, elements } = loadPlaybackQualityContext();
  const song = { provider: 'netease', id: 'master-only-ui', name: 'Master Only', artist: 'Artist' };
  context.playQueue = [song];
  context.currentIdx = 0;
  context.loginStatus = { loggedIn: true, vipLevel: 'svip', isVip: true, isSvip: true };
  context.playbackQualityPrefs.netease = 'sky';
  const key = context.playbackQualityAvailabilityKey(song, 'netease');
  context.playbackQualityAvailability[key] = {
    levels: ['jymaster', 'hires', 'lossless', 'exhigh', 'standard'],
    unknown: [],
    complete: true,
    checkedAt: Date.now(),
  };
  context.updatePlaybackQualityUi();
  const html = elements['quality-option-list'].innerHTML;
  const skyButton = html.match(/<button[^>]*data-quality="sky"[^>]*>/)[0];
  const masterButton = html.match(/<button[^>]*data-quality="jymaster"[^>]*>/)[0];
  assert.match(skyButton, /disabled/);
  assert.match(skyButton, /song-unsupported/);
  assert.doesNotMatch(masterButton, /disabled/);
  assert.doesNotMatch(masterButton, /song-unsupported/);
  assert.match(html, /当前歌曲不支持/);
  assert.equal(context.effectivePlaybackQualityForSong(song, 'netease', 'sky'), 'jymaster');
  assert.equal(elements['quality-btn-label'].textContent, '母带');
});

test('quality menu grays unsupported master for a sky-only song and blocks the click', () => {
  const { context, elements, notices } = loadPlaybackQualityContext();
  const song = { provider: 'netease', id: 'sky-only-ui', name: 'Sky Only', artist: 'Artist' };
  context.playQueue = [song];
  context.currentIdx = 0;
  context.loginStatus = { loggedIn: true, vipLevel: 'svip', isVip: true, isSvip: true };
  context.playbackQualityPrefs.netease = 'jymaster';
  const key = context.playbackQualityAvailabilityKey(song, 'netease');
  context.playbackQualityAvailability[key] = {
    levels: ['sky', 'exhigh', 'standard'],
    unknown: [],
    complete: true,
    checkedAt: Date.now(),
  };
  context.updatePlaybackQualityUi();
  const html = elements['quality-option-list'].innerHTML;
  const skyButton = html.match(/<button[^>]*data-quality="sky"[^>]*>/)[0];
  const masterButton = html.match(/<button[^>]*data-quality="jymaster"[^>]*>/)[0];
  assert.doesNotMatch(skyButton, /disabled/);
  assert.match(masterButton, /disabled/);
  assert.match(masterButton, /song-unsupported/);
  assert.equal(context.effectivePlaybackQualityForSong(song, 'netease', 'jymaster'), 'sky');

  context.setPlaybackQuality('jymaster');
  assert.equal(context.playbackQualityPrefs.netease, 'jymaster');
  assert.equal(notices.at(-1).title, '当前歌曲不支持该音质');
});

// ============================================================
//  Local sound effects
// ============================================================
var SOUND_FX_STORE_KEY = 'mineradio-sound-fx';
var SOUND_FX_INTENSITY_STORE_KEY = 'mineradio-sound-fx-intensity';
var SOUND_FX_PROFILE_STORE_KEY = 'mineradio-sound-fx-profiles';
var SOUND_FX_PROFILE_LIMIT = 48;
var SOUND_FX_INTENSITY_DEFAULT = 70;

var SOUND_FX_PRESETS = {
  original: { id: 'original', name: '原声', tag: '直通', description: '关闭音效，保持原始音频输出。' },
  smart: { id: 'smart', name: '智能音效', tag: '本地分析', description: '根据当前歌曲的频谱、动态和频段分布自动调整音效参数。' },
  surround8d: { id: 'surround8d', name: '8D环绕', tag: '移动声场', description: '左右声场自动环绕，叠加短延时回声。' },
  surround360: { id: 'surround360', name: '360°环绕', tag: '宽声场', description: '慢速环绕、宽声场和轻混响。' },
  bass: { id: 'bass', name: '超重低音', tag: '低频增强', description: '增强低频冲击，并用压缩器压住峰值。' },
  rock: { id: 'rock', name: '摇滚经典', tag: '冲击力', description: '强化低频和高频，突出鼓点与电吉他。' },
  vocal: { id: 'vocal', name: '清澈人声', tag: '人声优先', description: '削减浑浊低频，突出中高频人声。' },
  hires: { id: 'hires', name: '高解析人声', tag: '高频细节', description: '提升人声清晰度和高频空气感。' }
};
var SOUND_FX_ORDER = ['original', 'smart', 'surround8d', 'surround360', 'bass', 'rock', 'vocal', 'hires'];

function soundFxClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function soundFxNumber(value, fallback) {
  var number = Number(value);
  return isFinite(number) ? number : fallback;
}

function soundFxNormalizeId(value) {
  value = String(value || '').trim().toLowerCase();
  if (SOUND_FX_PRESETS[value]) return value;
  if (value === '8d') return 'surround8d';
  if (value === '360' || value === '360°') return 'surround360';
  return 'original';
}

function soundFxReadSelection() {
  try {
    return soundFxNormalizeId(localStorage.getItem(SOUND_FX_STORE_KEY) || 'original');
  } catch (e) {
    return 'original';
  }
}

function soundFxReadIntensity() {
  try {
    return Math.round(soundFxClamp(soundFxNumber(localStorage.getItem(SOUND_FX_INTENSITY_STORE_KEY), SOUND_FX_INTENSITY_DEFAULT), 0, 100));
  } catch (e) {
    return SOUND_FX_INTENSITY_DEFAULT;
  }
}

function soundFxReadProfileCache() {
  try {
    var raw = localStorage.getItem(SOUND_FX_PROFILE_STORE_KEY);
    if (!raw) return {};
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    var out = {};
    Object.keys(parsed).slice(0, SOUND_FX_PROFILE_LIMIT).forEach(function (key) {
      var item = parsed[key];
      if (!item || typeof item !== 'object') return;
      out[key] = {
        bass: soundFxClamp(soundFxNumber(item.bass, 0.32), 0, 1),
        vocal: soundFxClamp(soundFxNumber(item.vocal, 0.30), 0, 1),
        high: soundFxClamp(soundFxNumber(item.high, 0.18), 0, 1),
        energy: soundFxClamp(soundFxNumber(item.energy, 0.42), 0, 1),
        dynamics: soundFxClamp(soundFxNumber(item.dynamics, 0.35), 0, 1),
        samples: Math.max(4, Math.min(999, Math.round(soundFxNumber(item.samples, 4)))),
        updatedAt: Math.max(0, soundFxNumber(item.updatedAt, 0))
      };
    });
    return out;
  } catch (e) {
    return {};
  }
}

function soundFxSaveProfileCache() {
  try {
    var cache = soundFxProfileCache || {};
    var keys = Object.keys(cache).sort(function (a, b) {
      return (cache[b].updatedAt || 0) - (cache[a].updatedAt || 0);
    }).slice(0, SOUND_FX_PROFILE_LIMIT);
    var out = {};
    keys.forEach(function (key) {
      var item = cache[key];
      if (!item) return;
      out[key] = {
        bass: Math.round(soundFxClamp(soundFxNumber(item.bass, 0.32), 0, 1) * 1000) / 1000,
        vocal: Math.round(soundFxClamp(soundFxNumber(item.vocal, 0.30), 0, 1) * 1000) / 1000,
        high: Math.round(soundFxClamp(soundFxNumber(item.high, 0.18), 0, 1) * 1000) / 1000,
        energy: Math.round(soundFxClamp(soundFxNumber(item.energy, 0.42), 0, 1) * 1000) / 1000,
        dynamics: Math.round(soundFxClamp(soundFxNumber(item.dynamics, 0.35), 0, 1) * 1000) / 1000,
        samples: Math.max(1, Math.round(soundFxNumber(item.samples, 1))),
        updatedAt: Math.max(0, soundFxNumber(item.updatedAt, 0))
      };
    });
    localStorage.setItem(SOUND_FX_PROFILE_STORE_KEY, JSON.stringify(out));
  } catch (e) { }
}

function soundFxNeutralParams() {
  return {
    lowShelfFreq: 110,
    lowShelfGain: 0,
    midFreq: 1000,
    midGain: 0,
    midQ: 0.85,
    presenceFreq: 3200,
    presenceGain: 0,
    presenceQ: 0.9,
    highShelfFreq: 8500,
    highShelfGain: 0,
    highpassFreq: 10,
    compressorThreshold: 0,
    compressorKnee: 0,
    compressorRatio: 1,
    compressorAttack: 0.006,
    compressorRelease: 0.18,
    panFreq: 0.1,
    panDepth: 0,
    delayTime: 0.22,
    delayWet: 0,
    delayFeedback: 0,
    reverbWet: 0,
    outputGain: 1
  };
}

function soundFxTarget(values) {
  var params = soundFxNeutralParams();
  Object.keys(values || {}).forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(params, key)) params[key] = values[key];
  });
  return params;
}

function soundFxFixedTarget(id) {
  if (id === 'surround8d') {
    return soundFxTarget({
      lowShelfGain: 2.6,
      presenceGain: 1.2,
      highShelfGain: 1.6,
      highpassFreq: 20,
      compressorThreshold: -16,
      compressorKnee: 18,
      compressorRatio: 2.6,
      compressorAttack: 0.008,
      compressorRelease: 0.22,
      panFreq: 0.105,
      panDepth: 0.92,
      delayTime: 0.22,
      delayWet: 0.22,
      delayFeedback: 0.26,
      outputGain: 0.86
    });
  }
  if (id === 'surround360') {
    return soundFxTarget({
      lowShelfGain: 2.2,
      midFreq: 800,
      midGain: -0.6,
      presenceGain: 1.2,
      highShelfGain: 2.2,
      highpassFreq: 20,
      compressorThreshold: -14,
      compressorKnee: 16,
      compressorRatio: 2.2,
      compressorAttack: 0.008,
      compressorRelease: 0.24,
      panFreq: 0.062,
      panDepth: 0.58,
      delayTime: 0.31,
      delayWet: 0.18,
      delayFeedback: 0.22,
      reverbWet: 0.24,
      outputGain: 0.84
    });
  }
  if (id === 'bass') {
    return soundFxTarget({
      lowShelfFreq: 95,
      lowShelfGain: 7.5,
      midFreq: 300,
      midGain: 1.4,
      presenceGain: 0,
      highShelfGain: 0.6,
      highpassFreq: 18,
      compressorThreshold: -18,
      compressorKnee: 20,
      compressorRatio: 3.4,
      compressorAttack: 0.008,
      compressorRelease: 0.18,
      outputGain: 0.80
    });
  }
  if (id === 'rock') {
    return soundFxTarget({
      lowShelfFreq: 120,
      lowShelfGain: 3.4,
      midFreq: 450,
      midGain: -1.2,
      presenceFreq: 2400,
      presenceGain: 2.2,
      highShelfFreq: 8000,
      highShelfGain: 3.4,
      highpassFreq: 30,
      compressorThreshold: -16,
      compressorKnee: 16,
      compressorRatio: 3.1,
      compressorAttack: 0.005,
      compressorRelease: 0.16,
      outputGain: 0.84
    });
  }
  if (id === 'vocal') {
    return soundFxTarget({
      lowShelfFreq: 180,
      lowShelfGain: -2.8,
      midFreq: 350,
      midGain: -1.0,
      presenceFreq: 2800,
      presenceGain: 4.0,
      presenceQ: 1.0,
      highShelfFreq: 9000,
      highShelfGain: 1.8,
      highpassFreq: 90,
      compressorThreshold: -18,
      compressorKnee: 18,
      compressorRatio: 3.0,
      compressorAttack: 0.004,
      compressorRelease: 0.14,
      outputGain: 0.90
    });
  }
  if (id === 'hires') {
    return soundFxTarget({
      lowShelfFreq: 120,
      lowShelfGain: -0.8,
      midFreq: 1100,
      midGain: 0.6,
      presenceFreq: 3800,
      presenceGain: 2.8,
      presenceQ: 1.0,
      highShelfFreq: 10000,
      highShelfGain: 5.0,
      highpassFreq: 60,
      compressorThreshold: -14,
      compressorKnee: 14,
      compressorRatio: 2.1,
      compressorAttack: 0.003,
      compressorRelease: 0.12,
      outputGain: 0.88
    });
  }
  return soundFxNeutralParams();
}

function soundFxSmartTarget(profile) {
  profile = profile || {};
  var bass = soundFxClamp(soundFxNumber(profile.bass, 0.32), 0, 1);
  var vocal = soundFxClamp(soundFxNumber(profile.vocal, 0.30), 0, 1);
  var high = soundFxClamp(soundFxNumber(profile.high, 0.18), 0, 1);
  var energy = soundFxClamp(soundFxNumber(profile.energy, 0.42), 0, 1);
  var dynamics = soundFxClamp(soundFxNumber(profile.dynamics, 0.35), 0, 1);
  var bassLow = soundFxClamp((0.34 - bass) / 0.18, 0, 1);
  var bassHigh = soundFxClamp((bass - 0.44) / 0.16, 0, 1);
  var vocalLow = soundFxClamp((0.30 - vocal) / 0.14, 0, 1);
  var vocalHigh = soundFxClamp((vocal - 0.45) / 0.15, 0, 1);
  var highLow = soundFxClamp((0.18 - high) / 0.12, 0, 1);
  var highHigh = soundFxClamp((high - 0.30) / 0.12, 0, 1);
  var dynHigh = soundFxClamp((dynamics - 0.46) / 0.34, 0, 1);
  var calm = soundFxClamp((0.42 - energy) / 0.22, 0, 1);
  return soundFxTarget({
    lowShelfFreq: 110,
    lowShelfGain: 2.0 + bassLow * 3.8 - bassHigh * 2.4,
    midFreq: 900,
    midGain: 0.75 + bassHigh * 1.1 - vocalHigh * 0.7,
    presenceFreq: 3000,
    presenceGain: 1.1 + vocalLow * 2.8 - vocalHigh * 0.6,
    highShelfFreq: 8500,
    highShelfGain: 1.0 + highLow * 3.8 - highHigh * 1.8,
    highpassFreq: 20,
    compressorThreshold: -(10 + dynHigh * 8),
    compressorKnee: 16,
    compressorRatio: 1.8 + dynHigh * 1.8,
    compressorAttack: dynHigh > 0.5 ? 0.005 : 0.008,
    compressorRelease: 0.18,
    delayTime: 0.18,
    delayWet: 0.035 + calm * 0.055,
    delayFeedback: 0.10,
    outputGain: 0.92
  });
}

function soundFxScaleTarget(target, strength) {
  var out = soundFxNeutralParams();
  out.lowShelfFreq = target.lowShelfFreq;
  out.lowShelfGain = target.lowShelfGain * strength;
  out.midFreq = target.midFreq;
  out.midGain = target.midGain * strength;
  out.midQ = target.midQ;
  out.presenceFreq = target.presenceFreq;
  out.presenceGain = target.presenceGain * strength;
  out.presenceQ = target.presenceQ;
  out.highShelfFreq = target.highShelfFreq;
  out.highShelfGain = target.highShelfGain * strength;
  out.highpassFreq = target.highpassFreq;
  out.compressorThreshold = target.compressorThreshold * strength;
  out.compressorKnee = target.compressorKnee * strength;
  out.compressorRatio = 1 + (target.compressorRatio - 1) * strength;
  out.compressorAttack = target.compressorAttack;
  out.compressorRelease = target.compressorRelease;
  out.panFreq = target.panFreq;
  out.panDepth = target.panDepth * strength;
  out.delayTime = target.delayTime;
  out.delayWet = target.delayWet * strength;
  out.delayFeedback = target.delayFeedback * strength;
  out.reverbWet = target.reverbWet * strength;
  out.outputGain = 1 + (target.outputGain - 1) * strength;
  return out;
}

function soundFxBuildParameters(id, profile, strength) {
  id = soundFxNormalizeId(id);
  strength = soundFxClamp(soundFxNumber(strength, 0), 0, 1);
  if (id === 'original' || strength <= 0.0001) return soundFxNeutralParams();
  return soundFxScaleTarget(id === 'smart' ? soundFxSmartTarget(profile) : soundFxFixedTarget(id), strength);
}

var soundFxSelection = soundFxReadSelection();
var soundFxIntensity = soundFxReadIntensity();
var soundFxProfileCache = soundFxReadProfileCache();
var soundFxTrack = soundFxNewTrackState('');
var soundFxActiveChain = null;
var soundFxAnalysisTimer = 0;
var soundFxFrequencyData = null;
var soundFxTimeData = null;
var soundFxLastSmartApplyAt = 0;
var soundFxProfileSavedAt = 0;

function soundFxNewTrackState(key) {
  var state = {
    key: key || '',
    samples: 0,
    bass: 0.32,
    vocal: 0.30,
    high: 0.18,
    energy: 0.42,
    dynamics: 0.35,
    updatedAt: 0
  };
  var cached = key && soundFxProfileCache ? soundFxProfileCache[key] : null;
  if (cached) {
    state.samples = Math.max(4, soundFxNumber(cached.samples, 4));
    state.bass = soundFxClamp(soundFxNumber(cached.bass, state.bass), 0, 1);
    state.vocal = soundFxClamp(soundFxNumber(cached.vocal, state.vocal), 0, 1);
    state.high = soundFxClamp(soundFxNumber(cached.high, state.high), 0, 1);
    state.energy = soundFxClamp(soundFxNumber(cached.energy, state.energy), 0, 1);
    state.dynamics = soundFxClamp(soundFxNumber(cached.dynamics, state.dynamics), 0, 1);
    state.updatedAt = soundFxNumber(cached.updatedAt, 0);
  }
  return state;
}

function soundFxSetAudioParam(param, value, ctx, immediate) {
  if (!param || !isFinite(value)) return;
  try {
    if (ctx && !immediate && typeof param.setTargetAtTime === 'function') {
      var now = isFinite(ctx.currentTime) ? ctx.currentTime : 0;
      if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(now);
      param.setTargetAtTime(value, now, 0.055);
      return;
    }
    if (ctx && typeof param.cancelScheduledValues === 'function' && isFinite(ctx.currentTime)) {
      param.cancelScheduledValues(ctx.currentTime);
    }
    param.value = value;
  } catch (e) {
    try { param.value = value; } catch (_) { }
  }
}

function soundFxCreateReverbImpulse(ctx) {
  if (!ctx || !ctx.createBuffer) return null;
  var rate = Number(ctx.sampleRate) || 44100;
  var length = Math.max(1, Math.floor(rate * 1.6));
  var buffer = ctx.createBuffer(2, length, rate);
  if (!buffer) return null;
  var seed = 0x6d2b79f5;
  function nextNoise() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  }
  for (var channel = 0; channel < 2; channel++) {
    var data = buffer.getChannelData(channel);
    for (var i = 0; i < length; i++) {
      var progress = i / length;
      var fadeIn = i < rate * 0.012 ? i / Math.max(1, rate * 0.012) : 1;
      data[i] = nextNoise() * fadeIn * Math.pow(1 - progress, 2.5);
    }
  }
  return buffer;
}

function soundFxCreateChain(ctx) {
  if (!ctx) return null;
  var chain = null;
  try {
    chain = {
      context: ctx,
      input: ctx.createGain(),
      lowShelf: ctx.createBiquadFilter(),
      midPeak: ctx.createBiquadFilter(),
      presence: ctx.createBiquadFilter(),
      highShelf: ctx.createBiquadFilter(),
      highpass: ctx.createBiquadFilter(),
      compressor: ctx.createDynamicsCompressor(),
      panner: null,
      output: ctx.createGain(),
      delaySend: ctx.createGain(),
      delayNode: ctx.createDelay ? ctx.createDelay(1.2) : null,
      delayFeedback: ctx.createGain(),
      delayWet: ctx.createGain(),
      reverbSend: ctx.createGain(),
      reverbWet: ctx.createGain(),
      reverbConvolver: null,
      lfo: null,
      lfoDepth: null
    };
    if (ctx.createStereoPanner) {
      chain.panner = ctx.createStereoPanner();
      chain.panner.pan.value = 0;
    }
    chain.lowShelf.type = 'lowshelf';
    chain.lowShelf.frequency.value = 110;
    chain.lowShelf.gain.value = 0;
    chain.midPeak.type = 'peaking';
    chain.midPeak.frequency.value = 1000;
    chain.midPeak.Q.value = 0.85;
    chain.midPeak.gain.value = 0;
    chain.presence.type = 'peaking';
    chain.presence.frequency.value = 3200;
    chain.presence.Q.value = 0.9;
    chain.presence.gain.value = 0;
    chain.highShelf.type = 'highshelf';
    chain.highShelf.frequency.value = 8500;
    chain.highShelf.gain.value = 0;
    chain.highpass.type = 'highpass';
    chain.highpass.frequency.value = 10;
    chain.highpass.Q.value = 0.7;
    chain.compressor.threshold.value = 0;
    chain.compressor.knee.value = 0;
    chain.compressor.ratio.value = 1;
    chain.compressor.attack.value = 0.006;
    chain.compressor.release.value = 0.18;
    chain.output.gain.value = 1;
    chain.delaySend.gain.value = 0;
    chain.delayFeedback.gain.value = 0;
    chain.delayWet.gain.value = 0;
    chain.reverbSend.gain.value = 0;
    chain.reverbWet.gain.value = 0;
    if (chain.delayNode) chain.delayNode.delayTime.value = 0.22;

    chain.input.connect(chain.lowShelf);
    chain.lowShelf.connect(chain.midPeak);
    chain.midPeak.connect(chain.presence);
    chain.presence.connect(chain.highShelf);
    chain.highShelf.connect(chain.highpass);
    chain.highpass.connect(chain.compressor);
    var tail = chain.compressor;
    if (chain.panner) {
      chain.compressor.connect(chain.panner);
      tail = chain.panner;
    }
    tail.connect(chain.output);
    tail.connect(chain.delaySend);
    tail.connect(chain.reverbSend);
    if (chain.delayNode) {
      chain.delaySend.connect(chain.delayNode);
      chain.delayNode.connect(chain.delayWet);
      chain.delayWet.connect(chain.output);
      chain.delayNode.connect(chain.delayFeedback);
      chain.delayFeedback.connect(chain.delayNode);
    }
    chain.reverbWet.connect(chain.output);
    if (chain.panner && ctx.createOscillator) {
      chain.lfo = ctx.createOscillator();
      chain.lfo.type = 'sine';
      chain.lfo.frequency.value = 0.1;
      chain.lfoDepth = ctx.createGain();
      chain.lfoDepth.gain.value = 0;
      chain.lfo.connect(chain.lfoDepth);
      chain.lfoDepth.connect(chain.panner.pan);
      chain.lfo.start(ctx.currentTime || 0);
    }
    return chain;
  } catch (e) {
    soundFxDisposeChain(chain);
    return null;
  }
}

function soundFxDisposeChain(chain) {
  if (!chain) return;
  try { if (chain.lfo && chain.lfo.stop) chain.lfo.stop(); } catch (e) { }
  [
    chain.input, chain.lowShelf, chain.midPeak, chain.presence, chain.highShelf,
    chain.highpass, chain.compressor, chain.panner, chain.output, chain.delaySend,
    chain.delayNode, chain.delayFeedback, chain.delayWet, chain.reverbSend,
    chain.reverbWet, chain.reverbConvolver, chain.lfo, chain.lfoDepth
  ].forEach(function (node) {
    try { if (node && node.disconnect) node.disconnect(); } catch (e) { }
  });
}

function soundFxDisposeActiveChain() {
  var chain = soundFxActiveChain;
  soundFxActiveChain = null;
  soundFxDisposeChain(chain);
}

function soundFxEnsureChain(ctx) {
  if (!ctx || ctx.state === 'closed') return null;
  if (soundFxActiveChain && soundFxActiveChain.context === ctx) return soundFxActiveChain;
  soundFxDisposeActiveChain();
  soundFxActiveChain = soundFxCreateChain(ctx);
  return soundFxActiveChain;
}

function soundFxEnsureReverb(chain) {
  if (!chain || chain.reverbConvolver) return chain && chain.reverbConvolver || null;
  var ctx = chain.context;
  if (!ctx || !ctx.createConvolver || !ctx.createBuffer) return null;
  try {
    var convolver = ctx.createConvolver();
    var buffer = soundFxCreateReverbImpulse(ctx);
    if (!buffer) return null;
    convolver.normalize = true;
    convolver.buffer = buffer;
    chain.reverbConvolver = convolver;
    chain.reverbSend.connect(convolver);
    convolver.connect(chain.reverbWet);
    return convolver;
  } catch (e) {
    return null;
  }
}

function soundFxApplyParamsToChain(chain, params) {
  if (!chain || !chain.context || chain.context.state === 'closed') return;
  var ctx = chain.context;
  soundFxSetAudioParam(chain.lowShelf.frequency, params.lowShelfFreq, ctx, false);
  soundFxSetAudioParam(chain.lowShelf.gain, params.lowShelfGain, ctx, false);
  soundFxSetAudioParam(chain.midPeak.frequency, params.midFreq, ctx, false);
  soundFxSetAudioParam(chain.midPeak.Q, params.midQ, ctx, false);
  soundFxSetAudioParam(chain.midPeak.gain, params.midGain, ctx, false);
  soundFxSetAudioParam(chain.presence.frequency, params.presenceFreq, ctx, false);
  soundFxSetAudioParam(chain.presence.Q, params.presenceQ, ctx, false);
  soundFxSetAudioParam(chain.presence.gain, params.presenceGain, ctx, false);
  soundFxSetAudioParam(chain.highShelf.frequency, params.highShelfFreq, ctx, false);
  soundFxSetAudioParam(chain.highShelf.gain, params.highShelfGain, ctx, false);
  soundFxSetAudioParam(chain.highpass.frequency, params.highpassFreq, ctx, false);
  soundFxSetAudioParam(chain.compressor.threshold, params.compressorThreshold, ctx, false);
  soundFxSetAudioParam(chain.compressor.knee, params.compressorKnee, ctx, false);
  soundFxSetAudioParam(chain.compressor.ratio, params.compressorRatio, ctx, false);
  soundFxSetAudioParam(chain.compressor.attack, params.compressorAttack, ctx, false);
  soundFxSetAudioParam(chain.compressor.release, params.compressorRelease, ctx, false);
  if (chain.panner && chain.lfo && chain.lfoDepth) {
    soundFxSetAudioParam(chain.lfo.frequency, params.panFreq, ctx, false);
    soundFxSetAudioParam(chain.lfoDepth.gain, params.panDepth, ctx, false);
    soundFxSetAudioParam(chain.panner.pan, 0, ctx, false);
  }
  var delayActive = !!(chain.delayNode && params.delayWet > 0.0005);
  if (chain.delayNode) soundFxSetAudioParam(chain.delayNode.delayTime, params.delayTime, ctx, false);
  soundFxSetAudioParam(chain.delaySend.gain, delayActive ? 1 : 0, ctx, false);
  soundFxSetAudioParam(chain.delayWet.gain, delayActive ? params.delayWet : 0, ctx, false);
  soundFxSetAudioParam(chain.delayFeedback.gain, delayActive ? params.delayFeedback : 0, ctx, false);
  var reverbActive = params.reverbWet > 0.0005;
  var convolver = reverbActive ? soundFxEnsureReverb(chain) : chain.reverbConvolver;
  var reverbReady = !!(reverbActive && convolver);
  soundFxSetAudioParam(chain.reverbSend.gain, reverbReady ? 1 : 0, ctx, false);
  soundFxSetAudioParam(chain.reverbWet.gain, reverbReady ? params.reverbWet : 0, ctx, false);
  soundFxSetAudioParam(chain.output.gain, params.outputGain, ctx, false);
}

function soundFxApplyActiveParams() {
  if (!soundFxActiveChain) return;
  soundFxApplyParamsToChain(soundFxActiveChain, soundFxBuildParameters(soundFxSelection, soundFxTrack, soundFxIntensity / 100));
}

function soundFxAttachGraph(ctx, analyserNode, gainNode) {
  if (!ctx || !analyserNode || !gainNode) return null;
  var chain = soundFxEnsureChain(ctx);
  if (!chain) return null;
  try {
    if (analyserNode.disconnect) analyserNode.disconnect();
    if (chain.output.disconnect) chain.output.disconnect();
    analyserNode.connect(chain.input);
    chain.output.connect(gainNode);
  } catch (e) {
    try { if (analyserNode.disconnect) analyserNode.disconnect(); } catch (_) { }
    try { analyserNode.connect(gainNode); } catch (_) { }
    return null;
  }
  soundFxActiveChain = chain;
  soundFxApplyActiveParams();
  return chain;
}

function soundFxDetachGraph() {
  if (!soundFxActiveChain || !soundFxActiveChain.output) return;
  try { soundFxActiveChain.output.disconnect(); } catch (e) { }
}

function soundFxCurrentTrackKey() {
  var song = (typeof playQueue !== 'undefined' && currentIdx >= 0 && currentIdx < playQueue.length) ? playQueue[currentIdx] : null;
  if (!song) return '';
  if (typeof queueItemKey === 'function') {
    try {
      var key = queueItemKey(song);
      if (key) return String(key);
    } catch (e) { }
  }
  var provider = typeof songProviderKey === 'function' ? songProviderKey(song) : (song.provider || 'netease');
  return provider + ':' + (song.id || song.mid || song.songmid || song.hash || song.name || '') + ':' + (song.artist || '');
}

function soundFxSyncTrackState() {
  var key = soundFxCurrentTrackKey();
  if (key === soundFxTrack.key) return;
  if (soundFxTrack.key && soundFxTrack.samples > 0) {
    soundFxProfileCache[soundFxTrack.key] = {
      bass: soundFxTrack.bass,
      vocal: soundFxTrack.vocal,
      high: soundFxTrack.high,
      energy: soundFxTrack.energy,
      dynamics: soundFxTrack.dynamics,
      samples: soundFxTrack.samples,
      updatedAt: soundFxTrack.updatedAt
    };
    soundFxSaveProfileCache();
  }
  soundFxTrack = soundFxNewTrackState(key);
  soundFxLastSmartApplyAt = 0;
  if (soundFxSelection === 'smart') soundFxApplyActiveParams();
}

function soundFxUnsupportedRoute() {
  return !!(source && source.__mineradioUsesCapture);
}

function soundFxPanelIsOpen() {
  var wrap = document.getElementById('sound-fx-control');
  return !!(wrap && wrap.classList.contains('open'));
}

function soundFxAnalysisNeeded() {
  return soundFxSelection === 'smart' || soundFxPanelIsOpen();
}

function soundFxUpdateAnalysisLoop() {
  if (soundFxAnalysisNeeded()) {
    if (!soundFxAnalysisTimer && typeof setInterval === 'function') {
      soundFxAnalysisTimer = setInterval(soundFxAnalysisTick, 280);
    }
    if (audio && !audio.paused && !audio.ended) soundFxAnalysisTick();
  } else if (soundFxAnalysisTimer) {
    clearInterval(soundFxAnalysisTimer);
    soundFxAnalysisTimer = 0;
  }
}

function soundFxAnalysisTick() {
  if (!audio || !audioCtx || audioCtx.state === 'closed' || !analyser || audio.paused || audio.ended) {
    if (soundFxPanelIsOpen()) soundFxUpdateUi();
    return;
  }
  soundFxSyncTrackState();
  var binCount = analyser.frequencyBinCount || 1024;
  var fftSize = analyser.fftSize || 2048;
  if (!soundFxFrequencyData || soundFxFrequencyData.length !== binCount) soundFxFrequencyData = new Uint8Array(binCount);
  if (!soundFxTimeData || soundFxTimeData.length !== fftSize) soundFxTimeData = new Uint8Array(fftSize);
  try {
    analyser.getByteFrequencyData(soundFxFrequencyData);
    analyser.getByteTimeDomainData(soundFxTimeData);
  } catch (e) {
    return;
  }
  var nyquist = (Number(audioCtx.sampleRate) || 44100) / 2;
  var sums = [0, 0, 0, 0, 0];
  var counts = [0, 0, 0, 0, 0];
  var overallSum = 0;
  var overallCount = 0;
  for (var i = 1; i < binCount; i++) {
    var hz = i * nyquist / binCount;
    if (hz < 30) continue;
    if (hz > 16000) break;
    var value = soundFxFrequencyData[i] / 255;
    overallSum += value;
    overallCount++;
    if (hz < 180) { sums[0] += value; counts[0]++; }
    else if (hz < 500) { sums[1] += value; counts[1]++; }
    else if (hz < 3000) { sums[2] += value; counts[2]++; }
    else if (hz < 6000) { sums[3] += value; counts[3]++; }
    else { sums[4] += value; counts[4]++; }
  }
  var averages = sums.map(function (sum, index) {
    return counts[index] ? sum / counts[index] : 0;
  });
  var total = averages[0] + averages[1] + averages[2] + averages[3] + averages[4];
  if (!(total > 0.0001)) return;
  var bassRatio = averages[0] / total;
  var vocalRatio = averages[2] / total;
  var highRatio = (averages[3] + averages[4]) / total;
  var overall = overallCount ? overallSum / overallCount : 0;
  var energy = soundFxClamp((overall - 0.06) / 0.42, 0, 1);
  var sumSq = 0;
  var peak = 0;
  var timeSamples = 0;
  for (var j = 0; j < soundFxTimeData.length; j += 2) {
    var sample = (soundFxTimeData[j] - 128) / 128;
    sumSq += sample * sample;
    if (Math.abs(sample) > peak) peak = Math.abs(sample);
    timeSamples++;
  }
  var rms = Math.sqrt(sumSq / Math.max(1, timeSamples));
  if (overall < 0.014 && rms < 0.003) return;
  var crest = peak / Math.max(0.0001, rms);
  var dynamics = soundFxClamp((crest - 1.7) / 3.3, 0, 1);
  var state = soundFxTrack;
  var alpha = state.samples < 4 ? 0.34 : 0.11;
  state.bass += (bassRatio - state.bass) * alpha;
  state.vocal += (vocalRatio - state.vocal) * alpha;
  state.high += (highRatio - state.high) * alpha;
  state.energy += (energy - state.energy) * alpha;
  state.dynamics += (dynamics - state.dynamics) * alpha;
  state.samples++;
  state.updatedAt = Date.now();
  if (state.key) {
    soundFxProfileCache[state.key] = {
      bass: state.bass,
      vocal: state.vocal,
      high: state.high,
      energy: state.energy,
      dynamics: state.dynamics,
      samples: state.samples,
      updatedAt: state.updatedAt
    };
  }
  if (state.samples % 8 === 0 || Date.now() - soundFxProfileSavedAt > 5000) {
    soundFxProfileSavedAt = Date.now();
    soundFxSaveProfileCache();
  }
  var now = Date.now();
  if (soundFxSelection === 'smart' && (state.samples <= 3 || now - soundFxLastSmartApplyAt > 900)) {
    soundFxLastSmartApplyAt = now;
    soundFxApplyActiveParams();
  }
  if (soundFxPanelIsOpen()) soundFxUpdateUi();
}

function soundFxEscapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}

function soundFxRenderOptions() {
  var list = document.getElementById('sound-fx-option-list');
  if (!list) return;
  list.innerHTML = SOUND_FX_ORDER.map(function (id) {
    var preset = SOUND_FX_PRESETS[id];
    return '<button type="button" class="sound-fx-option" data-sound-fx="' + id + '" onclick="soundFxSetPreset(\'' + id + '\')">' +
      '<b>' + soundFxEscapeHtml(preset.name) + '</b><small>' + soundFxEscapeHtml(preset.tag) + '</small></button>';
  }).join('');
}

function soundFxStatusInfo() {
  var preset = SOUND_FX_PRESETS[soundFxSelection] || SOUND_FX_PRESETS.original;
  var info = {
    head: '纯本地 DSP · 不上传音频',
    state: '等待播放',
    note: preset.description
  };
  if (soundFxSelection === 'original') {
    info.head = '原声直通 · 本地处理';
    info.state = '已关闭';
    info.note = '音效已关闭，音频保持原始输出。';
    return info;
  }
  if (soundFxUnsupportedRoute()) {
    info.head = '兼容播放链路';
    info.state = '暂不可用';
    info.note = '当前播放链路为兼容模式，重新播放或切换歌曲后将恢复音效。';
    return info;
  }
  if (!audio || audio.paused || audio.ended) return info;
  var samples = soundFxTrack.samples;
  if (soundFxSelection === 'smart') {
    if (samples < 2) {
      info.state = '分析中';
      info.note = '正在读取本曲频谱、动态和频段分布…';
    } else {
      info.state = '已适配本曲';
      info.note = '低频 ' + Math.round(soundFxTrack.bass * 100) + '% · 人声 ' +
        Math.round(soundFxTrack.vocal * 100) + '% · 高频 ' +
        Math.round(soundFxTrack.high * 100) + '% · 动态 ' +
        Math.round(soundFxTrack.dynamics * 100) + '%';
    }
  } else {
    info.state = '固定音效';
  }
  return info;
}

function soundFxUpdateMeter(id, value, min, max) {
  var element = document.getElementById(id);
  if (!element) return;
  var normalized = soundFxClamp((value - min) / Math.max(0.0001, max - min), 0, 1);
  element.style.width = Math.round(normalized * 100) + '%';
}

function soundFxUpdateButtonState() {
  var wrap = document.getElementById('sound-fx-control');
  if (!wrap) return;
  var preset = SOUND_FX_PRESETS[soundFxSelection] || SOUND_FX_PRESETS.original;
  wrap.classList.toggle('has-effect', soundFxSelection !== 'original');
  var button = document.getElementById('sound-fx-btn');
  if (button) {
    button.title = '音效: ' + preset.name;
    button.setAttribute('aria-label', '音效: ' + preset.name);
  }
}

function soundFxUpdateUi() {
  soundFxSyncTrackState();
  soundFxUpdateButtonState();
  var preset = SOUND_FX_PRESETS[soundFxSelection] || SOUND_FX_PRESETS.original;
  document.querySelectorAll('.sound-fx-option').forEach(function (option) {
    var active = option.getAttribute('data-sound-fx') === soundFxSelection;
    option.classList.toggle('active', active);
    option.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  var slider = document.getElementById('sound-fx-intensity');
  if (slider && Number(slider.value) !== soundFxIntensity) slider.value = soundFxIntensity;
  var intensityValue = document.getElementById('sound-fx-intensity-value');
  if (intensityValue) intensityValue.textContent = soundFxIntensity + '%';
  var info = soundFxStatusInfo();
  var headStatus = document.getElementById('sound-fx-head-status');
  if (headStatus) headStatus.textContent = info.head;
  var analysisState = document.getElementById('sound-fx-analysis-state');
  if (analysisState) analysisState.textContent = info.state;
  var analysisNote = document.getElementById('sound-fx-analysis-note');
  if (analysisNote) analysisNote.textContent = info.note;
  var disabled = soundFxSelection === 'original';
  var intensityRow = document.getElementById('sound-fx-intensity-row');
  if (intensityRow) intensityRow.classList.toggle('disabled', disabled);
  var hasProfile = soundFxTrack.samples > 0;
  soundFxUpdateMeter('sound-fx-meter-bass', hasProfile ? soundFxTrack.bass : 0, 0.10, 0.55);
  soundFxUpdateMeter('sound-fx-meter-vocal', hasProfile ? soundFxTrack.vocal : 0, 0.12, 0.50);
  soundFxUpdateMeter('sound-fx-meter-high', hasProfile ? soundFxTrack.high : 0, 0.05, 0.40);
  soundFxUpdateMeter('sound-fx-meter-dynamic', hasProfile ? soundFxTrack.dynamics : 0, 0.05, 0.85);
  var button = document.getElementById('sound-fx-btn');
  if (button) button.title = '音效: ' + preset.name;
}

function soundFxClosePanel() {
  var wrap = document.getElementById('sound-fx-control');
  var wasOpen = !!(wrap && wrap.classList.contains('open'));
  if (wrap) wrap.classList.remove('open');
  var button = document.getElementById('sound-fx-btn');
  if (button) button.setAttribute('aria-expanded', 'false');
  if (!wasOpen) return;
  soundFxUpdateAnalysisLoop();
  soundFxSaveProfileCache();
}

function soundFxTogglePanel(event) {
  if (event) event.stopPropagation();
  var wrap = document.getElementById('sound-fx-control');
  if (!wrap) return;
  var open = !wrap.classList.contains('open');
  if (open) {
    var quality = document.getElementById('quality-control');
    if (quality) quality.classList.remove('open');
    if (typeof closeVolumePanel === 'function') {
      try { closeVolumePanel(false); } catch (e) { }
    }
  }
  wrap.classList.toggle('open', open);
  var button = document.getElementById('sound-fx-btn');
  if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
  soundFxUpdateUi();
  soundFxUpdateAnalysisLoop();
  if (!open) soundFxSaveProfileCache();
}

function soundFxSetPreset(id, options) {
  options = options || {};
  soundFxSelection = soundFxNormalizeId(id);
  try { localStorage.setItem(SOUND_FX_STORE_KEY, soundFxSelection); } catch (e) { }
  soundFxApplyActiveParams();
  soundFxUpdateUi();
  soundFxUpdateAnalysisLoop();
  if (options.toast !== false && typeof showToast === 'function') {
    var preset = SOUND_FX_PRESETS[soundFxSelection] || SOUND_FX_PRESETS.original;
    showToast('音效: ' + preset.name);
  }
}

function soundFxSetIntensity(value, options) {
  options = options || {};
  soundFxIntensity = Math.round(soundFxClamp(soundFxNumber(value, soundFxIntensity), 0, 100));
  try { localStorage.setItem(SOUND_FX_INTENSITY_STORE_KEY, String(soundFxIntensity)); } catch (e) { }
  soundFxApplyActiveParams();
  soundFxUpdateUi();
  if (options.toast && typeof showToast === 'function') showToast('音效强度 ' + soundFxIntensity + '%');
}

function soundFxFlushProfileCache() {
  if (soundFxTrack && soundFxTrack.key && soundFxTrack.samples > 0) {
    soundFxProfileCache[soundFxTrack.key] = {
      bass: soundFxTrack.bass,
      vocal: soundFxTrack.vocal,
      high: soundFxTrack.high,
      energy: soundFxTrack.energy,
      dynamics: soundFxTrack.dynamics,
      samples: soundFxTrack.samples,
      updatedAt: soundFxTrack.updatedAt
    };
  }
  soundFxSaveProfileCache();
}

function bindSoundFxControls() {
  var wrap = document.getElementById('sound-fx-control');
  var slider = document.getElementById('sound-fx-intensity');
  if (slider && !slider._soundFxBound) {
    slider._soundFxBound = true;
    slider.addEventListener('input', function () {
      soundFxSetIntensity(slider.value, { toast: false });
    });
    slider.addEventListener('change', function () {
      if (typeof showToast === 'function') showToast('音效强度 ' + soundFxIntensity + '%');
    });
  }
  if (!window._soundFxGlobalBound) {
    window._soundFxGlobalBound = true;
    document.addEventListener('click', function (event) {
      if (wrap && !wrap.contains(event.target)) soundFxClosePanel();
    }, true);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') soundFxClosePanel();
    });
    window.addEventListener('beforeunload', soundFxFlushProfileCache);
  }
  ['quality-control', 'volume-control'].forEach(function (id) {
    var sibling = document.getElementById(id);
    if (sibling && !sibling._soundFxCloseBound) {
      sibling._soundFxCloseBound = true;
      sibling.addEventListener('mouseenter', function () {
        if (soundFxPanelIsOpen()) soundFxClosePanel();
      });
    }
  });
  soundFxRenderOptions();
  soundFxUpdateUi();
  soundFxUpdateAnalysisLoop();
}

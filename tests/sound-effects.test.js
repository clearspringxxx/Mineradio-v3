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

function loadSoundFxContext() {
  const storage = {};
  const context = vm.createContext({
    console,
    Math,
    JSON,
    Date,
    Number,
    String,
    Object,
    Array,
    Uint8Array,
    isFinite,
    setInterval: () => 1,
    clearInterval() {},
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: key => Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null,
      setItem: (key, value) => { storage[key] = String(value); },
    },
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
    },
    window: {
      addEventListener() {},
    },
    audio: null,
    audioCtx: null,
    analyser: null,
    source: null,
    gainNode: null,
    playQueue: [],
    currentIdx: -1,
  });
  vm.runInContext(read('public/js/modules/05-playback/08a-sound-effects.js'), context, {
    filename: '08a-sound-effects.js',
  });
  return { context, storage };
}

function param(initial) {
  return {
    value: initial,
    cancelScheduledValues() {},
    setTargetAtTime(value) { this.value = value; },
    setValueAtTime(value) { this.value = value; },
  };
}

function node(kind) {
  return {
    kind,
    connections: [],
    connect(target) {
      this.connections.push(target);
      return target;
    },
    disconnect() {
      this.connections = [];
    },
  };
}

function createFakeAudioContext() {
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    state: 'running',
    createGain() {
      return Object.assign(node('gain'), { gain: param(1) });
    },
    createBiquadFilter() {
      return Object.assign(node('biquad'), {
        type: '',
        frequency: param(350),
        Q: param(1),
        gain: param(0),
      });
    },
    createDynamicsCompressor() {
      return Object.assign(node('compressor'), {
        threshold: param(0),
        knee: param(0),
        ratio: param(1),
        attack: param(0.006),
        release: param(0.18),
      });
    },
    createStereoPanner() {
      return Object.assign(node('panner'), { pan: param(0) });
    },
    createDelay() {
      return Object.assign(node('delay'), { delayTime: param(0.22) });
    },
    createOscillator() {
      return Object.assign(node('oscillator'), {
        type: '',
        frequency: param(0.1),
        started: false,
        stopped: false,
        start() { this.started = true; },
        stop() { this.stopped = true; },
      });
    },
    createConvolver() {
      return Object.assign(node('convolver'), { normalize: false, buffer: null });
    },
    createBuffer(channels, length) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: index => data[index] };
    },
  };
  return ctx;
}

test('sound effect menu lists the V1 offline presets', () => {
  const { context } = loadSoundFxContext();
  assert.deepEqual(Array.from(context.SOUND_FX_ORDER), [
    'original',
    'smart',
    'surround8d',
    'surround360',
    'bass',
    'rock',
    'vocal',
    'hires',
  ]);
  assert.equal(context.SOUND_FX_PRESETS.smart.name, '智能音效');
  assert.equal(context.SOUND_FX_PRESETS.surround8d.name, '8D环绕');
  assert.equal(context.SOUND_FX_PRESETS.surround360.name, '360°环绕');
  assert.equal(context.SOUND_FX_PRESETS.bass.name, '超重低音');
  assert.equal(context.SOUND_FX_PRESETS.rock.name, '摇滚经典');
  assert.equal(context.SOUND_FX_PRESETS.vocal.name, '清澈人声');
  assert.equal(context.SOUND_FX_PRESETS.hires.name, '高解析人声');
  assert.equal(context.soundFxNormalizeId('8d'), 'surround8d');
  assert.equal(context.soundFxNormalizeId('360'), 'surround360');
  assert.equal(context.soundFxNormalizeId('unknown'), 'original');
});

test('original bypass keeps every DSP stage transparent', () => {
  const { context } = loadSoundFxContext();
  const params = context.soundFxBuildParameters('original', { bass: 0.8, vocal: 0.1, high: 0.1 }, 1);
  assert.equal(params.lowShelfGain, 0);
  assert.equal(params.midGain, 0);
  assert.equal(params.presenceGain, 0);
  assert.equal(params.highShelfGain, 0);
  assert.equal(params.compressorThreshold, 0);
  assert.equal(params.compressorRatio, 1);
  assert.equal(params.panDepth, 0);
  assert.equal(params.delayWet, 0);
  assert.equal(params.delayFeedback, 0);
  assert.equal(params.reverbWet, 0);
  assert.equal(params.outputGain, 1);
});

test('fixed presets map to distinct local DSP parameters', () => {
  const { context } = loadSoundFxContext();
  const bass = context.soundFxBuildParameters('bass', {}, 1);
  const surround8d = context.soundFxBuildParameters('surround8d', {}, 1);
  const surround360 = context.soundFxBuildParameters('surround360', {}, 1);
  const rock = context.soundFxBuildParameters('rock', {}, 1);
  const vocal = context.soundFxBuildParameters('vocal', {}, 1);
  const hires = context.soundFxBuildParameters('hires', {}, 1);

  assert.ok(bass.lowShelfGain >= 7);
  assert.ok(bass.compressorRatio > 3);
  assert.ok(bass.outputGain < 0.85);
  assert.ok(surround8d.panDepth > 0.85);
  assert.ok(surround8d.delayWet > 0.18);
  assert.ok(surround360.reverbWet > 0.2);
  assert.ok(surround360.panDepth > 0.5);
  assert.ok(rock.lowShelfGain > 3 && rock.highShelfGain > 3);
  assert.ok(vocal.highpassFreq >= 90);
  assert.ok(vocal.presenceGain > 3.5);
  assert.ok(vocal.lowShelfGain < 0);
  assert.ok(hires.highShelfGain > 4.5);
  assert.ok(hires.presenceGain > 2.5);
});

test('intensity scales boosts and spatial wetness', () => {
  const { context } = loadSoundFxContext();
  const full = context.soundFxBuildParameters('bass', {}, 1);
  const half = context.soundFxBuildParameters('bass', {}, 0.5);
  const zero = context.soundFxBuildParameters('bass', {}, 0);
  assert.ok(Math.abs(half.lowShelfGain - full.lowShelfGain * 0.5) < 0.0001);
  assert.ok(Math.abs((half.compressorRatio - 1) - (full.compressorRatio - 1) * 0.5) < 0.0001);
  assert.equal(zero.lowShelfGain, 0);
  assert.equal(zero.compressorRatio, 1);
  assert.equal(zero.outputGain, 1);
});

test('smart preset responds to local spectral and dynamic analysis', () => {
  const { context } = loadSoundFxContext();
  const bassLight = context.soundFxBuildParameters('smart', {
    bass: 0.12, vocal: 0.30, high: 0.30, energy: 0.42, dynamics: 0.35,
  }, 1);
  const bassHeavy = context.soundFxBuildParameters('smart', {
    bass: 0.55, vocal: 0.30, high: 0.30, energy: 0.42, dynamics: 0.35,
  }, 1);
  const highLight = context.soundFxBuildParameters('smart', {
    bass: 0.32, vocal: 0.30, high: 0.06, energy: 0.42, dynamics: 0.35,
  }, 1);
  const highHeavy = context.soundFxBuildParameters('smart', {
    bass: 0.32, vocal: 0.30, high: 0.36, energy: 0.42, dynamics: 0.35,
  }, 1);
  const dynamic = context.soundFxBuildParameters('smart', {
    bass: 0.32, vocal: 0.30, high: 0.18, energy: 0.42, dynamics: 0.85,
  }, 1);
  const steady = context.soundFxBuildParameters('smart', {
    bass: 0.32, vocal: 0.30, high: 0.18, energy: 0.42, dynamics: 0.15,
  }, 1);
  assert.ok(bassLight.lowShelfGain > bassHeavy.lowShelfGain);
  assert.ok(highLight.highShelfGain > highHeavy.highShelfGain);
  assert.ok(dynamic.compressorRatio > steady.compressorRatio);
  assert.ok(dynamic.compressorThreshold < steady.compressorThreshold);
});

test('audio chain inserts local filters, compressor, spatial delay, and reverb', () => {
  const { context } = loadSoundFxContext();
  const ctx = createFakeAudioContext();
  const chain = context.soundFxCreateChain(ctx);
  assert.ok(chain);
  assert.ok(chain.input.connections.includes(chain.lowShelf));
  assert.ok(chain.lowShelf.connections.includes(chain.midPeak));
  assert.ok(chain.midPeak.connections.includes(chain.presence));
  assert.ok(chain.presence.connections.includes(chain.highShelf));
  assert.ok(chain.highShelf.connections.includes(chain.highpass));
  assert.ok(chain.highpass.connections.includes(chain.compressor));
  assert.ok(chain.compressor.connections.includes(chain.panner));
  assert.ok(chain.panner.connections.includes(chain.output));
  assert.ok(chain.panner.connections.includes(chain.delaySend));
  assert.ok(chain.delaySend.connections.includes(chain.delayNode));
  assert.ok(chain.delayNode.connections.includes(chain.delayWet));
  assert.ok(chain.delayWet.connections.includes(chain.output));
  assert.ok(chain.delayNode.connections.includes(chain.delayFeedback));
  assert.ok(chain.delayFeedback.connections.includes(chain.delayNode));
  assert.ok(chain.panner.connections.includes(chain.reverbSend));
  assert.ok(chain.lfo.started);
  assert.ok(chain.lfo.connections.includes(chain.lfoDepth));
  assert.ok(chain.lfoDepth.connections.includes(chain.panner.pan));

  context.soundFxApplyParamsToChain(chain, context.soundFxBuildParameters('surround360', {}, 1));
  assert.ok(chain.reverbConvolver);
  assert.ok(chain.reverbConvolver.buffer);
  assert.ok(chain.lfoDepth.gain.value > 0.5);
  assert.ok(chain.delayWet.gain.value > 0.15);
  assert.ok(chain.delayFeedback.gain.value > 0.2);
  assert.ok(chain.reverbWet.gain.value > 0.2);
  assert.ok(chain.output.gain.value < 0.9);

  context.soundFxApplyParamsToChain(chain, context.soundFxBuildParameters('original', {}, 1));
  assert.equal(chain.lowShelf.gain.value, 0);
  assert.equal(chain.compressor.ratio.value, 1);
  assert.equal(chain.lfoDepth.gain.value, 0);
  assert.equal(chain.delaySend.gain.value, 0);
  assert.equal(chain.delayWet.gain.value, 0);
  assert.equal(chain.reverbSend.gain.value, 0);
  assert.equal(chain.reverbWet.gain.value, 0);
  assert.equal(chain.output.gain.value, 1);

  context.soundFxDisposeChain(chain);
  assert.equal(chain.lfo.stopped, true);
});

test('main playback graph routes analyser through the local sound effect chain', () => {
  const { context } = loadSoundFxContext();
  const ctx = createFakeAudioContext();
  const analyserNode = node('analyser');
  const gainNode = node('gain');
  analyserNode.connect(gainNode);
  const chain = context.soundFxAttachGraph(ctx, analyserNode, gainNode);
  assert.ok(chain);
  assert.ok(analyserNode.connections.includes(chain.input));
  assert.equal(analyserNode.connections.includes(gainNode), false);
  assert.ok(chain.output.connections.includes(gainNode));
  context.soundFxDetachGraph();
  assert.equal(chain.output.connections.length, 0);
  context.soundFxDisposeActiveChain();
  assert.equal(context.soundFxActiveChain, null);
});

test('local analysis samples the analyser and stores a per-track profile', () => {
  const { context, storage } = loadSoundFxContext();
  const frequency = new Uint8Array(1024);
  const time = new Uint8Array(2048);
  for (let i = 0; i < frequency.length; i++) {
    const hz = i * 24000 / frequency.length;
    frequency[i] = hz >= 30 && hz < 180 ? 230 : 36;
  }
  for (let i = 0; i < time.length; i++) {
    time[i] = 128 + Math.round(Math.sin(i * 0.08) * 64);
  }
  context.audio = { paused: false, ended: false };
  context.audioCtx = { state: 'running', sampleRate: 48000 };
  context.analyser = {
    frequencyBinCount: frequency.length,
    fftSize: time.length,
    getByteFrequencyData(target) { target.set(frequency); },
    getByteTimeDomainData(target) { target.set(time); },
  };
  context.playQueue = [{ id: 'song-1', provider: 'netease', name: 'Test', artist: 'Artist' }];
  context.currentIdx = 0;
  context.queueItemKey = song => 'song:' + song.id;
  context.soundFxSetPreset('smart', { toast: false });
  context.soundFxAnalysisTick();
  context.soundFxAnalysisTick();
  assert.equal(context.soundFxTrack.key, 'song:song-1');
  assert.ok(context.soundFxTrack.samples >= 2);
  assert.ok(context.soundFxTrack.bass > 0.35);
  assert.ok(storage['mineradio-sound-fx-profiles']);
  const stored = JSON.parse(storage['mineradio-sound-fx-profiles']);
  assert.ok(stored['song:song-1']);
  assert.ok(stored['song:song-1'].bass > 0.35);
});

test('sound effect UI and playback wiring are registered', () => {
  const loader = read('public/js/index-loader.js');
  const html = read('public/index.html');
  const graph = read('public/js/modules/05-playback/08-audio-graph-controls.js');
  const bindings = read('public/js/modules/10-shell/05-startup-bindings.js');
  const css = read('public/css/index.css');
  const overlay = read('public/js/modules/10-shell/04-desktop-overlay-fullscreen.js');

  assert.match(loader, /05-playback\/08a-sound-effects\.js/);
  assert.match(html, /id="sound-fx-control"/);
  assert.match(html, /id="sound-fx-option-list"/);
  assert.match(html, /id="sound-fx-intensity"/);
  assert.match(graph, /soundFxAttachGraph\(audioCtx, analyser, gainNode\)/);
  assert.match(graph, /soundFxDisposeActiveChain\(\)/);
  assert.match(bindings, /bindSoundFxControls\(\)/);
  assert.match(css, /\.sound-fx-popover/);
  assert.match(overlay, /\.sound-fx-popover/);
  assert.doesNotMatch(read('public/js/modules/05-playback/08a-sound-effects.js'), /\bfetch\(|XMLHttpRequest|WebSocket/);
});

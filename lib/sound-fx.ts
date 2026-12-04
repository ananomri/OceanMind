/**
 * Procedural Web Audio API ocean ambience and aquatic UI sound effects.
 * Zero external audio assets required; all browser calls are SSR-guarded.
 */

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;

interface WaveNodes {
  source: AudioBufferSourceNode;
  lfo: OscillatorNode;
  masterGain: GainNode;
}

let activeWaves: WaveNodes | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
}

export function getSfxEnabled(): boolean {
  return sfxEnabled;
}

/**
 * Subtle water-droplet click for buttons and navigation.
 */
export function playWaterDrop(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(360, now + 0.065);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

/**
 * Deep underwater sonar ping when DocAgent starts analyzing.
 */
export function playSonarPing(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(528, now);
  osc.frequency.exponentialRampToValueAtTime(495, now + 0.35);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}

/**
 * Gentle ascending coastal chime for completed analysis or saved session.
 */
export function playOceanSuccess(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99];
  const base = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const start = base + idx * 0.07;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  });
}

/**
 * Crisp two-note bubble chime for CSV/Markdown export or accepting a correction.
 */
export function playBubbleChime(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const base = ctx.currentTime;
  [660, 880].forEach((freq, idx) => {
    const start = base + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.05, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  });
}

/**
 * Soft low tone for errors or rejecting a change.
 */
export function playSoftAlert(): void {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(165, now + 0.14);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

/**
 * Starts or stops continuous synthesized ocean surf ambience (WCAG 1.4.2 user-controlled).
 */
export function setOceanWavesPlaying(shouldPlay: boolean): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (!shouldPlay) {
    if (activeWaves) {
      const { source, lfo, masterGain } = activeWaves;
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        try {
          source.stop();
          lfo.stop();
        } catch {
          // Ignore already stopped nodes
        }
      }, 380);
      activeWaves = null;
    }
    return false;
  }

  if (activeWaves) return true;

  // Generate 4 seconds of soft brown-like ocean noise
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.025 * white) / 1.025;
    data[i] = lastOut * 2.8;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 340;
  filter.Q.value = 0.7;

  const swellGain = ctx.createGain();
  swellGain.gain.value = 0.55;

  const masterGain = ctx.createGain();
  const now = ctx.currentTime;
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.14, now + 0.8);

  // Slow LFO (~9s wave cycle) modulates both filter brightness and volume swell
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 0.11;

  const filterDepth = ctx.createGain();
  filterDepth.gain.value = 240;

  const ampDepth = ctx.createGain();
  ampDepth.gain.value = 0.25;

  lfo.connect(filterDepth);
  filterDepth.connect(filter.frequency);

  lfo.connect(ampDepth);
  ampDepth.connect(swellGain.gain);

  source.connect(filter);
  filter.connect(swellGain);
  swellGain.connect(masterGain);
  masterGain.connect(ctx.destination);

  source.start(now);
  lfo.start(now);

  activeWaves = { source, lfo, masterGain };
  return true;
}

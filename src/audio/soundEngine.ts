import type { AmbienceProfile, FireIntensity, WorldSettings } from '../types/world';
import { getTrackById, type RadioTrack, type SynthInstrumentVoice } from './radioCatalog';

/**
 * Pure Web Audio API procedural soundscape + hybrid Christmas Radio engine.
 * - Never autoplays before explicit user interaction (unlockAndStart called on gesture).
 * - Manages ONE unified `musicGain` bus (procedural synth) + ONE shared `HTMLAudioElement` (local MP3 files)
 *   so tracks never duplicate or overlap, while fireplace/wind/snowfall ambience stays independent.
 */
class ChristmasSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private snowGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicDelay: DelayNode | null = null;
  private brushNoiseBuffer: AudioBuffer | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private audioFadeTimer: number | null = null;
  private lastPlayError: string | null = null;

  private isInitialized = false;
  private isMuted = false;
  private isTabPaused = false;
  private crackleTimer: number | null = null;
  private musicTimer: number | null = null;

  private currentSettings: WorldSettings | null = null;
  private currentFireIntensity: FireIntensity = 'cozy';
  private ambienceProfile: AmbienceProfile = 'default';

  private activeTrack: RadioTrack = getTrackById('wd-snowman');
  private radioPlaying = true;
  private externalEmbedActive = false;
  private repeatTrack = false;
  private stepIdx = 0;
  private trackElapsedSec = 0;
  private lastTickMs = 0;
  private trackEndNotified = false;
  private trackEndedCb: (() => void) | null = null;

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audioEl) return this.audioEl;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.addEventListener('ended', () => {
      if (this.activeTrack.kind !== 'audio') return;
      if (this.repeatTrack) {
        audio.currentTime = 0;
        void audio.play().catch(() => {});
        return;
      }
      if (!this.trackEndNotified && this.trackEndedCb) {
        this.trackEndNotified = true;
        this.trackEndedCb();
      }
    });
    audio.addEventListener('error', () => {
      if (this.activeTrack.kind === 'audio') {
        console.warn('[Radio] Unable to load audio file:', this.activeTrack.audioSrc);
      }
    });
    this.audioEl = audio;
    return audio;
  }

  private getProfileMultipliers(): { fire: number; wind: number; music: number } {
    if (this.ambienceProfile === 'lakeside') {
      return { fire: 0.55, wind: 0.42, music: 0.84 };
    }
    if (this.ambienceProfile === 'firepit') {
      return { fire: 1.28, wind: 0.48, music: 0.92 };
    }
    return { fire: 1, wind: 1, music: 1 };
  }

  public setAmbienceProfile(profile: AmbienceProfile): void {
    if (this.ambienceProfile === profile) return;
    this.ambienceProfile = profile;
    if (this.currentSettings) {
      this.applySettings(this.currentSettings, this.currentFireIntensity);
    }
  }

  public getAmbienceProfile(): AmbienceProfile {
    return this.ambienceProfile;
  }

  private getDesiredAudioVolume(): number {
    if (!this.currentSettings) return 0;
    if (this.isMuted || this.isTabPaused) return 0;
    if (!this.currentSettings.musicEnabled || !this.radioPlaying || this.externalEmbedActive) return 0;
    if (this.activeTrack.kind !== 'audio') return 0;
    const { music } = this.getProfileMultipliers();
    return Math.max(
      0,
      Math.min(1, this.currentSettings.masterVolume * this.currentSettings.musicVolume * music),
    );
  }

  private syncAudioElement(softFadeIn = false): void {
    const audio = this.ensureAudioElement();
    if (!audio) return;

    const isAudioTrack = this.activeTrack.kind === 'audio' && Boolean(this.activeTrack.audioSrc);
    if (!isAudioTrack) {
      if (!audio.paused) {
        audio.pause();
      }
      audio.volume = 0;
      return;
    }

    const desiredSrc = this.activeTrack.audioSrc!;
    if (audio.getAttribute('src') !== desiredSrc) {
      audio.setAttribute('src', desiredSrc);
      audio.currentTime = 0;
      audio.load();
    }

    audio.muted = this.isMuted;
    const targetVol = this.getDesiredAudioVolume();
    const shouldPlay =
      this.isInitialized &&
      !this.isTabPaused &&
      Boolean(this.currentSettings?.musicEnabled) &&
      this.radioPlaying &&
      !this.externalEmbedActive;

    if (this.audioFadeTimer !== null) {
      window.clearInterval(this.audioFadeTimer);
      this.audioFadeTimer = null;
    }

    if (!shouldPlay) {
      if (!audio.paused) {
        audio.pause();
      }
      audio.volume = targetVol;
      return;
    }

    if (softFadeIn && !this.isMuted && targetVol > 0.02) {
      audio.volume = 0.02;
      let step = 0;
      const steps = 8;
      this.audioFadeTimer = window.setInterval(() => {
        step += 1;
        const nextVol = this.getDesiredAudioVolume();
        if (!this.audioEl || nextVol <= 0.001) {
          if (this.audioEl) this.audioEl.volume = 0;
          if (this.audioFadeTimer !== null) window.clearInterval(this.audioFadeTimer);
          this.audioFadeTimer = null;
          return;
        }
        this.audioEl.volume = Math.min(nextVol, nextVol * (step / steps));
        if (step >= steps) {
          if (this.audioFadeTimer !== null) window.clearInterval(this.audioFadeTimer);
          this.audioFadeTimer = null;
        }
      }, 28);
    } else {
      audio.volume = targetVol;
    }

    if (audio.paused) {
      void audio
        .play()
        .then(() => {
          this.lastPlayError = null;
        })
        .catch((err) => {
          this.lastPlayError = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.isInitialized && this.ctx) {
      this.setupGraph(this.ctx);
      this.isInitialized = true;
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, color: 'brown' | 'pink' | 'white'): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (color === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (color === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
        data[i] *= 2.6;
      }
      return buffer;
    }

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private setupGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(ctx.destination);

    // 1. Fireplace warm rumble + crackle bus
    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = 0;
    this.fireGain.connect(this.masterGain);

    const brownNoise = ctx.createBufferSource();
    brownNoise.buffer = this.createNoiseBuffer(ctx, 4, 'brown');
    brownNoise.loop = true;

    const fireLowpass = ctx.createBiquadFilter();
    fireLowpass.type = 'lowpass';
    fireLowpass.frequency.value = 260;

    const fireRumbleGain = ctx.createGain();
    fireRumbleGain.gain.value = 0.42;

    brownNoise.connect(fireLowpass);
    fireLowpass.connect(fireRumbleGain);
    fireRumbleGain.connect(this.fireGain);
    brownNoise.start();

    // 2. Winter wind gentle filtered pink noise with LFO sway
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windGain.connect(this.masterGain);

    const windNoise = ctx.createBufferSource();
    windNoise.buffer = this.createNoiseBuffer(ctx, 5, 'pink');
    windNoise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 135;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    windNoise.connect(windFilter);
    windFilter.connect(this.windGain);
    windNoise.start();

    // 3. Soft snow shimmer ambience
    this.snowGain = ctx.createGain();
    this.snowGain.gain.value = 0;
    this.snowGain.connect(this.masterGain);

    const snowNoise = ctx.createBufferSource();
    snowNoise.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
    snowNoise.loop = true;

    const snowFilter = ctx.createBiquadFilter();
    snowFilter.type = 'highpass';
    snowFilter.frequency.value = 2400;

    const snowSoft = ctx.createGain();
    snowSoft.gain.value = 0.14;
    snowNoise.connect(snowFilter);
    snowFilter.connect(snowSoft);
    snowSoft.connect(this.snowGain);
    snowNoise.start();

    // 4. Unified Christmas Radio / Winter Music bus (soft warm low-pass + echo)
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0;

    const musicToneFilter = ctx.createBiquadFilter();
    musicToneFilter.type = 'lowpass';
    musicToneFilter.frequency.value = 2850;
    musicToneFilter.connect(this.masterGain);
    this.musicGain.connect(musicToneFilter);

    this.musicDelay = ctx.createDelay(1.0);
    this.musicDelay.delayTime.value = 0.34;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.24;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1650;

    this.musicDelay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(this.musicDelay);
    delayFilter.connect(this.musicGain);

    // Reusable short brush noise buffer for subtle lo-fi percussion
    this.brushNoiseBuffer = this.createNoiseBuffer(ctx, 0.12, 'pink');

    this.startCrackleLoop();
    this.scheduleNextMusicStep(350);
  }

  private startCrackleLoop(): void {
    if (this.crackleTimer !== null) return;
    const scheduleNext = () => {
      this.crackleTimer = window.setTimeout(() => {
        this.triggerCrackle();
        scheduleNext();
      }, 80 + Math.random() * 260);
    };
    scheduleNext();
  }

  private triggerCrackle(): void {
    if (!this.ctx || !this.fireGain || this.isTabPaused || this.isMuted) return;
    if (!this.currentSettings?.ambientEnabled || this.currentSettings.fireplaceVolume <= 0.01) return;

    const now = this.ctx.currentTime;
    const duration = 0.012 + Math.random() * 0.025;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp((-i / bufferSize) * 4.5);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100 + Math.random() * 2600;
    bp.Q.value = 1.4;

    const popGain = this.ctx.createGain();
    const fireMul =
      this.currentFireIntensity === 'roaring'
        ? 0.45
        : this.currentFireIntensity === 'cozy'
          ? 0.28
          : 0.12;
    popGain.gain.setValueAtTime(fireMul * (0.4 + Math.random() * 0.8), now);

    src.connect(bp);
    bp.connect(popGain);
    popGain.connect(this.fireGain);
    src.start(now);
  }

  private isBuiltInMusicActive(): boolean {
    if (!this.ctx || !this.musicGain || this.isTabPaused || this.isMuted) return false;
    if (!this.currentSettings?.musicEnabled || this.currentSettings.musicVolume <= 0.01) return false;
    if (!this.radioPlaying || this.externalEmbedActive) return false;
    return this.activeTrack.kind === 'synth';
  }

  private scheduleNextMusicStep(delayMs: number): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicTimer = window.setTimeout(() => {
      this.runMusicStep();
    }, delayMs);
  }

  private runMusicStep(): void {
    const nowMs = Date.now();
    const deltaSec = this.lastTickMs > 0 ? Math.min(2.5, (nowMs - this.lastTickMs) / 1000) : 0;
    this.lastTickMs = nowMs;

    const profile = this.activeTrack.synthProfile;
    if (!profile || !this.isBuiltInMusicActive()) {
      this.scheduleNextMusicStep(450);
      return;
    }

    this.trackElapsedSec += deltaSec;
    if (this.trackElapsedSec >= this.activeTrack.durationSec) {
      if (this.repeatTrack) {
        this.trackElapsedSec = 0;
        this.stepIdx = 0;
      } else if (!this.trackEndNotified && this.trackEndedCb) {
        this.trackEndNotified = true;
        this.trackEndedCb();
        this.scheduleNextMusicStep(450);
        return;
      }
    }

    const step = profile.steps[this.stepIdx % profile.steps.length];
    const currentStepIdx = this.stepIdx;
    this.stepIdx += 1;

    const beatSec = 60 / profile.bpm;
    const durBeats = step.durBeats ?? 1;
    const swingOffset =
      profile.swing && currentStepIdx % 2 === 1 ? profile.swing * beatSec : 0;
    const noteSec = Math.max(0.28, durBeats * beatSec + swingOffset);

    // Trigger melody, warm chord pad, bass note & gentle lo-fi beat if present
    if (step.melodyHz) {
      this.playVoice(step.melodyHz, profile.voice, 0.11 * (step.velocity ?? 1), noteSec * 1.45);
    }
    if (step.chordHz && step.chordHz.length > 0) {
      step.chordHz.forEach((hz, idx) => {
        this.playVoice(hz, profile.voice === 'lofi' ? 'rhodes' : 'piano', 0.028, noteSec * 2.1, idx * 0.022);
      });
    }
    if (step.bassHz) {
      this.playWarmBass(step.bassHz, noteSec * 2.2);
    }
    if (step.softBeat && profile.voice === 'lofi') {
      this.playLofiBrush(currentStepIdx % 4 === 0);
    }

    this.scheduleNextMusicStep(Math.round(noteSec * 1000));
  }

  private playVoice(
    freq: number,
    voice: SynthInstrumentVoice,
    peak: number,
    length: number,
    startOffset = 0,
  ): void {
    if (!this.ctx || !this.musicGain || !this.musicDelay) return;
    const now = this.ctx.currentTime + startOffset;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    if (voice === 'celesta') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.value = 0.14;
    } else if (voice === 'rhodes' || voice === 'lofi') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.002, now);
      overGain.gain.value = 0.09;
    } else if (voice === 'acoustic' || voice === 'harp') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.value = 0.12;
    } else {
      // piano
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.value = 0.18;
    }

    osc.frequency.setValueAtTime(freq, now);
    const attack = voice === 'harp' ? 0.015 : voice === 'piano' ? 0.02 : 0.035;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.35, length));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);

    env.connect(this.musicGain);
    env.connect(this.musicDelay);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + length + 0.08);
    overtone.stop(now + length + 0.08);
  }

  private playWarmBass(freq: number, length: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.5, length));
    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + length + 0.08);
  }

  private playLofiBrush(withKick: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    if (withKick) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(92, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      kGain.gain.setValueAtTime(0.0001, now);
      kGain.gain.linearRampToValueAtTime(0.075, now + 0.01);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      kick.connect(kGain);
      kGain.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.2);
    }

    if (this.brushNoiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.brushNoiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 3200;
      hp.Q.value = 0.9;
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.022, now);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(hp);
      hp.connect(bGain);
      bGain.connect(this.musicGain);
      src.start(now);
    }
  }

  public unlockAndStart(settings: WorldSettings, fireIntensity: FireIntensity): void {
    this.currentSettings = settings;
    this.currentFireIntensity = fireIntensity;
    this.ensureContext();
    this.ensureAudioElement();
    this.applySettings(settings, fireIntensity);
    this.syncAudioElement(true);
  }

  public applySettings(settings: WorldSettings, fireIntensity: FireIntensity): void {
    this.currentSettings = settings;
    this.currentFireIntensity = fireIntensity;
    this.syncAudioElement(false);
    if (!this.ctx || !this.isInitialized) return;

    const now = this.ctx.currentTime;
    const active = !this.isMuted && !this.isTabPaused;

    const masterTarget = active ? settings.masterVolume : 0;
    this.masterGain?.gain.setTargetAtTime(masterTarget, now, 0.12);

    const { fire: fireMul, wind: windMul, music: musicMul } = this.getProfileMultipliers();
    const fireScale =
      fireIntensity === 'roaring' ? 1.2 : fireIntensity === 'cozy' ? 0.85 : 0.4;
    const fireTarget = settings.ambientEnabled
      ? settings.fireplaceVolume * 0.55 * fireScale * fireMul
      : 0;
    this.fireGain?.gain.setTargetAtTime(fireTarget, now, 0.2);

    const windTarget = settings.ambientEnabled ? settings.windVolume * 0.35 * windMul : 0;
    this.windGain?.gain.setTargetAtTime(windTarget, now, 0.25);

    const snowTarget =
      settings.ambientEnabled && settings.snowEnabled && settings.snowIntensity !== 'off'
        ? settings.snowVolume * 0.22
        : 0;
    this.snowGain?.gain.setTargetAtTime(snowTarget, now, 0.2);

    const musicActive =
      settings.musicEnabled && this.radioPlaying && !this.externalEmbedActive && this.activeTrack.kind === 'synth';
    const musicTarget = musicActive ? settings.musicVolume * 0.78 * musicMul : 0;
    this.musicGain?.gain.setTargetAtTime(musicTarget, now, 0.22);
  }

  public setRadioTrack(trackId: string, resetProgress = true): void {
    const next = getTrackById(trackId);
    const trackChanged = next.id !== this.activeTrack.id;
    this.activeTrack = next;
    this.externalEmbedActive = false;

    if (resetProgress || trackChanged) {
      this.stepIdx = 0;
      this.trackElapsedSec = 0;
      this.lastTickMs = Date.now();
      this.trackEndNotified = false;
      if (this.audioEl && trackChanged) {
        this.audioEl.currentTime = 0;
      }
    }

    if (this.ctx && this.musicGain && this.currentSettings) {
      const now = this.ctx.currentTime;
      // Gentle cross-fade dip when switching tracks so volume never spikes
      this.musicGain.gain.setTargetAtTime(0.001, now, 0.06);
      window.setTimeout(() => {
        if (this.currentSettings) {
          this.applySettings(this.currentSettings, this.currentFireIntensity);
        }
      }, 140);
    }

    this.syncAudioElement(true);

    if (next.kind === 'synth' && this.radioPlaying && !this.externalEmbedActive) {
      this.scheduleNextMusicStep(180);
    }
  }

  public setRadioPlaying(playing: boolean): void {
    this.radioPlaying = playing;
    this.lastTickMs = Date.now();
    if (this.currentSettings) {
      this.applySettings(this.currentSettings, this.currentFireIntensity);
    }
    this.syncAudioElement(playing);
    if (playing && this.activeTrack.kind === 'synth' && !this.externalEmbedActive) {
      this.scheduleNextMusicStep(120);
    }
  }

  public setExternalEmbedActive(active: boolean): void {
    this.externalEmbedActive = active;
    if (this.currentSettings) {
      this.applySettings(this.currentSettings, this.currentFireIntensity);
    }
    this.syncAudioElement(false);
  }

  public isExternalEmbedActive(): boolean {
    return this.externalEmbedActive;
  }

  public setRepeatMode(repeat: boolean): void {
    this.repeatTrack = repeat;
  }

  public onTrackEnded(cb: (() => void) | null): void {
    this.trackEndedCb = cb;
  }

  public seekTrack(seconds: number): void {
    if (this.activeTrack.kind === 'audio' && this.audioEl) {
      const dur =
        Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : this.activeTrack.durationSec;
      this.audioEl.currentTime = Math.max(0, Math.min(dur, seconds));
      return;
    }
    this.trackElapsedSec = Math.max(0, Math.min(this.activeTrack.durationSec, seconds));
  }

  public getTrackProgress(): { elapsedSec: number; durationSec: number } {
    if (this.activeTrack.kind === 'audio' && this.audioEl) {
      const dur =
        Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : this.activeTrack.durationSec;
      const elapsed = Number.isFinite(this.audioEl.currentTime) ? this.audioEl.currentTime : 0;
      return {
        elapsedSec: Math.min(Math.floor(dur), Math.floor(elapsed)),
        durationSec: Math.floor(dur),
      };
    }
    return {
      elapsedSec: Math.min(this.activeTrack.durationSec, Math.floor(this.trackElapsedSec)),
      durationSec: this.activeTrack.durationSec,
    };
  }

  public getAudioDebugState() {
    const audio = this.audioEl;
    return {
      kind: this.activeTrack.kind,
      trackId: this.activeTrack.id,
      radioPlaying: this.radioPlaying,
      isMuted: this.isMuted,
      isTabPaused: this.isTabPaused,
      audioPaused: audio?.paused ?? true,
      audioReadyState: audio?.readyState ?? 0,
      audioDuration: audio && Number.isFinite(audio.duration) ? audio.duration : 0,
      audioCurrentTime: audio?.currentTime ?? 0,
      audioVolume: audio?.volume ?? 0,
      audioMuted: audio?.muted ?? false,
      audioSrc: audio?.getAttribute('src') ?? null,
      audioError: audio?.error?.message ?? null,
      lastPlayError: this.lastPlayError,
      musicGainValue: this.musicGain?.gain.value ?? 0,
    };
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
    }
    if (this.currentSettings) {
      this.applySettings(this.currentSettings, this.currentFireIntensity);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setTabPaused(paused: boolean): void {
    this.isTabPaused = paused;
    if (this.ctx) {
      if (paused && this.ctx.state === 'running') {
        void this.ctx.suspend();
      } else if (!paused && this.ctx.state === 'suspended' && this.currentSettings) {
        void this.ctx.resume();
      }
    }
    if (this.currentSettings) {
      this.applySettings(this.currentSettings, this.currentFireIntensity);
    }
    this.syncAudioElement(!paused);
  }

  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.4);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.45);
    });
  }

  public playWoodAdd(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    window.setTimeout(() => {
      this.triggerCrackle();
      this.triggerCrackle();
    }, 120);
  }

  public playTuningStatic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted || !this.brushNoiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.brushNoiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.linearRampToValueAtTime(2550, now + 0.14);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playGrandChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1318.51];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.085, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 2.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 2.25);
    });
  }
}

export const soundEngine = new ChristmasSoundEngine();

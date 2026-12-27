import { loadAudioSettings, persistAudioSettings } from './storage';
import type { AudioSettings, ZoneId } from './types';

// Raga Mohanam (bright, joyful South Indian pentatonic: C D E G A)
const ZONE_SCALES: Record<ZoneId, number[]> = {
  'golden-fields': [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  'sugarcane-forest': [293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  'sun-temple': [246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
  'harvest-river': [261.63, 329.63, 392.0, 440.0, 523.25, 659.25],
  'sun-sanctuary': [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
};

class GameAudio {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: AudioSettings = loadAudioSettings();
  private musicTimer: number | null = null;
  private noteStep = 0;
  private currentZone: ZoneId = 'golden-fields';
  private isPlayingMusic = false;

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  updateSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = { ...this.settings, ...partial };
    persistAudioSettings(this.settings);
    this.applyGains();
    return { ...this.settings };
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
        return;
      }
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyGains();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private applyGains(): void {
    if (!this.musicGain || !this.sfxGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.settings.muted ? 0 : this.settings.musicVolume * 0.28, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.muted ? 0 : this.settings.sfxVolume * 0.42, now, 0.02);
  }

  setZone(zone: ZoneId): void {
    this.currentZone = zone;
  }

  startMusic(): void {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    const pattern = [0, 2, 3, 4, 3, 2, 1, 2, 0, 3, 5, 4, 2, 1, 0, 2];
    const tick = () => {
      if (!this.isPlayingMusic) return;
      if (this.ctx && this.musicGain && this.ctx.state === 'running' && !this.settings.muted) {
        const scale = ZONE_SCALES[this.currentZone];
        const idx = pattern[this.noteStep % pattern.length];
        const freq = scale[idx];
        const now = this.ctx.currentTime;

        // Soft veena-like pluck
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.004, now + 0.09);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.24, now + 0.03);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        osc.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.75);

        // Airy flute harmony every 4 beats
        if (this.noteStep % 4 === 0) {
          const flute = this.ctx.createOscillator();
          const fEnv = this.ctx.createGain();
          flute.type = 'sine';
          flute.frequency.setValueAtTime(scale[(idx + 2) % scale.length] * 1.5, now);
          fEnv.gain.setValueAtTime(0.001, now);
          fEnv.gain.linearRampToValueAtTime(0.11, now + 0.25);
          fEnv.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
          flute.connect(fEnv);
          fEnv.connect(this.musicGain);
          flute.start(now);
          flute.stop(now + 1.5);
        }

        // Gentle tanpura drone on phrase start
        if (this.noteStep % 8 === 0) {
          const drone = this.ctx.createOscillator();
          const dEnv = this.ctx.createGain();
          drone.type = 'sine';
          drone.frequency.setValueAtTime(scale[0] * 0.5, now);
          dEnv.gain.setValueAtTime(0.001, now);
          dEnv.gain.linearRampToValueAtTime(0.14, now + 0.4);
          dEnv.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
          drone.connect(dEnv);
          dEnv.connect(this.musicGain);
          drone.start(now);
          drone.stop(now + 2.85);
        }

        this.noteStep++;
      }
      this.musicTimer = window.setTimeout(tick, this.currentZone === 'sun-sanctuary' ? 380 : 490);
    };
    tick();
  }

  stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.28,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const jitter = 1 + (Math.random() - 0.5) * 0.08;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq * jitter), now + duration);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump(isDouble = false): void {
    this.unlock();
    this.playTone(isDouble ? 340 : 220, isDouble ? 620 : 410, 0.16, 'sine', 0.22);
    if (isDouble) {
      this.playTone(510, 820, 0.14, 'triangle', 0.14, 0.04);
    }
  }

  playLand(): void {
    this.playTone(130, 58, 0.08, 'triangle', 0.16);
  }

  playCrystal(): void {
    this.unlock();
    this.playTone(660, 880, 0.14, 'triangle', 0.22);
    this.playTone(987, 1320, 0.22, 'sine', 0.16, 0.05);
  }

  playLifePulse(): void {
    this.unlock();
    this.playTone(260, 520, 0.28, 'sine', 0.28);
    this.playTone(392, 784, 0.36, 'triangle', 0.2, 0.04);
    this.playTone(523, 1046, 0.42, 'sine', 0.16, 0.08);
  }

  playGrowth(): void {
    this.unlock();
    this.playTone(196, 392, 0.25, 'triangle', 0.24);
    this.playTone(293, 587, 0.32, 'sine', 0.18, 0.08);
  }

  playSunlight(): void {
    this.unlock();
    this.playTone(520, 1080, 0.22, 'sawtooth', 0.12);
    this.playTone(784, 1568, 0.26, 'sine', 0.22, 0.02);
  }

  playRestore(): void {
    this.playTone(392, 523, 0.18, 'sine', 0.2);
    this.playTone(523, 659, 0.24, 'triangle', 0.2, 0.06);
    this.playTone(659, 784, 0.3, 'sine', 0.18, 0.12);
  }

  playHit(heavy = false): void {
    this.playTone(heavy ? 180 : 220, 62, heavy ? 0.24 : 0.15, 'sawtooth', heavy ? 0.28 : 0.18);
  }

  playHurt(): void {
    this.playTone(260, 95, 0.26, 'square', 0.2);
    this.playTone(150, 70, 0.28, 'triangle', 0.2, 0.04);
  }

  playChime(step = 0): void {
    this.unlock();
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const f = notes[step % notes.length];
    this.playTone(f, f * 1.01, 0.32, 'sine', 0.26);
  }

  playBell(): void {
    this.unlock();
    this.playTone(740, 735, 0.48, 'sine', 0.25);
    this.playTone(1480, 1465, 0.36, 'triangle', 0.12, 0.01);
  }

  playVictory(): void {
    this.unlock();
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      this.playTone(f, f * 1.005, 0.72, 'triangle', 0.22, i * 0.12);
    });
  }

  playClick(): void {
    this.unlock();
    this.playTone(460, 620, 0.08, 'sine', 0.14);
  }

  playBossTelegraph(): void {
    this.playTone(110, 220, 0.38, 'sawtooth', 0.14);
  }
}

export const gameAudio = new GameAudio();

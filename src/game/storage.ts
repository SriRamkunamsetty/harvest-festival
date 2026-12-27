import { AUDIO_STORAGE_KEY, SAVE_STORAGE_KEY } from './constants';
import { parseSaveData } from './rules';
import type { AudioSettings, SaveData } from './types';

export function loadSave(): SaveData | null {
  try {
    return parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistSave(save: SaveData): void {
  try {
    const next: SaveData = { ...save, savedAt: new Date().toISOString() };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { musicVolume: 0.45, sfxVolume: 0.7, muted: false };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.45,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.7,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { musicVolume: 0.45, sfxVolume: 0.7, muted: false };
  }
}

export function persistAudioSettings(settings: AudioSettings): void {
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

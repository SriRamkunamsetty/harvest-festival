import { ChevronRight, Home, Play, RotateCcw, Settings, Trash2, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import type { AudioSettings, DialogueState, HudSnapshot } from '../game/types';

export function PauseModal({
  onResume,
  onRestartCheckpoint,
  onOpenSettings,
  onTitle,
}: {
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onOpenSettings: () => void;
  onTitle: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100a]/78 p-4">
      <div className="wood-panel flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl p-6 text-center animate-fade-in-up">
        <h2 className="font-display text-2xl font-bold text-[#fde68a]">Paused</h2>
        <button type="button" onClick={onResume} className="gold-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold">
          <Play className="h-4 w-4 fill-current" />
          <span>Resume</span>
        </button>
        <button type="button" onClick={onRestartCheckpoint} className="umber-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
          <RotateCcw className="h-4 w-4 text-[#fbbf24]" />
          <span>Restart Checkpoint</span>
        </button>
        <button type="button" onClick={onOpenSettings} className="umber-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
          <Settings className="h-4 w-4 text-[#fbbf24]" />
          <span>Settings</span>
        </button>
        <button type="button" onClick={onTitle} className="umber-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
          <Home className="h-4 w-4 text-[#fbbf24]" />
          <span>Main Menu</span>
        </button>
      </div>
    </div>
  );
}

export function SettingsModal({
  audio,
  onUpdateAudio,
  onResetSave,
  onClose,
}: {
  audio: AudioSettings;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onResetSave: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18100a]/82 p-4">
      <div className="parchment-panel relative flex w-full max-w-sm flex-col gap-4 rounded-2xl p-6 animate-fade-in-up">
        <button type="button" onClick={onClose} aria-label="Close Settings" className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60">
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-xl font-bold text-[#3a200a]">Settings</h2>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4a2b10]">
          <div className="flex justify-between">
            <span>Music Volume</span>
            <span className="tabular-nums">{Math.round(audio.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.musicVolume}
            onChange={(e) => onUpdateAudio({ musicVolume: Number(e.target.value) })}
            className="accent-[#c26d0b]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#4a2b10]">
          <div className="flex justify-between">
            <span>Sound Effects Volume</span>
            <span className="tabular-nums">{Math.round(audio.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.sfxVolume}
            onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
            className="accent-[#c26d0b]"
          />
        </label>

        <button
          type="button"
          onClick={() => onUpdateAudio({ muted: !audio.muted })}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#8a5a24] bg-[#f7ebd2] px-4 py-2 text-xs font-bold text-[#3a200a] hover:bg-[#ebd3a4]"
        >
          {audio.muted ? <VolumeX className="h-4 w-4 text-[#b91c1c]" /> : <Volume2 className="h-4 w-4 text-[#15803d]" />}
          <span>{audio.muted ? 'Audio Muted — Click to Unmute' : 'Audio Enabled — Click to Mute'}</span>
        </button>

        <div className="rounded-xl border border-[#b3894e] bg-[#efe0bb] p-3 text-[11px] leading-relaxed text-[#4d3219]">
          <div className="font-bold text-[#3a200a]">Controls</div>
          <div>A / D or Arrows: Move · Space: Jump / Double Jump</div>
          <div>J: Life Pulse · K: Nature Growth · L: Sunlight Burst</div>
          <div>E: Interact · Esc / P: Pause · M: Mute</div>
        </div>

        <button
          type="button"
          onClick={onResetSave}
          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#991b1b] bg-[#fee2e2] px-4 py-2 text-xs font-bold text-[#991b1b] hover:bg-[#fecaca]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear Saved Progress</span>
        </button>
      </div>
    </div>
  );
}

export function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18100a]/82 p-4">
      <div className="parchment-panel relative flex w-full max-w-md flex-col gap-3 rounded-2xl p-6 text-center animate-fade-in-up">
        <button type="button" onClick={onClose} aria-label="Close Credits" className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60">
          <X className="h-5 w-5" />
        </button>
        <h2 className="font-display text-2xl font-bold text-[#3a200a]">Credits</h2>
        <p className="text-xs font-semibold text-[#8a5a24]">Festival Fantasy: Kingdom of Golden Harvest</p>
        <p className="text-xs leading-relaxed text-[#4d3219]">
          A heartfelt tribute to Pongal — celebrating gratitude to the Sun, nature, sacred cattle, farmers, and the timeless artistry of kolam traditions.
        </p>
        <div className="space-y-1 rounded-xl border border-[#b3894e] bg-[#f6e8c9] p-3 text-xs text-[#4a2b10]">
          <div><strong>Game Design &amp; Code:</strong> Festival Fantasy Studio</div>
          <div><strong>Artwork:</strong> Procedural Canvas 2D Painted World</div>
          <div><strong>Music:</strong> Raga Mohanam Web Audio Synthesizer</div>
        </div>
        <button type="button" onClick={onClose} className="gold-btn mx-auto mt-1 rounded-xl px-6 py-2 text-xs font-bold">
          Close
        </button>
      </div>
    </div>
  );
}

export function DialogueBox({
  dialogue,
  onNext,
}: {
  dialogue: DialogueState;
  onNext: () => void;
}) {
  const isLast = dialogue.index >= dialogue.lines.length - 1;
  return (
    <div className="fixed inset-x-0 bottom-20 z-30 flex justify-center px-4">
      <div className="parchment-panel flex w-full max-w-xl flex-col gap-2 rounded-2xl p-5 animate-fade-in-up">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-display text-base font-bold text-[#3a200a]">{dialogue.speaker}</span>
            <span className="ml-2 text-xs text-[#7c3f12]">· {dialogue.role}</span>
          </div>
          <span className="text-[11px] tabular-nums text-[#7c3f12]">
            {dialogue.index + 1}/{dialogue.lines.length}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[#3e240e]">{dialogue.lines[dialogue.index]}</p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onNext}
            className="gold-btn flex cursor-pointer items-center gap-1 rounded-lg px-4 py-1.5 text-xs font-bold"
          >
            <span>{isLast ? 'Close' : 'Continue'}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({
  hud,
  onPlayAgain,
  onTitle,
}: {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onTitle: () => void;
}) {
  const mins = Math.floor(hud.playTimeSec / 60);
  const secs = Math.floor(hud.playTimeSec % 60);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1b1108]/75 p-4">
      <div className="parchment-panel flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl p-7 text-center animate-fade-in-up">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#b45309] bg-[#fef08a] text-[#9a3412] shadow-md">
          <Trophy className="h-9 w-9" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-[#3a200a] sm:text-3xl">
            Pongalo Pongal!
          </h2>
          <p className="mt-1 text-xs font-medium text-[#613b18]">
            The Sun Guardian is awakened and the Kingdom of Golden Harvest shines once more!
          </p>
        </div>

        <div className="grid w-full grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-xl border border-[#b3894e] bg-[#f8edd5] p-3">
            <div className="text-lg font-bold text-[#9a3412]">{hud.score}</div>
            <div className="text-[11px] text-[#613b18]">Final Score</div>
          </div>
          <div className="rounded-xl border border-[#b3894e] bg-[#f8edd5] p-3">
            <div className="text-lg font-bold text-[#15803d]">
              {hud.restoredCount}/{hud.restorableTotal}
            </div>
            <div className="text-[11px] text-[#613b18]">Nature Healed</div>
          </div>
          <div className="rounded-xl border border-[#b3894e] bg-[#f8edd5] p-3">
            <div className="text-lg font-bold text-[#3a200a]">
              {mins}:{secs.toString().padStart(2, '0')}
            </div>
            <div className="text-[11px] text-[#613b18]">Clear Time</div>
          </div>
        </div>

        <div className="flex w-full flex-wrap justify-center gap-2 text-xs font-semibold text-[#4d3219]">
          <span>{hud.rescuedCalf ? 'Sacred Calf Befriended' : 'Calf Awaits'}</span>
          <span>·</span>
          <span>{hud.cookedPongal ? 'Magical Pongal Cooked' : 'Pot Unlit'}</span>
          <span>·</span>
          <span>{hud.sunTempleSolved ? 'Sun Mirrors Aligned' : 'Mirrors Dim'}</span>
        </div>

        <div className="flex w-full gap-2 pt-2">
          <button type="button" onClick={onTitle} className="umber-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold">
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
          <button type="button" data-start="true" onClick={onPlayAgain} className="gold-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold">
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({
  hud,
  onRetry,
  onTitle,
}: {
  hud: HudSnapshot;
  onRetry: () => void;
  onTitle: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#180c0e]/82 p-4">
      <div className="wood-panel flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl p-6 text-center animate-fade-in-up">
        <h2 className="font-display text-2xl font-bold text-[#fca5a5]">The Light Faded</h2>
        <p className="text-xs text-[#e7d3ad]">
          Rest by the shrine and rise again to restore {hud.zoneName}.
        </p>
        <div className="grid w-full grid-cols-2 gap-2 tabular-nums">
          <div className="rounded-xl border border-[#7a5a32] bg-[#2a1c12] p-2.5">
            <div className="text-lg font-bold text-[#fde047]">{hud.crystals}</div>
            <div className="text-[11px] text-[#cbb697]">Crystals</div>
          </div>
          <div className="rounded-xl border border-[#7a5a32] bg-[#2a1c12] p-2.5">
            <div className="text-lg font-bold text-[#86efac]">{hud.score}</div>
            <div className="text-[11px] text-[#cbb697]">Score</div>
          </div>
        </div>
        <div className="flex w-full gap-2">
          <button type="button" onClick={onTitle} className="umber-btn flex flex-1 cursor-pointer items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold">
            Main Menu
          </button>
          <button type="button" data-start="true" onClick={onRetry} className="gold-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold">
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}

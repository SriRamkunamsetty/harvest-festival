import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Hand,
  Map as MapIcon,
  Pause,
  Sparkles,
  Sprout,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ABILITIES } from '../game/constants';
import type { AbilityId, HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenInventory: () => void;
  onOpenMap: () => void;
  onCastAbility: (id: AbilityId) => void;
  onInteract: () => void;
  onTouchMove: (dir: -1 | 0 | 1) => void;
  onTouchJumpStart: () => void;
  onTouchJumpEnd: () => void;
}

export function GameHUD({
  hud,
  muted,
  onToggleMute,
  onPause,
  onOpenInventory,
  onOpenMap,
  onCastAbility,
  onInteract,
  onTouchMove,
  onTouchJumpStart,
  onTouchJumpEnd,
}: GameHUDProps) {
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const ghostPct = Math.max(energyPct, Math.min(100, (hud.ghostEnergy / hud.maxEnergy) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle low-HP crimson edge vignette */}
      {hud.lowHp && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.45)',
          }}
        />
      )}

      {/* TOP BAR: Left Hero Cluster · Center Boss Bar · Right Utility Icons */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Portrait, Hearts, Energy & Crystal Counter (matches showcase) */}
        <div className="flex items-center gap-3 wood-panel rounded-2xl px-3 py-2">
          {/* Circular Gold-Framed Aru SVG Portrait */}
          <svg
            viewBox="0 0 56 56"
            className="h-12 w-12 shrink-0 rounded-full border-2 border-[#f5b731] bg-[#4a311e]"
            aria-label="Aru portrait"
          >
            <circle cx="28" cy="28" r="28" fill="#5b3b20" />
            <circle cx="28" cy="33" r="14" fill="#c98456" />
            <path d="M13 31 Q14 14 29 14 Q43 15 43 31 L39 24 Q29 18 17 26 Z" fill="#1f1612" />
            <path d="M14 48 Q28 40 42 48 L44 56 H12 Z" fill="#b91c1c" />
            <circle cx="23" cy="32" r="2" fill="#1c1917" />
            <circle cx="33" cy="32" r="2" fill="#1c1917" />
            <circle cx="23.7" cy="31.3" r="0.7" fill="#fff" />
            <circle cx="33.7" cy="31.3" r="0.7" fill="#fff" />
            <path d="M25 38 Q28 40.5 31 38" fill="none" stroke="#5b2d12" strokeWidth="1.5" strokeLinecap="round" />
          </svg>

          <div className="flex flex-col gap-1">
            {/* Hearts vitality pips */}
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => {
                const full = i < hud.hp;
                return (
                  <svg key={i} viewBox="0 0 24 24" className="h-4 w-4">
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={full ? '#ef4444' : 'rgba(60, 35, 25, 0.85)'}
                      stroke={full ? '#fecaca' : '#85583a'}
                      strokeWidth="1.5"
                    />
                  </svg>
                );
              })}
            </div>

            {/* Nature Energy bar with delayed ghost drain */}
            <div className="relative h-2.5 w-36 overflow-hidden rounded-full border border-[#14532d] bg-[#1a241b]">
              <div
                className="h-full bg-[#bbf7d0]/70 transition-all duration-300"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#16a34a] to-[#4ade80]"
                style={{ width: `${energyPct}%` }}
              />
            </div>

            {/* Harvest Crystals & Zone Restoration */}
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="flex items-center gap-1 font-bold text-[#fde047]">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-[#f5b731] stroke-[#fef9c3]" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7l4 5-4 5-4-5z" fill="#fffbeb" stroke="none" />
                </svg>
                {Math.round(hud.crystals)}
              </span>
              <span className="text-[#e7d3ad]">
                {hud.zoneProgressPct}% healed
              </span>
            </div>
          </div>
        </div>

        {/* Center Boss Health Bar (only in Sun Sanctuary boss fight) */}
        {hud.boss && hud.boss.active && hud.boss.hp > 0 && (
          <div className="hidden md:flex flex-col items-center gap-1 wood-panel rounded-xl px-5 py-2 min-w-[300px]">
            <div className="flex w-full items-center justify-between text-xs font-bold text-[#fde68a]">
              <span className="font-display">{hud.boss.name}</span>
              <span className="tabular-nums">Phase {hud.boss.phase}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-[#9a3412] bg-[#231018]">
              <div
                className="h-full bg-gradient-to-r from-[#f59e0b] via-[#fb923c] to-[#fde047] transition-all duration-150"
                style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Compact Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            aria-label="Open Inventory"
            title="Inventory"
            className="umber-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
          >
            <Backpack className="h-4 w-4 text-[#fbbf24]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Open World Map"
            title="World Map"
            className="umber-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
          >
            <MapIcon className="h-4 w-4 text-[#fbbf24]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute [M]"
            className="umber-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#fca5a5]" /> : <Volume2 className="h-4 w-4 text-[#fbbf24]" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            title="Pause [Esc]"
            className="umber-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
          >
            <Pause className="h-4 w-4 text-[#fbbf24]" />
          </button>
        </div>
      </div>

      {/* Transient Toast Banner */}
      {hud.toast && (
        <div className="pointer-events-none mx-auto -mt-auto mb-auto pt-3">
          <div className="wood-panel rounded-xl px-4 py-1.5 text-xs font-semibold text-[#fef3c7] animate-fade-in-up">
            {hud.toast}
          </div>
        </div>
      )}

      {/* Contextual Interaction Prompt */}
      {hud.prompt && (
        <div className="pointer-events-auto mx-auto mb-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="gold-btn flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            <span className="rounded bg-[#2b1506] px-1.5 py-0.5 text-[11px] text-[#fef08a]">
              {hud.prompt.keyHint}
            </span>
            <span>{hud.prompt.label}</span>
          </button>
        </div>
      )}

      {/* BOTTOM BAR: Left Zone/Quest · Center Ability Bar · Right Mobile Controls */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left Zone & Active Quest */}
        <div className="hidden sm:flex max-w-[260px] flex-col gap-0.5 wood-panel rounded-xl px-3.5 py-2">
          <div className="font-display text-xs font-bold text-[#fde047] truncate">
            {hud.zoneName}
          </div>
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#f3e5cb]">
            <span className="truncate">{hud.activeQuestTitle}</span>
            <span className="shrink-0 font-semibold tabular-nums text-[#86efac]">
              {hud.activeQuestProgress}
            </span>
          </div>
        </div>

        {/* Bottom-Center Ability Slots */}
        <div className="pointer-events-auto mx-auto sm:mx-0 flex items-center gap-2">
          {(['lifePulse', 'natureGrowth', 'sunlightBurst'] as AbilityId[]).map((id) => {
            const meta = ABILITIES[id];
            const unlocked = hud.unlockedAbilities.includes(id);
            const cd = hud.cooldowns[id];
            const ready = unlocked && cd <= 0 && hud.energy >= meta.cost;
            const Icon = id === 'lifePulse' ? Sparkles : id === 'natureGrowth' ? Sprout : Sun;
            return (
              <button
                key={id}
                type="button"
                tabIndex={-1}
                disabled={!unlocked}
                aria-label={`${meta.name} [${meta.key}]`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCastAbility(id);
                }}
                title={`${meta.name} [${meta.key}] · ${meta.role}`}
                className={`relative flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer flex-col items-center justify-center rounded-xl border-2 transition-transform active:scale-95 ${
                  !unlocked
                    ? 'border-[#574231] bg-[#241911]/80 opacity-50 cursor-not-allowed'
                    : ready
                      ? 'border-[#fbbf24] bg-[#362213] hover:-translate-y-0.5'
                      : 'border-[#7c582e] bg-[#261a10]/90 opacity-75'
                }`}
              >
                <Icon
                  className="h-5 w-5"
                  style={{ color: unlocked ? meta.color : '#8b7355' }}
                />
                <span className="text-[10px] font-bold text-[#fef3c7]">{meta.key}</span>
                {cd > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/60 text-xs font-bold tabular-nums text-[#fef08a]">
                    {cd.toFixed(1)}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            aria-label="Interact"
            className="flex h-12 w-12 sm:h-13 sm:w-13 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-[#d4a259] bg-[#362213] active:scale-95"
          >
            <Hand className="h-4 w-4 text-[#fde68a]" />
            <span className="text-[10px] font-bold text-[#fef3c7]">E</span>
          </button>
        </div>

        {/* Mobile Touch Controls (shown on small screens / touch viewports) */}
        <div className="pointer-events-auto flex md:hidden items-center gap-1.5">
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={() => onTouchMove(-1)}
            onPointerUp={() => onTouchMove(0)}
            onPointerLeave={() => onTouchMove(0)}
            className="umber-btn flex h-11 w-11 items-center justify-center rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={() => onTouchMove(1)}
            onPointerUp={() => onTouchMove(0)}
            onPointerLeave={() => onTouchMove(0)}
            className="umber-btn flex h-11 w-11 items-center justify-center rounded-xl"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={onTouchJumpStart}
            onPointerUp={onTouchJumpEnd}
            onPointerLeave={onTouchJumpEnd}
            className="gold-btn flex h-11 w-11 items-center justify-center rounded-xl"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop quiet spacing anchor */}
        <div className="hidden md:block w-[140px] text-right text-[11px] font-medium text-[#fde68a]/85 text-outline tabular-nums">
          Score {Math.round(hud.score)}
        </div>
      </div>
    </div>
  );
}

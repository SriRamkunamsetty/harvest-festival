import { Check, Lock, MapPin, X } from 'lucide-react';
import { ZONE_META, ZONE_ORDER } from '../game/constants';
import type { ZoneId } from '../game/types';

interface WorldMapModalProps {
  currentZone: ZoneId;
  unlockedZones: ZoneId[];
  onTravel: (zone: ZoneId) => void;
  onClose: () => void;
}

export function WorldMapModal({ currentZone, unlockedZones, onTravel, onClose }: WorldMapModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100a]/82 p-4">
      <div className="parchment-panel relative flex w-full max-w-2xl flex-col gap-4 rounded-2xl p-6 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close World Map"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60"
        >
          <X className="h-5 w-5" />
        </button>

        <div>
          <h2 className="font-display text-xl font-bold text-[#3a200a]">
            Kingdom of Golden Harvest
          </h2>
          <p className="text-xs text-[#613b18]">
            Select any unlocked realm to journey there immediately.
          </p>
        </div>

        {/* Illustrated Parchment Fantasy Map */}
        <div className="relative h-64 w-full overflow-hidden rounded-xl border-2 border-[#8a5a24] bg-[#e6c993]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            {/* Soft river ribbon */}
            <path
              d="M12,84 Q34,74 52,58 T78,76 T96,54"
              fill="none"
              stroke="rgba(56, 189, 248, 0.48)"
              strokeWidth="4"
            />
            {/* Winding journey trail */}
            <polyline
              points={ZONE_ORDER.map((id) => `${ZONE_META[id].mapX},${ZONE_META[id].mapY}`).join(' ')}
              fill="none"
              stroke="#7c3f12"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />
          </svg>

          {ZONE_ORDER.map((id, idx) => {
            const meta = ZONE_META[id];
            const unlocked = unlockedZones.includes(id);
            const isCurrent = id === currentZone;
            return (
              <button
                key={id}
                type="button"
                disabled={!unlocked}
                onClick={() => onTravel(id)}
                style={{ left: `${meta.mapX}%`, top: `${meta.mapY}%` }}
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 transition-transform ${
                  unlocked ? 'cursor-pointer hover:scale-110' : 'cursor-not-allowed opacity-55'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 shadow-md ${
                    isCurrent
                      ? 'border-[#fffef0] bg-[#dc2626] text-white'
                      : unlocked
                        ? 'border-[#fff7c2] text-[#2b1506]'
                        : 'border-[#574231] bg-[#4a3728] text-[#cbb697]'
                  }`}
                  style={unlocked && !isCurrent ? { backgroundColor: meta.color } : undefined}
                >
                  {isCurrent ? (
                    <MapPin className="h-5 w-5" />
                  ) : unlocked ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <span className="whitespace-nowrap rounded bg-[#2d1a0b]/90 px-2 py-0.5 text-[10px] font-semibold text-[#fef3c7]">
                  {idx + 1}. {meta.name.replace('Golden ', '').replace('Mystic ', '').replace('Ancient ', '')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Zone Quick Cards */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ZONE_ORDER.map((id) => {
            const meta = ZONE_META[id];
            const unlocked = unlockedZones.includes(id);
            const active = id === currentZone;
            return (
              <button
                key={id}
                type="button"
                disabled={!unlocked}
                onClick={() => onTravel(id)}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#b45309] bg-[#f5d590]'
                    : unlocked
                      ? 'cursor-pointer border-[#a1784a] bg-[#f7ebd2] hover:bg-[#efe0bb]'
                      : 'cursor-not-allowed border-[#b3956e] bg-[#e2caa0]/60 opacity-60'
                }`}
              >
                <span className="text-xs font-bold text-[#3a200a]">{meta.name}</span>
                <span className="mt-0.5 text-[11px] text-[#613b18] line-clamp-2">{meta.shortDesc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

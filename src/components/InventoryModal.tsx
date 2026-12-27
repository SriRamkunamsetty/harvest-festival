import { CheckCircle2, Sparkles, Sprout, Sun, X } from 'lucide-react';
import { ABILITIES, ITEM_CATALOG } from '../game/constants';
import type { AbilityId, HudSnapshot, ItemId } from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

export function InventoryModal({ hud, onClose }: InventoryModalProps) {
  const items = Object.entries(hud.inventory).filter(([, count]) => (count ?? 0) > 0) as [
    ItemId,
    number,
  ][];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100a]/82 p-4">
      <div className="parchment-panel relative flex max-h-[88vh] w-full max-w-2xl flex-col gap-5 overflow-y-auto rounded-2xl p-6 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Inventory"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-end justify-between border-b border-[#b3894e] pb-3 pr-8">
          <div>
            <h2 className="font-display text-xl font-bold text-[#3a200a]">
              Satchel &amp; Journal
            </h2>
            <p className="text-xs text-[#613b18]">
              Harvest Crystals, sacred ingredients, relics, and active quests
            </p>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-lg font-bold text-[#9a3412]">{hud.crystals}</div>
            <div className="text-[11px] font-semibold text-[#6e461d]">Harvest Crystals</div>
          </div>
        </div>

        {/* Abilities */}
        <section>
          <h3 className="mb-2 font-display text-sm font-bold text-[#4a2b10]">Nature Abilities</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(['lifePulse', 'natureGrowth', 'sunlightBurst'] as AbilityId[]).map((id) => {
              const meta = ABILITIES[id];
              const unlocked = hud.unlockedAbilities.includes(id);
              const Icon = id === 'lifePulse' ? Sparkles : id === 'natureGrowth' ? Sprout : Sun;
              return (
                <div
                  key={id}
                  className={`rounded-xl border p-3 ${
                    unlocked ? 'border-[#8a5a24] bg-[#f8edd5]' : 'border-[#b3956e] bg-[#e2caa0]/60 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-[#3a200a]">
                      <Icon className="h-4 w-4" style={{ color: unlocked ? '#15803d' : '#6b5338' }} />
                      <span>{meta.name}</span>
                    </div>
                    <span className="rounded bg-[#3b200e] px-1.5 py-0.5 text-[10px] font-bold text-[#fde68a]">
                      {meta.key}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5e3916]">
                    {unlocked ? meta.role : 'Locked · Find altar in Sugarcane Forest'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Collected Items */}
        <section>
          <h3 className="mb-2 font-display text-sm font-bold text-[#4a2b10]">Collected Items</h3>
          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#a1784a] p-4 text-center text-xs text-[#6e4b28]">
              Explore the Golden Paddy Fields to gather Sacred Rice, Golden Milk, Sugarcane, and ancient relics.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {items.map(([itemId, count]) => {
                const info = ITEM_CATALOG[itemId];
                return (
                  <div
                    key={itemId}
                    className="flex items-center justify-between rounded-xl border border-[#a1784a] bg-[#f8edd5] p-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#3a200a]">{info.name}</div>
                      <div className="text-[11px] text-[#613b18]">{info.description}</div>
                    </div>
                    <span className="ml-3 shrink-0 text-sm font-bold tabular-nums text-[#7c3f12]">
                      x{count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quest Tracker */}
        <section>
          <h3 className="mb-2 font-display text-sm font-bold text-[#4a2b10]">Harvest Quests</h3>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {hud.quests.map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#b3956e] bg-[#f6e8c9] px-3 py-2 text-xs"
              >
                <span className={`flex items-center gap-1.5 ${q.completed ? 'text-[#166534] line-through' : 'text-[#3a200a]'}`}>
                  {q.completed && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16a34a]" />}
                  <span>{q.title}</span>
                </span>
                <span className="shrink-0 font-bold tabular-nums text-[#7c3f12]">
                  {q.current}/{q.target}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

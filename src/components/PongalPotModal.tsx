import { Flame, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { gameAudio } from '../game/audio';
import { evaluatePongalCook } from '../game/rules';
import type { ItemId } from '../game/types';

interface PongalPotModalProps {
  inventory: Partial<Record<ItemId, number>>;
  alreadyCooked: boolean;
  onCooked: (quality: 'perfect' | 'warm', bonusEnergy: number, bonusCrystals: number) => void;
  onClose: () => void;
}

export function PongalPotModal({ inventory, alreadyCooked, onCooked, onClose }: PongalPotModalProps) {
  const hasRice = (inventory['sacred-rice'] ?? 0) > 0;
  const hasMilk = (inventory['golden-milk'] ?? 0) > 0;
  const hasCane = (inventory['sacred-sugarcane'] ?? 0) > 0;
  const hasAll = hasRice && hasMilk && hasCane;

  const [heat, setHeat] = useState(20);
  const [dir, setDir] = useState(1);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!hasAll || result) return;
    const id = window.setInterval(() => {
      setHeat((prev) => {
        const next = prev + dir * 3.4;
        if (next >= 98) {
          setDir(-1);
          return 98;
        }
        if (next <= 8) {
          setDir(1);
          return 8;
        }
        return next;
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [hasAll, dir, result]);

  const handleServe = () => {
    const outcome = evaluatePongalCook(heat, hasAll);
    setResult(outcome.message);
    if (outcome.quality !== 'needs-heat') {
      onCooked(outcome.quality, outcome.bonusEnergy, outcome.bonusCrystals);
      window.setTimeout(() => onClose(), 1300);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100a]/80 p-4">
      <div className="parchment-panel relative flex w-full max-w-md flex-col items-center gap-4 rounded-2xl p-6 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Pongal Pot"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <h2 className="font-display text-xl font-bold text-[#3a200a]">Magical Pongal Pot</h2>
          <p className="mt-1 text-xs text-[#613b18]">
            {alreadyCooked
              ? 'Cook another blessing to refill vitality.'
              : 'Combine the three sacred ingredients and serve at the golden boil!'}
          </p>
        </div>

        {/* Ingredients Checklist */}
        <div className="grid w-full grid-cols-3 gap-2 text-center text-xs font-semibold">
          {[
            { label: 'Sacred Rice', ok: hasRice },
            { label: 'Golden Milk', ok: hasMilk },
            { label: 'Sugarcane', ok: hasCane },
          ].map((ing) => (
            <div
              key={ing.label}
              className={`rounded-xl border p-2.5 ${
                ing.ok
                  ? 'border-[#16a34a] bg-[#dcfce7] text-[#14532d]'
                  : 'border-[#a1784a] bg-[#ead4aa] text-[#6e4b28]'
              }`}
            >
              <div>{ing.label}</div>
              <div className="mt-0.5 text-[10px]">{ing.ok ? 'Ready' : 'Missing'}</div>
            </div>
          ))}
        </div>

        {/* Illustrated clay pot SVG */}
        <svg viewBox="0 0 140 120" className="h-28 w-36" aria-hidden="true">
          <path d="M22 108 L70 16 L118 108" fill="none" stroke="#4d7c0f" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="70" cy="96" rx="22" ry="9" fill="#f97316" />
          <circle cx="70" cy="68" r="28" fill="#b45309" stroke="#78350f" strokeWidth="3" />
          <rect x="50" y="34" width="40" height="12" rx="4" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
          <ellipse
            cx="70"
            cy="35"
            rx={hasAll ? 24 : 14}
            ry={heat > 58 && heat < 88 ? 11 : 6}
            fill={heat > 58 && heat < 88 ? '#fef08a' : '#fef3c7'}
          />
        </svg>

        {/* Golden boil heat gauge */}
        {hasAll ? (
          <div className="w-full space-y-2">
            <div className="relative h-5 w-full overflow-hidden rounded-full border-2 border-[#78350f] bg-[#3b200e]">
              {/* Sweet spot band 58..88% */}
              <div
                className="absolute inset-y-0 bg-[#facc15]/45"
                style={{ left: '58%', width: '30%' }}
              />
              {/* Moving marker */}
              <div
                className="absolute inset-y-0 w-2.5 -translate-x-1/2 rounded-full bg-[#fffef0] shadow"
                style={{ left: `${heat}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-[#5a3412]">
              <span>Warm</span>
              <span className="text-[#b45309]">Golden Boil Sweet Spot</span>
              <span>Overboil</span>
            </div>
          </div>
        ) : (
          <p className="text-center text-xs text-[#7c3f12]">
            Explore Golden Paddy Fields: rice is on the high stone terrace, sugarcane near the huts, and Golden Milk from the Sacred Calf.
          </p>
        )}

        {result && (
          <div className="w-full rounded-xl bg-[#dcfce7] p-2.5 text-center text-xs font-bold text-[#14532d]">
            {result}
          </div>
        )}

        <div className="flex w-full justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8a5a24] px-4 py-2 text-xs font-semibold text-[#4a2b10] hover:bg-[#e5c994]"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!hasAll || Boolean(result)}
            onClick={() => {
              gameAudio.playBell();
              handleServe();
            }}
            className="gold-btn flex cursor-pointer items-center gap-1.5 rounded-lg px-5 py-2 text-sm font-bold disabled:opacity-45"
          >
            <Flame className="h-4 w-4" />
            <span>Serve Pongal</span>
          </button>
        </div>
      </div>
    </div>
  );
}

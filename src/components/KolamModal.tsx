import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { gameAudio } from '../game/audio';
import { KOLAM_PUZZLES } from '../game/constants';
import { validateKolamStep } from '../game/rules';

interface KolamModalProps {
  puzzleId: string;
  onSolved: () => void;
  onClose: () => void;
}

export function KolamModal({ puzzleId, onSolved, onClose }: KolamModalProps) {
  const puzzle = KOLAM_PUZZLES[puzzleId] ?? KOLAM_PUZZLES['fields-kolam'];
  const [progress, setProgress] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string>(puzzle.hint);
  const [solved, setSolved] = useState(false);

  const handleDotClick = (dotId: number) => {
    if (solved) return;
    const res = validateKolamStep(puzzle.sequence, progress, dotId);
    if (res.status === 'wrong') {
      gameAudio.playHurt();
      setProgress([]);
      setFeedback(`Start with point ${puzzle.sequence[0]}, then follow ${puzzle.sequence.join(' -> ')}.`);
    } else if (res.status === 'continue') {
      gameAudio.playChime(res.nextProgress.length - 1);
      setProgress(res.nextProgress);
      setFeedback(`Beautiful stroke! Next glowing point: ${puzzle.sequence[res.nextProgress.length]}`);
    } else {
      gameAudio.playVictory();
      setProgress(res.nextProgress);
      setSolved(true);
      setFeedback('Kolam awakened! Hidden golden shrine unlocked.');
      window.setTimeout(() => onSolved(), 900);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100a]/80 p-4">
      <div className="parchment-panel relative flex w-full max-w-md flex-col items-center gap-4 rounded-2xl p-6 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Kolam puzzle"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-[#5e3916] hover:bg-[#d8b982]/60"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <h2 className="font-display text-xl font-bold text-[#3a200a]">{puzzle.title}</h2>
          <p className="mt-1 text-xs text-[#613b18]">{puzzle.subtitle}</p>
        </div>

        {/* Terracotta courtyard Kolam board */}
        <div className="relative h-64 w-64 rounded-2xl border-4 border-[#7c3f12] bg-[#5c2c16] shadow-inner">
          <svg viewBox="0 0 100 100" className="h-full w-full">
            {/* Guide sequence faintly etched */}
            <polyline
              points={puzzle.sequence
                .map((id) => {
                  const d = puzzle.dots.find((x) => x.id === id)!;
                  return `${d.x},${d.y}`;
                })
                .join(' ')}
              fill="none"
              stroke="rgba(255, 244, 214, 0.2)"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
            {/* Drawn bright rice-flour strokes */}
            {progress.length >= 2 && (
              <polyline
                points={progress
                  .map((id) => {
                    const d = puzzle.dots.find((x) => x.id === id)!;
                    return `${d.x},${d.y}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={solved ? '#4ade80' : '#fef9c3'}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {puzzle.dots.map((dot) => {
            const active = progress.includes(dot.id);
            const isNext = !solved && puzzle.sequence[progress.length] === dot.id;
            return (
              <button
                key={dot.id}
                type="button"
                onClick={() => handleDotClick(dot.id)}
                aria-label={`Kolam point ${dot.id}`}
                style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                className={`absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 font-bold text-sm transition-transform hover:scale-110 ${
                  active
                    ? 'border-[#fef08a] bg-[#22c55e] text-[#052e16]'
                    : isNext
                      ? 'border-[#fde047] bg-[#fbbf24] text-[#3a1f05]'
                      : 'border-[#fef3c7] bg-[#8f4c24] text-[#fff8e1]'
                }`}
              >
                {dot.id}
              </button>
            );
          })}
        </div>

        <p className="flex items-center gap-1.5 text-center text-xs font-medium text-[#4a2b10]">
          {solved && <CheckCircle2 className="h-4 w-4 text-[#15803d]" />}
          <span>{feedback}</span>
        </p>

        <div className="flex w-full items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setProgress([]);
              setSolved(false);
              setFeedback(puzzle.hint);
            }}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#8a5a24] px-3 py-1.5 text-xs font-semibold text-[#4a2b10] hover:bg-[#e5c994]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <span className="text-xs font-semibold tabular-nums text-[#613b18]">
            Order: {puzzle.sequence.join(' · ')}
          </span>
        </div>
      </div>
    </div>
  );
}

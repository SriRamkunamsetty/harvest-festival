import { ChevronRight, SkipForward } from 'lucide-react';
import { useState } from 'react';
import { INTRO_SLIDES } from '../game/constants';

interface StoryIntroProps {
  onComplete: () => void;
}

export function StoryIntro({ onComplete }: StoryIntroProps) {
  const [step, setStep] = useState(0);
  const slide = INTRO_SLIDES[step];
  const isLast = step === INTRO_SLIDES.length - 1;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#18100a]/82 p-6">
      <div className="wood-panel relative flex w-full max-w-xl flex-col items-center gap-6 rounded-2xl p-8 text-center animate-fade-in-up">
        {/* Illustrated SVG Story Emblem */}
        <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill={slide.accent} opacity="0.18" />
          <circle cx="60" cy="60" r="34" fill="none" stroke={slide.accent} strokeWidth="2.5" />
          {slide.motif === 'sun' && (
            <g fill={slide.accent}>
              <circle cx="60" cy="60" r="16" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <rect
                  key={deg}
                  x="57"
                  y="14"
                  width="6"
                  height="14"
                  rx="3"
                  transform={`rotate(${deg} 60 60)`}
                />
              ))}
            </g>
          )}
          {slide.motif === 'wither' && (
            <g fill="none" stroke={slide.accent} strokeWidth="4" strokeLinecap="round">
              <circle cx="60" cy="60" r="14" fill="#3b1d54" />
              <path d="M36 86 Q60 44 84 86" />
              <path d="M44 42 L76 78 M76 42 L44 78" stroke="#f43f5e" strokeWidth="3" />
            </g>
          )}
          {slide.motif === 'nature' && (
            <path
              d="M60 92 V42 M60 66 Q38 62 34 40 Q56 40 60 66 Z M60 56 Q82 52 86 30 Q64 30 60 56 Z"
              fill={slide.accent}
              stroke="#ecfdf5"
              strokeWidth="2"
            />
          )}
        </svg>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#fbbf24]">
            Chapter Prologue · {step + 1} of {INTRO_SLIDES.length}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#fef3c7] sm:text-3xl">
            {slide.title}
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#f1e1c4]">
            {slide.text}
          </p>
        </div>

        {/* Slide dots */}
        <div className="flex items-center gap-2">
          {INTRO_SLIDES.map((s, i) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-7 bg-[#fbbf24]' : 'w-2 bg-[#7a5a32]'
              }`}
            />
          ))}
        </div>

        <div className="flex w-full items-center justify-between pt-2">
          <button
            type="button"
            onClick={onComplete}
            className="umber-btn flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Skip</span>
          </button>

          <button
            type="button"
            onClick={() => (isLast ? onComplete() : setStep((s) => s + 1))}
            className="gold-btn flex cursor-pointer items-center gap-1.5 rounded-lg px-6 py-2.5 text-sm font-bold whitespace-nowrap shrink-0"
          >
            <span>{isLast ? 'Begin Adventure' : 'Next'}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

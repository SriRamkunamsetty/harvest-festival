import { Play, RotateCcw, Settings, Users } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  onPlay: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}

export function TitleScreen({
  hasSave,
  onPlay,
  onContinue,
  onOpenSettings,
  onOpenCredits,
}: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6 md:p-10">
      {/* Left-third negative-space Title Lockup & Menu */}
      <div className="pointer-events-auto flex max-w-md flex-col items-start gap-5 pt-4 md:pt-8 animate-fade-in-up">
        {/* Bespoke inline SVG Sun Crest Emblem */}
        <svg
          viewBox="0 0 380 158"
          className="w-[300px] sm:w-[360px] drop-shadow-[0_6px_18px_rgba(24,12,2,0.75)]"
          role="img"
          aria-label="Festival Fantasy: Kingdom of Golden Harvest"
        >
          <defs>
            <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="48%" stopColor="#f7be38" />
              <stop offset="100%" stopColor="#c47110" />
            </linearGradient>
            <filter id="titleShadow" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#231204" floodOpacity="0.92" />
            </filter>
          </defs>

          {/* Radiant Sun Halo behind crest */}
          <g transform="translate(190, 26)">
            <circle r="19" fill="#d97706" opacity="0.32" />
            <path d="M-26,0 L-15,-4 L-12,-14 L-4,-8 L0,-20 L4,-8 L12,-14 L15,-4 L26,0 Z" fill="url(#goldText)" stroke="#4d2608" strokeWidth="1.5" />
            <circle cy="0" r="8" fill="#fef08a" stroke="#613008" strokeWidth="1.5" />
          </g>

          {/* Small decorative golden paddy sheaves left & right */}
          <path d="M22,120 Q12,92 26,64 M28,118 Q24,95 36,72" fill="none" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
          <path d="M358,120 Q368,92 354,64 M352,118 Q356,95 344,72" fill="none" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />

          <text
            x="190"
            y="50"
            textAnchor="middle"
            fill="#fef3c7"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="16"
            fontWeight="700"
            letterSpacing="4"
            filter="url(#titleShadow)"
          >
            FESTIVAL FANTASY
          </text>
          <text
            x="190"
            y="90"
            textAnchor="middle"
            fill="url(#goldText)"
            stroke="#3d1e05"
            strokeWidth="2.5"
            paintOrder="stroke fill"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="35"
            fontWeight="800"
            filter="url(#titleShadow)"
          >
            Kingdom of
          </text>
          <text
            x="190"
            y="128"
            textAnchor="middle"
            fill="url(#goldText)"
            stroke="#3d1e05"
            strokeWidth="2.8"
            paintOrder="stroke fill"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="38"
            fontWeight="800"
            filter="url(#titleShadow)"
          >
            Golden Harvest
          </text>
          <line x1="78" y1="145" x2="128" y2="145" stroke="#fbbf24" strokeWidth="1.5" />
          <text
            x="190"
            y="149"
            textAnchor="middle"
            fill="#fde68a"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="11.5"
            fontWeight="600"
            letterSpacing="1.5"
            filter="url(#titleShadow)"
          >
            Inspired by Pongal
          </text>
          <line x1="252" y1="145" x2="302" y2="145" stroke="#fbbf24" strokeWidth="1.5" />
        </svg>

        <p className="max-w-xs pl-2 text-sm italic leading-relaxed text-[#fff3d6] text-outline">
          Restore Nature. Awaken the Sun. Bring life back to the harvest valley.
        </p>

        {/* Primary Menu Stack */}
        <div className="flex w-64 flex-col gap-2.5 pl-1">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="gold-btn flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl px-6 py-3 text-base font-bold whitespace-nowrap shrink-0"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{hasSave ? 'New Game' : 'Play'}</span>
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="umber-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-[#fbbf24]" />
              <span>Continue Journey</span>
            </button>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="umber-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Settings className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="umber-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Users className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>Credits</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle parchment power badge tucked in top-right (matching showcase visual balance) */}
      <div className="hidden lg:flex pointer-events-none fixed right-8 top-8 w-56 flex-col items-center rounded-xl p-4 text-center parchment-panel animate-gentle-float">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#15803d]">
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
            <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z" />
          </svg>
          <span>Nature Restoration</span>
        </div>
        <p className="text-[11.5px] leading-snug text-[#4d3219]">
          Heal withered crops, grow living platforms, and awaken the Sun Crystal.
        </p>
      </div>

      {/* Clean single-line control hint along bottom safe margin */}
      <div className="flex w-full items-center justify-between text-xs text-[#fff3d6]/90 text-outline">
        <span>A / D Move · Space Jump (x2) · J Life Pulse · K Growth · L Sunlight · E Interact · Esc Pause</span>
        <span className="hidden sm:inline font-display text-[#fde68a]">A Journey of Hope, Harvest &amp; Harmony</span>
      </div>
    </div>
  );
}

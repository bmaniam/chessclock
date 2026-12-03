import React, { useEffect, useState } from 'react';
import { formatClockReadout, formatConfigShort } from '../data/presets';
import {
  ClockStatus,
  PlayerRuntimeState,
  PlayerSide,
  PlayerTimeConfig,
} from '../types/clock';

interface ClockPaddleProps {
  side: PlayerSide;
  rotated?: boolean;
  status: ClockStatus;
  isActive: boolean;
  runtime: PlayerRuntimeState;
  config: PlayerTimeConfig;
  lowTimeThresholdSec: number;
  shortcutLabel: string;
  onPress: (side: PlayerSide) => void;
}

function KingMark({ side, inverted }: { side: PlayerSide; inverted: boolean }) {
  const isWhitePiece = side === 'white';
  const strokeColor = inverted ? '#0B0E14' : '#E2E8F0';
  const fillColor = isWhitePiece
    ? inverted
      ? 'transparent'
      : '#F8FAFC'
    : inverted
      ? '#0B0E14'
      : '#0B0E14';

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2.5V6.5M10 4.5H14"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7 18.5H17L18.5 10.5C18.5 8.5 16.5 7 14.5 7.5C13.4 7.8 12.5 8.6 12 9.5C11.5 8.6 10.6 7.8 9.5 7.5C7.5 7 5.5 8.5 5.5 10.5L7 18.5Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M6 21H18"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const ClockPaddle: React.FC<ClockPaddleProps> = ({
  side,
  rotated = false,
  status,
  isActive,
  runtime,
  config,
  lowTimeThresholdSec,
  shortcutLabel,
  onPress,
}) => {
  const [visibleDelta, setVisibleDelta] = useState<string | null>(null);

  useEffect(() => {
    if (runtime.lastDeltaMs && runtime.lastDeltaMs >= 50 && runtime.lastDeltaId > 0) {
      const seconds = runtime.lastDeltaMs / 1000;
      const formatted = Number.isInteger(seconds) ? `+${seconds}s` : `+${seconds.toFixed(1)}s`;
      setVisibleDelta(formatted);
      const timer = window.setTimeout(() => {
        setVisibleDelta(null);
      }, 1150);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [runtime.lastDeltaMs, runtime.lastDeltaId]);

  const lowTimeMs = lowTimeThresholdSec * 1000;
  const isRunningActive = status === 'running' && isActive;
  const isPausedActive = status === 'paused' && isActive;
  const isFlagged = runtime.flagged;
  const isLowTime = !isFlagged && runtime.mainMs > 0 && runtime.mainMs <= lowTimeMs;
  const isSimpleDelayTicking =
    isRunningActive && config.mode === 'simple_delay' && runtime.delayRemainingMs > 0;

  const { main, tenths } = formatClockReadout(runtime.mainMs, Math.max(20_000, lowTimeMs));

  const canPress =
    status === 'idle' || (status === 'running' && isActive);

  // Surface color & high-contrast ink tokens (non-hue-only: always paired with explicit text labels)
  let surfaceClasses =
    'bg-[#141923] text-[#E2E8F0] border-[#242C3B] hover:bg-[#181F2C]';
  let subTextClasses = 'text-[#8E99AB]';
  let dividerClasses = 'text-[#4B5568]';
  let invertedIcon = false;

  if (isFlagged) {
    surfaceClasses = 'bg-[#991B1B] text-white border-[#DC2626]';
    subTextClasses = 'text-white/85';
    dividerClasses = 'text-white/50';
    invertedIcon = false;
  } else if (isRunningActive && isLowTime) {
    surfaceClasses =
      'bg-[#B91C1C] text-white border-[#EF4444] active:scale-[0.992] cursor-pointer';
    subTextClasses = 'text-white/85';
    dividerClasses = 'text-white/50';
    invertedIcon = false;
  } else if (isRunningActive) {
    surfaceClasses =
      'bg-[#E5940A] text-[#0B0E14] border-[#F5B038] active:scale-[0.992] cursor-pointer';
    subTextClasses = 'text-[#0B0E14]/75';
    dividerClasses = 'text-[#0B0E14]/40';
    invertedIcon = true;
  } else if (isPausedActive) {
    surfaceClasses = 'bg-[#1A212E] text-[#F8FAFC] border-[#E5940A]/70';
    subTextClasses = 'text-[#F5B038]';
    dividerClasses = 'text-[#64748B]';
    invertedIcon = false;
  } else if (status === 'idle') {
    surfaceClasses =
      'bg-[#141923] text-[#E2E8F0] border-[#283142] hover:bg-[#19202D] active:scale-[0.994] cursor-pointer';
  } else {
    surfaceClasses = 'bg-[#11151E] text-[#94A3B8] border-[#1E2533] cursor-default';
    subTextClasses = 'text-[#64748B]';
  }

  // Explicit state text label (WCAG non-hue-only indicator)
  let statusText = 'Waiting';
  if (isFlagged) {
    statusText = 'Time Expired · Flag Fallen';
  } else if (isRunningActive && isSimpleDelayTicking) {
    statusText = 'Delay Active';
  } else if (isRunningActive && isLowTime) {
    statusText = 'Low Time · Active';
  } else if (isRunningActive) {
    statusText = 'Active Turn';
  } else if (isPausedActive) {
    statusText = 'Paused · Next to Move';
  } else if (status === 'idle') {
    statusText = side === 'white' ? 'Tap to start Black' : 'Tap to start White';
  } else if (status === 'flagged') {
    statusText = 'Match Complete';
  } else if (status === 'paused') {
    statusText = 'Paused';
  }

  const delayProgressPct =
    config.mode === 'simple_delay' && config.incrementOrDelayMs > 0
      ? Math.max(0, Math.min(100, (runtime.delayRemainingMs / config.incrementOrDelayMs) * 100))
      : 0;

  const sideLabel = side === 'white' ? 'White' : 'Black';

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (canPress) {
          onPress(side);
        }
      }}
      onClick={(e) => {
        e.preventDefault();
      }}
      aria-label={`${sideLabel} clock, ${main}${tenths ?? ''} remaining, ${statusText}`}
      aria-pressed={isRunningActive}
      className={`paddle-surface matte-texture relative flex-1 w-full min-h-0 flex flex-col justify-between border rounded-2xl px-6 py-4 sm:px-10 sm:py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] ${surfaceClasses} ${
        rotated ? 'rotate-180' : ''
      }`}
    >
      {/* Top telemetry row: Clean unboxed metadata separated by · */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm sm:text-base font-semibold tracking-tight">
          <KingMark side={side} inverted={invertedIcon} />
          <span className="whitespace-nowrap">{sideLabel}</span>
          <span aria-hidden="true" className={dividerClasses}>
            ·
          </span>
          <span className={`font-medium text-xs sm:text-sm whitespace-nowrap ${subTextClasses}`}>
            {formatConfigShort(config)}
          </span>
        </div>

        <div
          className={`flex items-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap ${subTextClasses}`}
        >
          <span className="clock-numerals">Moves {runtime.movesCompleted}</span>
          <span aria-hidden="true" className={dividerClasses}>
            ·
          </span>
          <span>{statusText}</span>
        </div>
      </div>

      {/* Center focal anchor: Massive tabular clock readout */}
      <div className="w-full max-w-5xl mx-auto flex flex-col items-center justify-center my-auto py-1">
        <div className="relative flex items-baseline justify-center">
          <span
            className="clock-numerals font-bold leading-none tracking-[-0.04em]"
            style={{ fontSize: 'clamp(3.75rem, 13vw, 8.75rem)' }}
          >
            {main}
          </span>
          {tenths && (
            <span
              className="clock-numerals font-semibold leading-none tracking-[-0.02em] opacity-85"
              style={{ fontSize: 'clamp(2rem, 6.2vw, 4.25rem)' }}
            >
              {tenths}
            </span>
          )}

          {/* Transient Fischer increment / Bronstein refund confirmation */}
          {visibleDelta && (
            <span
              className={`clock-numerals absolute -right-12 sm:-right-16 top-2 text-sm sm:text-lg font-semibold ${
                invertedIcon ? 'text-[#0B0E14]/80' : 'text-[#F5A623]'
              }`}
            >
              {visibleDelta}
            </span>
          )}
        </div>

        {/* Simple Delay sub-bar (visible when simple delay mode is configured) */}
        {config.mode === 'simple_delay' && config.incrementOrDelayMs > 0 && (
          <div className="mt-3 sm:mt-4 w-48 sm:w-64 flex flex-col items-center gap-1.5">
            <div className={`clock-numerals text-xs sm:text-sm font-medium ${subTextClasses}`}>
              {isSimpleDelayTicking
                ? `Delay ${(runtime.delayRemainingMs / 1000).toFixed(1)}s`
                : isRunningActive
                  ? 'Delay elapsed'
                  : `Delay ${(config.incrementOrDelayMs / 1000).toFixed(0)}s ready`}
            </div>
            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                invertedIcon ? 'bg-[#0B0E14]/20' : 'bg-[#283142]'
              }`}
            >
              <div
                className={`h-full rounded-full ${
                  invertedIcon ? 'bg-[#0B0E14]' : 'bg-[#F5A623]'
                }`}
                style={{
                  width: `${isRunningActive ? delayProgressPct : 100}%`,
                  opacity: isRunningActive && !isSimpleDelayTicking ? 0.25 : 1,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom quiet mechanical hint row */}
      <div
        className={`w-full max-w-5xl mx-auto flex items-center justify-between text-xs font-medium ${subTextClasses}`}
      >
        <span className="truncate">
          {isRunningActive
            ? 'Tap anywhere on panel to end turn'
            : status === 'idle'
              ? 'Ready for opening move'
              : isFlagged
                ? `${sideLabel} ran out of time`
                : 'Clock paused'}
        </span>
        <span className="hidden sm:inline clock-numerals whitespace-nowrap shrink-0">
          Key {shortcutLabel}
        </span>
      </div>
    </button>
  );
};

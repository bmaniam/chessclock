import React, { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Clock,
  History,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ClockStatus, TimeControlPreset } from '../types/clock';

interface ControlConsoleProps {
  preset: TimeControlPreset;
  status: ClockStatus;
  moveCount: number;
  audioEnabled: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  onSwapSides: () => void;
  onOpenTimeControls: () => void;
  onOpenHistory: () => void;
  onOpenArbiter: () => void;
  onOpenShortcuts: () => void;
  onToggleAudio: () => void;
}

export const ControlConsole: React.FC<ControlConsoleProps> = ({
  preset,
  status,
  moveCount,
  audioEnabled,
  onTogglePause,
  onReset,
  onSwapSides,
  onOpenTimeControls,
  onOpenHistory,
  onOpenArbiter,
  onOpenShortcuts,
  onToggleAudio,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return undefined;
    const t = window.setTimeout(() => setConfirmReset(false), 3200);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  useEffect(() => {
    if (status === 'idle') {
      setConfirmReset(false);
    }
  }, [status]);

  const handleResetClick = () => {
    if (status === 'idle') {
      onReset();
      return;
    }
    if (status === 'flagged' || moveCount === 0) {
      onReset();
      setConfirmReset(false);
      return;
    }
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onReset();
  };

  const iconBtnBase =
    'min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] cursor-pointer';

  return (
    <div className="w-full shrink-0 py-2">
      <div className="w-full max-w-5xl mx-auto bg-[#1B2230] border border-[#283142] rounded-2xl px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2">
        {/* Left Zone: Brand & Active Preset */}
        <div className="hidden lg:flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            ChronoGambit
          </span>
          <span aria-hidden="true" className="text-[#4B5568]">
            ·
          </span>
          <span className="text-xs font-medium text-[#8E99AB] truncate max-w-[180px]">
            {preset.name}
          </span>
        </div>

        {/* Center Zone: Primary Match Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {status === 'flagged' ? (
            <button
              type="button"
              onClick={onReset}
              className={`${iconBtnBase} bg-[#E5940A] text-[#0B0E14] font-semibold hover:bg-[#F5A623] px-4`}
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Rematch</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={status === 'running' ? 'Pause clocks' : 'Start or resume clocks'}
              className={`${iconBtnBase} ${
                status === 'running'
                  ? 'bg-[#263042] text-[#F8FAFC] hover:bg-[#313E54]'
                  : 'bg-[#E5940A] text-[#0B0E14] font-semibold hover:bg-[#F5A623]'
              } px-3.5 sm:px-4`}
            >
              {status === 'running' ? (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {status === 'paused' ? 'Resume' : 'Start'}
                  </span>
                </>
              )}
            </button>
          )}

          {status !== 'flagged' && (
            <button
              type="button"
              onClick={handleResetClick}
              aria-label={confirmReset ? 'Confirm reset match' : 'Reset clocks'}
              className={`${iconBtnBase} ${
                confirmReset
                  ? 'bg-[#B91C1C] text-white hover:bg-[#DC2626]'
                  : 'text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white'
              }`}
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className={confirmReset ? 'inline' : 'hidden md:inline'}>
                {confirmReset ? 'Confirm Reset' : 'Reset'}
              </span>
            </button>
          )}

          {status === 'idle' && (
            <button
              type="button"
              onClick={onSwapSides}
              aria-label="Swap White and Black sides"
              title="Swap White and Black seats"
              className={`${iconBtnBase} text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white`}
            >
              <ArrowUpDown className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Swap</span>
            </button>
          )}

          {status === 'paused' && (
            <button
              type="button"
              onClick={onOpenArbiter}
              aria-label="Adjust player times"
              className={`${iconBtnBase} text-[#F5B038] bg-[#E5940A]/12 hover:bg-[#E5940A]/20 border border-[#E5940A]/30`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Adjust Time</span>
            </button>
          )}
        </div>

        {/* Right Zone: Time Controls, History, Audio & Shortcuts */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onOpenTimeControls}
            aria-label="Open time controls"
            title="Time Controls (T)"
            className={`${iconBtnBase} text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Time</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="Open move history log"
            title="Move History (H)"
            className={`${iconBtnBase} text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Log</span>
            {moveCount > 0 && (
              <span className="clock-numerals text-xs text-[#8E99AB]">{moveCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={audioEnabled ? 'Mute Audio (M)' : 'Enable Audio (M)'}
            className={`${iconBtnBase} ${
              audioEnabled
                ? 'text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white'
                : 'text-[#64748B] hover:bg-[#252E3F] hover:text-[#CBD5E1]'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="w-4 h-4 shrink-0" />
            ) : (
              <VolumeX className="w-4 h-4 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Audio settings and keyboard shortcuts"
            title="Shortcuts & Audio Settings"
            className={`${iconBtnBase} text-[#CBD5E1] hover:bg-[#252E3F] hover:text-white`}
          >
            <Keyboard className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};

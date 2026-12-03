import { PlayerTimeConfig, TimeControlPreset, TimingMode } from '../types/clock';

const MIN = 60_000;
const SEC = 1_000;

function symmetricPreset(
  id: string,
  name: string,
  category: TimeControlPreset['category'],
  baseMin: number,
  incSec: number,
  mode: TimingMode
): TimeControlPreset {
  const cfg: PlayerTimeConfig = {
    baseMs: baseMin * MIN,
    incrementOrDelayMs: incSec * SEC,
    mode,
  };
  return {
    id,
    name,
    category,
    isAsymmetric: false,
    white: { ...cfg },
    black: { ...cfg },
  };
}

export const BUILTIN_PRESETS: TimeControlPreset[] = [
  // Bullet
  symmetricPreset('bullet-1-0', '1 + 0', 'Bullet', 1, 0, 'sudden_death'),
  symmetricPreset('bullet-1-1', '1 + 1', 'Bullet', 1, 1, 'fischer'),
  symmetricPreset('bullet-2-1', '2 + 1', 'Bullet', 2, 1, 'fischer'),

  // Blitz
  symmetricPreset('blitz-3-0', '3 + 0', 'Blitz', 3, 0, 'sudden_death'),
  symmetricPreset('blitz-3-2', '3 + 2', 'Blitz', 3, 2, 'fischer'),
  symmetricPreset('blitz-5-0', '5 + 0', 'Blitz', 5, 0, 'sudden_death'),
  symmetricPreset('blitz-5-3', '5 + 3', 'Blitz', 5, 3, 'fischer'),

  // Rapid
  symmetricPreset('rapid-10-0', '10 + 0', 'Rapid', 10, 0, 'sudden_death'),
  symmetricPreset('rapid-10-5', '10 + 5', 'Rapid', 10, 5, 'fischer'),
  symmetricPreset('rapid-15-10', '15 + 10', 'Rapid', 15, 10, 'fischer'),

  // Classical
  symmetricPreset('classical-30-0', '30 + 0', 'Classical', 30, 0, 'sudden_death'),
  symmetricPreset('classical-30-20', '30 + 20', 'Classical', 30, 20, 'fischer'),
  symmetricPreset('classical-90-30', '90 + 30', 'Classical', 90, 30, 'fischer'),

  // Delay Modes (USCF Simple & Bronstein)
  symmetricPreset('delay-5-3-simple', '5m · 3s Simple', 'Delay', 5, 3, 'simple_delay'),
  symmetricPreset('delay-10-5-bronstein', '10m · 5s Bronstein', 'Delay', 10, 5, 'bronstein'),
  symmetricPreset('delay-30-5-simple', '30m · 5s USCF', 'Delay', 30, 5, 'simple_delay'),

  // Asymmetric Handicaps
  {
    id: 'handicap-armageddon-5-4',
    name: 'Armageddon 5 vs 4',
    category: 'Handicap',
    isAsymmetric: true,
    white: { baseMs: 5 * MIN, incrementOrDelayMs: 0, mode: 'sudden_death' },
    black: { baseMs: 4 * MIN, incrementOrDelayMs: 0, mode: 'sudden_death' },
  },
  {
    id: 'handicap-odds-5-1',
    name: 'Time Odds 5 vs 1',
    category: 'Handicap',
    isAsymmetric: true,
    white: { baseMs: 5 * MIN, incrementOrDelayMs: 0, mode: 'sudden_death' },
    black: { baseMs: 1 * MIN, incrementOrDelayMs: 0, mode: 'sudden_death' },
  },
  {
    id: 'handicap-odds-10-3',
    name: 'Club Odds 10 vs 3',
    category: 'Handicap',
    isAsymmetric: true,
    white: { baseMs: 10 * MIN, incrementOrDelayMs: 2 * SEC, mode: 'fischer' },
    black: { baseMs: 3 * MIN, incrementOrDelayMs: 2 * SEC, mode: 'fischer' },
  },
];

export const DEFAULT_PRESET =
  BUILTIN_PRESETS.find((p) => p.id === 'blitz-5-3') ?? BUILTIN_PRESETS[0];

export function getTimingModeLabel(mode: TimingMode): string {
  switch (mode) {
    case 'fischer':
      return 'Fischer';
    case 'bronstein':
      return 'Bronstein';
    case 'simple_delay':
      return 'Simple Delay';
    case 'sudden_death':
      return 'Sudden Death';
  }
}

export function getTimingModeDescription(mode: TimingMode): string {
  switch (mode) {
    case 'fischer':
      return 'Adds the full increment to your clock after every completed move.';
    case 'bronstein':
      return 'Main clock runs immediately; refunds time spent up to the delay cap after your move.';
    case 'simple_delay':
      return 'A dedicated delay countdown runs before your main clock ticks; unused delay is not banked.';
    case 'sudden_death':
      return 'Pure countdown with no increment or delay added per move.';
  }
}

export function formatConfigShort(cfg: PlayerTimeConfig): string {
  const totalSec = Math.round(cfg.baseMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  let baseStr = '';
  if (hours > 0) {
    baseStr = mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
  } else if (mins > 0 && secs > 0) {
    baseStr = `${mins}m${secs}s`;
  } else if (mins > 0) {
    baseStr = `${mins}m`;
  } else {
    baseStr = `${secs}s`;
  }

  const incSec = Math.round(cfg.incrementOrDelayMs / 1000);
  if (cfg.mode === 'sudden_death' || incSec === 0) {
    return `${baseStr} Sudden Death`;
  }
  if (cfg.mode === 'fischer') {
    return `${baseStr} + ${incSec}s Fischer`;
  }
  if (cfg.mode === 'bronstein') {
    return `${baseStr} · ${incSec}s Bronstein`;
  }
  return `${baseStr} · ${incSec}s Delay`;
}

export function formatPresetSummary(preset: TimeControlPreset): string {
  if (!preset.isAsymmetric) {
    return formatConfigShort(preset.white);
  }
  return `W: ${formatConfigShort(preset.white)} / B: ${formatConfigShort(preset.black)}`;
}

/**
 * Formats remaining clock time with crisp tabular formatting.
 * Switches to tenths of a second below the low-time threshold (or 20s).
 */
export function formatClockReadout(
  ms: number,
  showTenthsThresholdMs: number = 20_000
): { main: string; tenths: string | null } {
  const clamped = Math.max(0, ms);
  if (clamped === 0) {
    return { main: '0:00', tenths: '.0' };
  }

  if (clamped < showTenthsThresholdMs) {
    const totalTenths = Math.ceil(clamped / 100);
    const secs = Math.floor(totalTenths / 10);
    const tenthsDigit = totalTenths % 10;
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return {
      main: `${mins}:${remSecs.toString().padStart(2, '0')}`,
      tenths: `.${tenthsDigit}`,
    };
  }

  const totalSecs = Math.ceil(clamped / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  if (hours > 0) {
    return {
      main: `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
      tenths: null,
    };
  }
  return {
    main: `${mins}:${secs.toString().padStart(2, '0')}`,
    tenths: null,
  };
}

export function formatMoveDuration(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 60_000) {
    return `${(clamped / 1000).toFixed(1)}s`;
  }
  const totalSec = Math.floor(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const remSec = ((clamped % 60_000) / 1000).toFixed(1).padStart(4, '0');
  return `${mins}m ${remSec}s`;
}

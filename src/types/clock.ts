export type TimingMode = 'fischer' | 'bronstein' | 'simple_delay' | 'sudden_death';

export type PlayerSide = 'white' | 'black';

export type PresetCategory =
  | 'Bullet'
  | 'Blitz'
  | 'Rapid'
  | 'Classical'
  | 'Delay'
  | 'Handicap'
  | 'Custom';

export interface PlayerTimeConfig {
  baseMs: number;
  incrementOrDelayMs: number;
  mode: TimingMode;
}

export interface TimeControlPreset {
  id: string;
  name: string;
  category: PresetCategory;
  isAsymmetric: boolean;
  white: PlayerTimeConfig;
  black: PlayerTimeConfig;
  isCustom?: boolean;
}

export type ClockStatus = 'idle' | 'running' | 'paused' | 'flagged';

export interface PlayerRuntimeState {
  mainMs: number;
  delayRemainingMs: number;
  turnStartMainMs: number;
  movesCompleted: number;
  flagged: boolean;
  lastDeltaMs: number | null;
  lastDeltaId: number;
}

export interface MoveRecord {
  id: number;
  ply: number;
  moveNumber: number;
  side: PlayerSide;
  durationMs: number;
  deltaAppliedMs: number;
  remainingAfterMs: number;
  mode: TimingMode;
}

export interface AudioSettings {
  enabled: boolean;
  clickSounds: boolean;
  lowTimeAlerts: boolean;
  lowTimeThresholdSec: 10 | 20 | 30;
}

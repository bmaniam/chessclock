import { useCallback, useEffect, useRef, useState } from 'react';
import { BUILTIN_PRESETS, DEFAULT_PRESET } from '../data/presets';
import {
  AudioSettings,
  ClockStatus,
  MoveRecord,
  PlayerRuntimeState,
  PlayerSide,
  TimeControlPreset,
} from '../types/clock';
import { audioEngine } from '../utils/audio';

const STORAGE_KEYS = {
  CUSTOM_PRESETS: 'chronogambit_custom_presets_v1',
  ACTIVE_PRESET_ID: 'chronogambit_active_preset_v1',
  AUDIO_SETTINGS: 'chronogambit_audio_settings_v1',
  TOP_SIDE: 'chronogambit_top_side_v1',
};

const DEFAULT_AUDIO: AudioSettings = {
  enabled: true,
  clickSounds: true,
  lowTimeAlerts: true,
  lowTimeThresholdSec: 20,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createInitialPlayers(preset: TimeControlPreset): Record<PlayerSide, PlayerRuntimeState> {
  return {
    white: {
      mainMs: preset.white.baseMs,
      delayRemainingMs:
        preset.white.mode === 'simple_delay' ? preset.white.incrementOrDelayMs : 0,
      turnStartMainMs: preset.white.baseMs,
      movesCompleted: 0,
      flagged: false,
      lastDeltaMs: null,
      lastDeltaId: 0,
    },
    black: {
      mainMs: preset.black.baseMs,
      delayRemainingMs:
        preset.black.mode === 'simple_delay' ? preset.black.incrementOrDelayMs : 0,
      turnStartMainMs: preset.black.baseMs,
      movesCompleted: 0,
      flagged: false,
      lastDeltaMs: null,
      lastDeltaId: 0,
    },
  };
}

export function useChessClock() {
  const [customPresets, setCustomPresets] = useState<TimeControlPreset[]>(() =>
    loadJson<TimeControlPreset[]>(STORAGE_KEYS.CUSTOM_PRESETS, [])
  );

  const [activePreset, setActivePreset] = useState<TimeControlPreset>(() => {
    const savedId = loadJson<string | null>(STORAGE_KEYS.ACTIVE_PRESET_ID, null);
    const savedCustom = loadJson<TimeControlPreset[]>(STORAGE_KEYS.CUSTOM_PRESETS, []);
    const all = [...BUILTIN_PRESETS, ...savedCustom];
    return all.find((p) => p.id === savedId) ?? DEFAULT_PRESET;
  });

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    loadJson<AudioSettings>(STORAGE_KEYS.AUDIO_SETTINGS, DEFAULT_AUDIO)
  );

  const [topSide, setTopSide] = useState<PlayerSide>(() =>
    loadJson<PlayerSide>(STORAGE_KEYS.TOP_SIDE, 'black')
  );

  const [status, setStatus] = useState<ClockStatus>('idle');
  const [activeSide, setActiveSide] = useState<PlayerSide | null>(null);
  const [players, setPlayers] = useState<Record<PlayerSide, PlayerRuntimeState>>(() =>
    createInitialPlayers(activePreset)
  );
  const [moves, setMoves] = useState<MoveRecord[]>([]);

  // Authoritative mutable refs for zero-drift rAF timing and synchronous tap handling
  const statusRef = useRef<ClockStatus>(status);
  const activeSideRef = useRef<PlayerSide | null>(activeSide);
  const playersRef = useRef<Record<PlayerSide, PlayerRuntimeState>>(players);
  const presetRef = useRef<TimeControlPreset>(activePreset);
  const audioRef = useRef<AudioSettings>(audioSettings);
  const lastFrameTimeRef = useRef<number | null>(null);
  const turnElapsedMsRef = useRef<number>(0);
  const plyCounterRef = useRef<number>(0);
  const deltaIdCounterRef = useRef<number>(0);
  const alertedThresholdRef = useRef<Record<PlayerSide, { primary: boolean; tenSec: boolean }>>({
    white: { primary: false, tenSec: false },
    black: { primary: false, tenSec: false },
  });

  statusRef.current = status;
  activeSideRef.current = activeSide;
  presetRef.current = activePreset;
  audioRef.current = audioSettings;

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_PRESETS, JSON.stringify(customPresets));
    } catch {
      // Ignore storage quota errors
    }
  }, [customPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_PRESET_ID, JSON.stringify(activePreset.id));
    } catch {
      // Ignore
    }
  }, [activePreset.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AUDIO_SETTINGS, JSON.stringify(audioSettings));
    } catch {
      // Ignore
    }
  }, [audioSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TOP_SIDE, JSON.stringify(topSide));
    } catch {
      // Ignore
    }
  }, [topSide]);

  // Screen Wake Lock during active play
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (status !== 'running' || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
        return;
      }
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void sentinel.release();
        } else {
          wakeLock = sentinel;
        }
      } catch {
        // Wake lock unsupported or denied in iframe
      }
    };

    void acquire();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && statusRef.current === 'running') {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (wakeLock) {
        void wakeLock.release();
      }
    };
  }, [status]);

  /**
   * Advances the active player's clock by exact elapsed milliseconds since lastFrameTimeRef.
   * Returns true if the player flagged on this advance.
   */
  const advanceActiveClock = useCallback((now: number): boolean => {
    if (statusRef.current !== 'running' || !activeSideRef.current) {
      return false;
    }

    const side = activeSideRef.current;
    const prevTime = lastFrameTimeRef.current ?? now;
    const dt = Math.max(0, now - prevTime);
    lastFrameTimeRef.current = now;

    if (dt === 0) return false;

    const currentPlayers = playersRef.current;
    const player = currentPlayers[side];
    const cfg = presetRef.current[side];

    turnElapsedMsRef.current += dt;

    let nextMainMs = player.mainMs;
    let nextDelayMs = player.delayRemainingMs;

    if (cfg.mode === 'simple_delay' && nextDelayMs > 0) {
      if (dt <= nextDelayMs) {
        nextDelayMs -= dt;
      } else {
        const overflow = dt - nextDelayMs;
        nextDelayMs = 0;
        nextMainMs -= overflow;
      }
    } else {
      nextMainMs -= dt;
    }

    // Check low-time audible alerts
    const audio = audioRef.current;
    if (audio.enabled && audio.lowTimeAlerts && nextMainMs > 0) {
      const primaryMs = audio.lowTimeThresholdSec * 1000;
      const alertState = alertedThresholdRef.current[side];

      if (nextMainMs <= primaryMs && !alertState.primary && cfg.baseMs > primaryMs) {
        alertState.primary = true;
        audioEngine.playLowTimeAlert();
      }
      if (
        audio.lowTimeThresholdSec > 10 &&
        nextMainMs <= 10_000 &&
        !alertState.tenSec &&
        cfg.baseMs > 10_000
      ) {
        alertState.tenSec = true;
        audioEngine.playLowTimeAlert();
      }
    }

    if (nextMainMs <= 0) {
      const updated: Record<PlayerSide, PlayerRuntimeState> = {
        ...currentPlayers,
        [side]: {
          ...player,
          mainMs: 0,
          delayRemainingMs: 0,
          flagged: true,
        },
      };
      playersRef.current = updated;
      setPlayers(updated);
      statusRef.current = 'flagged';
      setStatus('flagged');
      lastFrameTimeRef.current = null;
      if (audioRef.current.enabled) {
        audioEngine.playFlagFall();
      }
      return true;
    }

    const updated: Record<PlayerSide, PlayerRuntimeState> = {
      ...currentPlayers,
      [side]: {
        ...player,
        mainMs: nextMainMs,
        delayRemainingMs: nextDelayMs,
      },
    };
    playersRef.current = updated;
    setPlayers(updated);
    return false;
  }, []);

  // High-frequency requestAnimationFrame loop while running
  useEffect(() => {
    if (status !== 'running') {
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      const flagged = advanceActiveClock(now);
      if (!flagged && statusRef.current === 'running') {
        rafId = requestAnimationFrame(tick);
      }
    };

    lastFrameTimeRef.current = performance.now();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [status, advanceActiveClock]);

  const startTurnFor = useCallback((sideToRun: PlayerSide) => {
    const now = performance.now();
    const cfg = presetRef.current[sideToRun];
    const current = playersRef.current;

    const updated: Record<PlayerSide, PlayerRuntimeState> = {
      ...current,
      [sideToRun]: {
        ...current[sideToRun],
        delayRemainingMs: cfg.mode === 'simple_delay' ? cfg.incrementOrDelayMs : 0,
        turnStartMainMs: current[sideToRun].mainMs,
      },
    };

    playersRef.current = updated;
    setPlayers(updated);
    activeSideRef.current = sideToRun;
    setActiveSide(sideToRun);
    statusRef.current = 'running';
    setStatus('running');
    lastFrameTimeRef.current = now;
    turnElapsedMsRef.current = 0;
  }, []);

  /**
   * Called when a player presses their clock paddle (or keyboard trigger).
   */
  const pressPaddle = useCallback(
    (pressedSide: PlayerSide) => {
      const currentStatus = statusRef.current;
      if (currentStatus === 'flagged' || currentStatus === 'paused') {
        return;
      }

      const oppositeSide: PlayerSide = pressedSide === 'white' ? 'black' : 'white';

      // Idle state: pressing a paddle starts the opponent's clock (just like a physical clock)
      if (currentStatus === 'idle') {
        if (audioRef.current.enabled && audioRef.current.clickSounds) {
          audioEngine.playSwitchClick(pressedSide);
        }
        startTurnFor(oppositeSide);
        return;
      }

      // Running state: only the currently active player can press their own paddle
      if (activeSideRef.current !== pressedSide) {
        return;
      }

      const now = performance.now();
      const flagged = advanceActiveClock(now);
      if (flagged) return;

      const currentPlayers = playersRef.current;
      const finishedPlayer = currentPlayers[pressedSide];
      const finishedCfg = presetRef.current[pressedSide];
      const nextCfg = presetRef.current[oppositeSide];
      const elapsedMs = turnElapsedMsRef.current;

      // Apply increment or Bronstein refund
      let newMainMs = finishedPlayer.mainMs;
      let deltaAppliedMs = 0;

      if (finishedCfg.mode === 'fischer' && finishedCfg.incrementOrDelayMs > 0) {
        deltaAppliedMs = finishedCfg.incrementOrDelayMs;
        newMainMs = finishedPlayer.mainMs + deltaAppliedMs;
      } else if (finishedCfg.mode === 'bronstein' && finishedCfg.incrementOrDelayMs > 0) {
        const refund = Math.min(elapsedMs, finishedCfg.incrementOrDelayMs);
        const cappedMain = Math.min(finishedPlayer.turnStartMainMs, finishedPlayer.mainMs + refund);
        deltaAppliedMs = Math.max(0, cappedMain - finishedPlayer.mainMs);
        newMainMs = cappedMain;
      }

      // Re-arm low time alert if Fischer increment pushed time cleanly back above threshold
      const primaryMs = audioRef.current.lowTimeThresholdSec * 1000;
      if (newMainMs > primaryMs + 2500) {
        alertedThresholdRef.current[pressedSide].primary = false;
      }
      if (newMainMs > 12_500) {
        alertedThresholdRef.current[pressedSide].tenSec = false;
      }

      deltaIdCounterRef.current += 1;
      plyCounterRef.current += 1;
      const ply = plyCounterRef.current;
      const nextMovesCompleted = finishedPlayer.movesCompleted + 1;

      const updated: Record<PlayerSide, PlayerRuntimeState> = {
        ...currentPlayers,
        [pressedSide]: {
          ...finishedPlayer,
          mainMs: newMainMs,
          delayRemainingMs: 0,
          movesCompleted: nextMovesCompleted,
          lastDeltaMs: deltaAppliedMs > 0 ? deltaAppliedMs : null,
          lastDeltaId: deltaAppliedMs > 0 ? deltaIdCounterRef.current : finishedPlayer.lastDeltaId,
        },
        [oppositeSide]: {
          ...currentPlayers[oppositeSide],
          delayRemainingMs:
            nextCfg.mode === 'simple_delay' ? nextCfg.incrementOrDelayMs : 0,
          turnStartMainMs: currentPlayers[oppositeSide].mainMs,
        },
      };

      playersRef.current = updated;
      setPlayers(updated);

      const moveRecord: MoveRecord = {
        id: ply,
        ply,
        moveNumber: Math.ceil(ply / 2),
        side: pressedSide,
        durationMs: elapsedMs,
        deltaAppliedMs,
        remainingAfterMs: newMainMs,
        mode: finishedCfg.mode,
      };
      setMoves((prev) => [...prev, moveRecord]);

      activeSideRef.current = oppositeSide;
      setActiveSide(oppositeSide);
      lastFrameTimeRef.current = now;
      turnElapsedMsRef.current = 0;

      if (audioRef.current.enabled && audioRef.current.clickSounds) {
        audioEngine.playSwitchClick(pressedSide);
      }
    },
    [advanceActiveClock, startTurnFor]
  );

  /**
   * Switches active turn (e.g. Space / Enter shortcut) or starts White's clock if idle.
   */
  const switchActiveTurn = useCallback(() => {
    if (statusRef.current === 'idle') {
      if (audioRef.current.enabled && audioRef.current.clickSounds) {
        audioEngine.playSwitchClick('black');
      }
      startTurnFor('white');
      return;
    }
    if (statusRef.current === 'running' && activeSideRef.current) {
      pressPaddle(activeSideRef.current);
    }
  }, [pressPaddle, startTurnFor]);

  const togglePause = useCallback(() => {
    const currentStatus = statusRef.current;
    if (currentStatus === 'flagged') return;

    if (currentStatus === 'idle') {
      if (audioRef.current.enabled && audioRef.current.clickSounds) {
        audioEngine.playSwitchClick('black');
      }
      startTurnFor('white');
      return;
    }

    if (currentStatus === 'running') {
      const flagged = advanceActiveClock(performance.now());
      if (flagged) return;
      statusRef.current = 'paused';
      setStatus('paused');
      lastFrameTimeRef.current = null;
      if (audioRef.current.enabled) {
        audioEngine.playPauseCue(true);
      }
      return;
    }

    if (currentStatus === 'paused') {
      lastFrameTimeRef.current = performance.now();
      statusRef.current = 'running';
      setStatus('running');
      if (audioRef.current.enabled) {
        audioEngine.playPauseCue(false);
      }
    }
  }, [advanceActiveClock, startTurnFor]);

  const pauseIfRunning = useCallback(() => {
    if (statusRef.current === 'running') {
      const flagged = advanceActiveClock(performance.now());
      if (flagged) return;
      statusRef.current = 'paused';
      setStatus('paused');
      lastFrameTimeRef.current = null;
    }
  }, [advanceActiveClock]);

  const resetMatch = useCallback((overridePreset?: TimeControlPreset) => {
    const target = overridePreset ?? presetRef.current;
    const fresh = createInitialPlayers(target);
    playersRef.current = fresh;
    setPlayers(fresh);
    statusRef.current = 'idle';
    setStatus('idle');
    activeSideRef.current = null;
    setActiveSide(null);
    lastFrameTimeRef.current = null;
    turnElapsedMsRef.current = 0;
    plyCounterRef.current = 0;
    alertedThresholdRef.current = {
      white: { primary: false, tenSec: false },
      black: { primary: false, tenSec: false },
    };
    setMoves([]);
  }, []);

  const selectPreset = useCallback(
    (preset: TimeControlPreset) => {
      presetRef.current = preset;
      setActivePreset(preset);
      resetMatch(preset);
    },
    [resetMatch]
  );

  const saveCustomPreset = useCallback((preset: TimeControlPreset) => {
    setCustomPresets((prev) => {
      const exists = prev.some((p) => p.id === preset.id);
      if (exists) {
        return prev.map((p) => (p.id === preset.id ? preset : p));
      }
      return [preset, ...prev];
    });
  }, []);

  const deleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const swapSides = useCallback(() => {
    setTopSide((prev) => (prev === 'black' ? 'white' : 'black'));
  }, []);

  const updatePlayerTimeArbiter = useCallback((whiteMs: number, blackMs: number) => {
    const safeWhite = Math.max(1_000, whiteMs);
    const safeBlack = Math.max(1_000, blackMs);
    const current = playersRef.current;
    const updated: Record<PlayerSide, PlayerRuntimeState> = {
      white: {
        ...current.white,
        mainMs: safeWhite,
        turnStartMainMs: safeWhite,
        flagged: false,
      },
      black: {
        ...current.black,
        mainMs: safeBlack,
        turnStartMainMs: safeBlack,
        flagged: false,
      },
    };
    playersRef.current = updated;
    setPlayers(updated);

    // Re-evaluate alert flags based on new arbiter times
    const primaryMs = audioRef.current.lowTimeThresholdSec * 1000;
    alertedThresholdRef.current = {
      white: { primary: safeWhite <= primaryMs, tenSec: safeWhite <= 10_000 },
      black: { primary: safeBlack <= primaryMs, tenSec: safeBlack <= 10_000 },
    };

    if (statusRef.current === 'flagged') {
      statusRef.current = 'paused';
      setStatus('paused');
    }
  }, []);

  const toggleAudioEnabled = useCallback(() => {
    setAudioSettings((prev) => ({ ...prev, enabled: !prev.enabled }));
  }, []);

  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setAudioSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    allPresets: [...BUILTIN_PRESETS, ...customPresets],
    customPresets,
    activePreset,
    audioSettings,
    topSide,
    bottomSide: (topSide === 'black' ? 'white' : 'black') as PlayerSide,
    status,
    activeSide,
    players,
    moves,
    pressPaddle,
    switchActiveTurn,
    togglePause,
    pauseIfRunning,
    resetMatch,
    selectPreset,
    saveCustomPreset,
    deleteCustomPreset,
    swapSides,
    updatePlayerTimeArbiter,
    toggleAudioEnabled,
    updateAudioSettings,
  };
}

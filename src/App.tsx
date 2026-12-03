/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ArbiterModal } from './components/ArbiterModal';
import { ClockPaddle } from './components/ClockPaddle';
import { ControlConsole } from './components/ControlConsole';
import { MoveHistoryDrawer } from './components/MoveHistoryDrawer';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TimeControlDrawer } from './components/TimeControlDrawer';
import { useChessClock } from './hooks/useChessClock';

type ActiveOverlay = 'none' | 'time' | 'history' | 'arbiter' | 'shortcuts';

export default function App() {
  const clock = useChessClock();
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');

  const openTimeControls = () => {
    clock.pauseIfRunning();
    setOverlay('time');
  };

  const openArbiter = () => {
    clock.pauseIfRunning();
    setOverlay('arbiter');
  };

  // Global keyboard shortcuts (automatically suspended when typing inside inputs or modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (overlay !== 'none') {
          e.preventDefault();
          setOverlay('none');
        }
        return;
      }

      if (isEditingInput || e.metaKey || e.ctrlKey || e.altKey || e.repeat) {
        return;
      }

      const lower = e.key.toLowerCase();

      if (lower === 't') {
        e.preventDefault();
        if (overlay === 'time') {
          setOverlay('none');
        } else {
          clock.pauseIfRunning();
          setOverlay('time');
        }
        return;
      }

      if (lower === 'h') {
        e.preventDefault();
        setOverlay((prev) => (prev === 'history' ? 'none' : 'history'));
        return;
      }

      if (lower === 'm') {
        e.preventDefault();
        clock.toggleAudioEnabled();
        return;
      }

      // Suspend gameplay hotkeys while any modal/drawer is open
      if (overlay !== 'none') {
        return;
      }

      if (e.code === 'Space' || e.key === 'Enter') {
        // Avoid double-triggering if a toolbar button is currently focused
        if (target instanceof HTMLButtonElement && !target.classList.contains('paddle-surface')) {
          return;
        }
        e.preventDefault();
        clock.switchActiveTurn();
      } else if (lower === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        clock.pressPaddle(clock.topSide);
      } else if (lower === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        clock.pressPaddle(clock.bottomSide);
      } else if (lower === 'p') {
        e.preventDefault();
        clock.togglePause();
      } else if (lower === 'r') {
        if (clock.status === 'paused' || clock.status === 'flagged' || clock.status === 'idle') {
          e.preventDefault();
          clock.resetMatch();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clock, overlay]);

  return (
    <main className="h-dvh w-screen overflow-hidden bg-[#0B0E14] text-[#E2E8F0] flex flex-col p-2.5 sm:p-4">
      {/* Top Player Clock Paddle — Permanently rotated 180° for opposite-facing table play */}
      <ClockPaddle
        side={clock.topSide}
        rotated={true}
        status={clock.status}
        isActive={clock.activeSide === clock.topSide}
        runtime={clock.players[clock.topSide]}
        config={clock.activePreset[clock.topSide]}
        lowTimeThresholdSec={clock.audioSettings.lowTimeThresholdSec}
        shortcutLabel="W / ↑"
        onPress={clock.pressPaddle}
      />

      {/* Center Machined Hardware Control Console */}
      <ControlConsole
        preset={clock.activePreset}
        status={clock.status}
        moveCount={clock.moves.length}
        audioEnabled={clock.audioSettings.enabled}
        onTogglePause={clock.togglePause}
        onReset={() => clock.resetMatch()}
        onSwapSides={clock.swapSides}
        onOpenTimeControls={openTimeControls}
        onOpenHistory={() => setOverlay('history')}
        onOpenArbiter={openArbiter}
        onOpenShortcuts={() => setOverlay('shortcuts')}
        onToggleAudio={clock.toggleAudioEnabled}
      />

      {/* Bottom Player Clock Paddle — Upright 0° */}
      <ClockPaddle
        side={clock.bottomSide}
        rotated={false}
        status={clock.status}
        isActive={clock.activeSide === clock.bottomSide}
        runtime={clock.players[clock.bottomSide]}
        config={clock.activePreset[clock.bottomSide]}
        lowTimeThresholdSec={clock.audioSettings.lowTimeThresholdSec}
        shortcutLabel="S / ↓"
        onPress={clock.pressPaddle}
      />

      {/* Drawers & Modals */}
      <TimeControlDrawer
        open={overlay === 'time'}
        presets={clock.allPresets}
        activePreset={clock.activePreset}
        onClose={() => setOverlay('none')}
        onSelectPreset={clock.selectPreset}
        onSaveCustomPreset={clock.saveCustomPreset}
        onDeleteCustomPreset={clock.deleteCustomPreset}
      />

      <MoveHistoryDrawer
        open={overlay === 'history'}
        moves={clock.moves}
        preset={clock.activePreset}
        onClose={() => setOverlay('none')}
      />

      <ArbiterModal
        open={overlay === 'arbiter'}
        whiteMs={clock.players.white.mainMs}
        blackMs={clock.players.black.mainMs}
        onClose={() => setOverlay('none')}
        onApply={clock.updatePlayerTimeArbiter}
      />

      <ShortcutsModal
        open={overlay === 'shortcuts'}
        audioSettings={clock.audioSettings}
        onUpdateAudio={clock.updateAudioSettings}
        onClose={() => setOverlay('none')}
      />
    </main>
  );
}

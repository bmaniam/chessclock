import React from 'react';
import { X } from 'lucide-react';
import { AudioSettings } from '../types/clock';

interface ShortcutsModalProps {
  open: boolean;
  audioSettings: AudioSettings;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Space / Enter', action: 'Switch active turn or start White clock' },
  { key: 'W / Up Arrow', action: 'Press top player paddle' },
  { key: 'S / Down Arrow', action: 'Press bottom player paddle' },
  { key: 'P', action: 'Pause or resume clocks' },
  { key: 'R', action: 'Reset match when paused or finished' },
  { key: 'T', action: 'Open Time Control Studio' },
  { key: 'H', action: 'Open Move History Log' },
  { key: 'M', action: 'Toggle audio mute' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  open,
  audioSettings,
  onUpdateAudio,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Audio & Keyboard Shortcuts"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#151B26] border border-[#283142] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#283142] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              Audio & Keyboard Controls
            </h2>
            <p className="text-xs text-[#8E99AB] mt-0.5">
              Synthesized tactile switch feedback and desktop shortcuts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#8E99AB] hover:text-white hover:bg-[#222B3B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Audio Settings */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#8E99AB]">Audio & Alerts</h3>

            <div className="flex items-center justify-between gap-4 py-1">
              <div>
                <div className="text-sm font-medium text-[#F8FAFC]">Master Audio</div>
                <div className="text-xs text-[#8E99AB]">
                  Enable all synthesized switch clicks and alerts
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={audioSettings.enabled}
                onClick={() => onUpdateAudio({ enabled: !audioSettings.enabled })}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  audioSettings.enabled ? 'bg-[#E5940A]' : 'bg-[#283142]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    audioSettings.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <div>
                <div className="text-sm font-medium text-[#F8FAFC]">Tactile Click Sounds</div>
                <div className="text-xs text-[#8E99AB]">
                  Distinct mechanical switch click for White and Black
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={audioSettings.clickSounds}
                disabled={!audioSettings.enabled}
                onClick={() => onUpdateAudio({ clickSounds: !audioSettings.clickSounds })}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 disabled:opacity-40 cursor-pointer ${
                  audioSettings.clickSounds ? 'bg-[#E5940A]' : 'bg-[#283142]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    audioSettings.clickSounds ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <div>
                <div className="text-sm font-medium text-[#F8FAFC]">Low-Time Warning Ticks</div>
                <div className="text-xs text-[#8E99AB]">
                  Audible alert and crimson state below threshold
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={audioSettings.lowTimeAlerts}
                disabled={!audioSettings.enabled}
                onClick={() => onUpdateAudio({ lowTimeAlerts: !audioSettings.lowTimeAlerts })}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 disabled:opacity-40 cursor-pointer ${
                  audioSettings.lowTimeAlerts ? 'bg-[#E5940A]' : 'bg-[#283142]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    audioSettings.lowTimeAlerts ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="pt-1 flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[#F8FAFC]">Low-Time Threshold</span>
              <div className="flex items-center gap-1 p-1 bg-[#0F131B] rounded-xl border border-[#242C3B]">
                {([10, 20, 30] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdateAudio({ lowTimeThresholdSec: sec })}
                    className={`min-h-[34px] px-3 rounded-lg text-xs clock-numerals font-medium transition-colors cursor-pointer ${
                      audioSettings.lowTimeThresholdSec === sec
                        ? 'bg-[#E5940A] text-[#0B0E14] font-semibold'
                        : 'text-[#8E99AB] hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="space-y-2.5 pt-4 border-t border-[#242C3B]">
            <h3 className="text-xs font-semibold text-[#8E99AB]">Keyboard Shortcuts</h3>
            <div className="divide-y divide-[#1E2635]">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.key}
                  className="py-2 flex items-center justify-between gap-4 text-xs sm:text-sm"
                >
                  <span className="text-[#CBD5E1]">{item.action}</span>
                  <kbd className="clock-numerals text-xs font-semibold text-[#F5B038] whitespace-nowrap shrink-0">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

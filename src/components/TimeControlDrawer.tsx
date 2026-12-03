import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  formatConfigShort,
  formatPresetSummary,
  getTimingModeDescription,
  getTimingModeLabel,
} from '../data/presets';
import {
  PlayerTimeConfig,
  PresetCategory,
  TimeControlPreset,
  TimingMode,
} from '../types/clock';

interface TimeControlDrawerProps {
  open: boolean;
  presets: TimeControlPreset[];
  activePreset: TimeControlPreset;
  onClose: () => void;
  onSelectPreset: (preset: TimeControlPreset) => void;
  onSaveCustomPreset: (preset: TimeControlPreset) => void;
  onDeleteCustomPreset: (id: string) => void;
}

type FilterTab = 'All' | PresetCategory;

const CATEGORIES: FilterTab[] = [
  'All',
  'Bullet',
  'Blitz',
  'Rapid',
  'Classical',
  'Delay',
  'Handicap',
  'Custom',
];

const TIMING_MODES: TimingMode[] = [
  'fischer',
  'bronstein',
  'simple_delay',
  'sudden_death',
];

interface TimeFields {
  hours: number;
  minutes: number;
  seconds: number;
  incSec: number;
  mode: TimingMode;
}

function configToFields(cfg: PlayerTimeConfig): TimeFields {
  const totalSec = Math.round(cfg.baseMs / 1000);
  return {
    hours: Math.floor(totalSec / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    incSec: Math.round(cfg.incrementOrDelayMs / 1000),
    mode: cfg.mode,
  };
}

function fieldsToConfig(fields: TimeFields): PlayerTimeConfig {
  const baseMs = (fields.hours * 3600 + fields.minutes * 60 + fields.seconds) * 1000;
  const incrementOrDelayMs =
    fields.mode === 'sudden_death' ? 0 : Math.max(0, fields.incSec) * 1000;
  return {
    baseMs,
    incrementOrDelayMs,
    mode: fields.mode,
  };
}

function clampInt(val: string, min: number, max: number): number {
  const parsed = parseInt(val, 10);
  if (Number.isNaN(parsed)) return min;
  return Math.max(min, Math.min(max, parsed));
}

function TimeConfigEditor({
  title,
  fields,
  onChange,
}: {
  title?: string;
  fields: TimeFields;
  onChange: (next: TimeFields) => void;
}) {
  return (
    <div className="space-y-4">
      {title && (
        <div className="flex items-center justify-between border-b border-[#283142] pb-2">
          <h4 className="text-sm font-semibold text-[#F8FAFC]">{title}</h4>
          <span className="text-xs text-[#8E99AB] clock-numerals">
            {formatConfigShort(fieldsToConfig(fields))}
          </span>
        </div>
      )}

      {/* Timing Method Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-[#8E99AB]">
          Timing Rule
        </label>
        <div className="grid grid-cols-2 gap-1.5 bg-[#0F131B] p-1 rounded-xl border border-[#242C3B]">
          {TIMING_MODES.map((mode) => {
            const active = fields.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  onChange({
                    ...fields,
                    mode,
                    incSec:
                      mode === 'sudden_death'
                        ? 0
                        : fields.incSec === 0
                          ? 3
                          : fields.incSec,
                  })
                }
                className={`min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#E5940A] text-[#0B0E14] font-semibold'
                    : 'text-[#CBD5E1] hover:bg-[#1B2230] hover:text-white'
                }`}
              >
                {getTimingModeLabel(mode)}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#8E99AB] leading-relaxed">
          {getTimingModeDescription(fields.mode)}
        </p>
      </div>

      {/* Base Time Inputs */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#8E99AB] mb-1.5">
            Hours
          </label>
          <input
            type="number"
            min={0}
            max={9}
            value={fields.hours}
            onChange={(e) =>
              onChange({ ...fields, hours: clampInt(e.target.value, 0, 9) })
            }
            className="w-full h-11 px-3 rounded-xl bg-[#0F131B] border border-[#283142] text-[#F8FAFC] clock-numerals text-base font-semibold focus:outline-none focus:border-[#E5940A]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#8E99AB] mb-1.5">
            Minutes
          </label>
          <input
            type="number"
            min={0}
            max={180}
            value={fields.minutes}
            onChange={(e) =>
              onChange({ ...fields, minutes: clampInt(e.target.value, 0, 180) })
            }
            className="w-full h-11 px-3 rounded-xl bg-[#0F131B] border border-[#283142] text-[#F8FAFC] clock-numerals text-base font-semibold focus:outline-none focus:border-[#E5940A]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#8E99AB] mb-1.5">
            Seconds
          </label>
          <input
            type="number"
            min={0}
            max={59}
            value={fields.seconds}
            onChange={(e) =>
              onChange({ ...fields, seconds: clampInt(e.target.value, 0, 59) })
            }
            className="w-full h-11 px-3 rounded-xl bg-[#0F131B] border border-[#283142] text-[#F8FAFC] clock-numerals text-base font-semibold focus:outline-none focus:border-[#E5940A]"
          />
        </div>
      </div>

      {/* Increment or Delay Seconds */}
      {fields.mode !== 'sudden_death' && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[#8E99AB]">
              {fields.mode === 'fischer' ? 'Increment per move (sec)' : 'Delay window (sec)'}
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 5, 10, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChange({ ...fields, incSec: sec })}
                  className={`px-2 py-1 rounded-md text-xs clock-numerals transition-colors cursor-pointer ${
                    fields.incSec === sec
                      ? 'bg-[#E5940A]/20 text-[#F5B038] font-semibold'
                      : 'text-[#8E99AB] hover:text-white hover:bg-[#252E3F]'
                  }`}
                >
                  +{sec}s
                </button>
              ))}
            </div>
          </div>
          <input
            type="number"
            min={0}
            max={180}
            value={fields.incSec}
            onChange={(e) =>
              onChange({ ...fields, incSec: clampInt(e.target.value, 0, 180) })
            }
            className="w-full h-11 px-3 rounded-xl bg-[#0F131B] border border-[#283142] text-[#F8FAFC] clock-numerals text-base font-semibold focus:outline-none focus:border-[#E5940A]"
          />
        </div>
      )}
    </div>
  );
}

export const TimeControlDrawer: React.FC<TimeControlDrawerProps> = ({
  open,
  presets,
  activePreset,
  onClose,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'custom'>('presets');
  const [categoryFilter, setCategoryFilter] = useState<FilterTab>('All');
  const [isAsymmetric, setIsAsymmetric] = useState<boolean>(activePreset.isAsymmetric);
  const [whiteFields, setWhiteFields] = useState<TimeFields>(() =>
    configToFields(activePreset.white)
  );
  const [blackFields, setBlackFields] = useState<TimeFields>(() =>
    configToFields(activePreset.black)
  );
  const [customName, setCustomName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredPresets = useMemo(() => {
    if (categoryFilter === 'All') return presets;
    return presets.filter((p) => p.category === categoryFilter);
  }, [presets, categoryFilter]);

  if (!open) return null;

  const buildCustomPreset = (saveToLibrary: boolean): TimeControlPreset | null => {
    const whiteCfg = fieldsToConfig(whiteFields);
    const blackCfg = isAsymmetric ? fieldsToConfig(blackFields) : { ...whiteCfg };

    if (whiteCfg.baseMs < 5_000 || blackCfg.baseMs < 5_000) {
      setErrorMsg('Base time must be at least 5 seconds for each player.');
      return null;
    }

    setErrorMsg(null);
    const trimmedName = customName.trim();
    const autoName = isAsymmetric
      ? `Handicap ${Math.round(whiteCfg.baseMs / 60000)}m vs ${Math.round(blackCfg.baseMs / 60000)}m`
      : formatConfigShort(whiteCfg);

    return {
      id: saveToLibrary ? `custom-${Date.now()}` : `session-custom-${Date.now()}`,
      name: trimmedName || autoName,
      category: saveToLibrary ? 'Custom' : isAsymmetric ? 'Handicap' : 'Custom',
      isAsymmetric,
      white: whiteCfg,
      black: blackCfg,
      isCustom: saveToLibrary,
    };
  };

  const handleApplyCustom = (saveToLibrary: boolean) => {
    const built = buildCustomPreset(saveToLibrary);
    if (!built) return;
    if (saveToLibrary) {
      onSaveCustomPreset(built);
    }
    onSelectPreset(built);
    setCustomName('');
    onClose();
  };

  const applyHandicapQuickTemplate = (wMin: number, bMin: number, inc: number, mode: TimingMode) => {
    setIsAsymmetric(true);
    setWhiteFields({ hours: 0, minutes: wMin, seconds: 0, incSec: inc, mode });
    setBlackFields({ hours: 0, minutes: bMin, seconds: 0, incSec: inc, mode });
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Time Control Studio"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-[#151B26] border-l border-[#283142] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#283142] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC] tracking-tight">
              Time Controls
            </h2>
            <p className="text-xs text-[#8E99AB] mt-0.5">
              Select a tournament preset or configure custom delay and handicap rules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close time controls"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#8E99AB] hover:text-white hover:bg-[#222B3B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-6 pt-4 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0F131B] rounded-xl border border-[#242C3B]">
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-[#252E3F] text-[#F8FAFC]'
                  : 'text-[#8E99AB] hover:text-white'
              }`}
            >
              Presets
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'custom'
                  ? 'bg-[#252E3F] text-[#F8FAFC]'
                  : 'text-[#8E99AB] hover:text-white'
              }`}
            >
              Custom & Handicap
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'presets' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Category Filter Strip */}
            <div className="px-6 py-3 flex items-center gap-1.5 overflow-x-auto shrink-0 border-b border-[#242C3B]">
              {CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E5940A] text-[#0B0E14] font-semibold'
                        : 'text-[#8E99AB] hover:text-white hover:bg-[#1E2635]'
                    }`}
                  >
                    {cat === 'Custom' ? 'Saved' : cat}
                  </button>
                );
              })}
            </div>

            {/* Preset List */}
            <div className="flex-1 overflow-y-auto px-6 py-3 divide-y divide-[#222B3B]">
              {filteredPresets.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-medium text-[#CBD5E1]">
                    No saved custom presets yet.
                  </p>
                  <p className="text-xs text-[#8E99AB]">
                    Use Custom & Handicap to create and save your own time controls.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('custom')}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#252E3F] text-xs font-medium text-white hover:bg-[#303B50] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Custom Control
                  </button>
                </div>
              ) : (
                filteredPresets.map((preset) => {
                  const selected = preset.id === activePreset.id;
                  return (
                    <div
                      key={preset.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPreset(preset);
                          onClose();
                        }}
                        className="flex-1 min-h-[48px] text-left rounded-xl px-3 py-2 hover:bg-[#1E2635] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold truncate ${
                                selected ? 'text-[#F5B038]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {preset.name}
                            </span>
                            <span aria-hidden="true" className="text-[#4B5568]">
                              ·
                            </span>
                            <span className="text-xs text-[#8E99AB] whitespace-nowrap">
                              {preset.category}
                            </span>
                          </div>
                          <div className="text-xs text-[#8E99AB] clock-numerals mt-0.5 truncate">
                            {formatPresetSummary(preset)}
                          </div>
                        </div>

                        {selected && (
                          <Check className="w-4 h-4 text-[#F5B038] shrink-0" />
                        )}
                      </button>

                      {preset.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomPreset(preset.id)}
                          aria-label={`Delete preset ${preset.name}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#8E99AB] hover:text-[#EF4444] hover:bg-[#222B3B] transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Asymmetric Handicap Toggle */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#242C3B]">
                <div>
                  <div className="text-sm font-semibold text-[#F8FAFC]">
                    Asymmetric Time Handicap
                  </div>
                  <div className="text-xs text-[#8E99AB] mt-0.5">
                    Configure independent clocks for White and Black (e.g., odds or Armageddon).
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isAsymmetric}
                  onClick={() => setIsAsymmetric((prev) => !prev)}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    isAsymmetric ? 'bg-[#E5940A]' : 'bg-[#283142]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      isAsymmetric ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {isAsymmetric && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-[#8E99AB]">Quick odds:</span>
                  <button
                    type="button"
                    onClick={() => applyHandicapQuickTemplate(5, 4, 0, 'sudden_death')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1E2635] text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    Armageddon 5 vs 4
                  </button>
                  <button
                    type="button"
                    onClick={() => applyHandicapQuickTemplate(5, 1, 0, 'sudden_death')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1E2635] text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    5 vs 1 Odds
                  </button>
                  <button
                    type="button"
                    onClick={() => applyHandicapQuickTemplate(10, 3, 2, 'fischer')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#1E2635] text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
                  >
                    10+2 vs 3+2
                  </button>
                </div>
              )}

              <TimeConfigEditor
                title={isAsymmetric ? 'White Clock' : 'Both Players'}
                fields={whiteFields}
                onChange={setWhiteFields}
              />

              {isAsymmetric && (
                <TimeConfigEditor
                  title="Black Clock"
                  fields={blackFields}
                  onChange={setBlackFields}
                />
              )}

              {/* Optional Name for Saving */}
              <div>
                <label className="block text-xs font-medium text-[#8E99AB] mb-1.5">
                  Preset Name (optional when saving)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  placeholder={isAsymmetric ? 'e.g. Friday Night Odds' : 'e.g. Club Rapid 12+5'}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0F131B] border border-[#283142] text-sm text-[#F8FAFC] placeholder:text-[#4B5568] focus:outline-none focus:border-[#E5940A]"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#EF4444]" role="alert">
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Pinned Action Bar */}
            <div className="px-6 py-4 border-t border-[#283142] bg-[#131822] flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleApplyCustom(true)}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#252E3F] text-sm font-medium text-[#F8FAFC] hover:bg-[#313D54] transition-colors whitespace-nowrap cursor-pointer"
              >
                Save & Apply
              </button>
              <button
                type="button"
                onClick={() => handleApplyCustom(false)}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E5940A] text-sm font-semibold text-[#0B0E14] hover:bg-[#F5A623] transition-colors whitespace-nowrap cursor-pointer"
              >
                Apply Now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

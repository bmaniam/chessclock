import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatClockReadout } from '../data/presets';

interface ArbiterModalProps {
  open: boolean;
  whiteMs: number;
  blackMs: number;
  onClose: () => void;
  onApply: (whiteMs: number, blackMs: number) => void;
}

const QUICK_DELTAS = [
  { label: '-1m', deltaMs: -60_000 },
  { label: '-10s', deltaMs: -10_000 },
  { label: '-1s', deltaMs: -1_000 },
  { label: '+1s', deltaMs: 1_000 },
  { label: '+10s', deltaMs: 10_000 },
  { label: '+1m', deltaMs: 60_000 },
];

export const ArbiterModal: React.FC<ArbiterModalProps> = ({
  open,
  whiteMs,
  blackMs,
  onClose,
  onApply,
}) => {
  const [draftWhiteMs, setDraftWhiteMs] = useState(whiteMs);
  const [draftBlackMs, setDraftBlackMs] = useState(blackMs);

  useEffect(() => {
    if (open) {
      setDraftWhiteMs(whiteMs);
      setDraftBlackMs(blackMs);
    }
  }, [open, whiteMs, blackMs]);

  if (!open) return null;

  const adjust = (setter: React.Dispatch<React.SetStateAction<number>>, delta: number) => {
    setter((prev) => Math.max(1_000, prev + delta));
  };

  const renderSideAdjuster = (
    label: string,
    ms: number,
    setter: React.Dispatch<React.SetStateAction<number>>
  ) => {
    const { main, tenths } = formatClockReadout(ms, 20_000);
    return (
      <div className="space-y-3 py-4 first:pt-0 last:pb-0">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-[#F8FAFC]">{label}</span>
          <span className="clock-numerals text-2xl font-bold text-[#F5B038]">
            {main}
            {tenths ?? ''}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {QUICK_DELTAS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => adjust(setter, item.deltaMs)}
              className="min-h-[42px] rounded-xl bg-[#0F131B] border border-[#283142] text-xs clock-numerals font-medium text-[#CBD5E1] hover:bg-[#222B3B] hover:text-white transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Arbiter Time Adjustment"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#151B26] border border-[#283142] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#283142] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">Arbiter Time Adjustment</h2>
            <p className="text-xs text-[#8E99AB] mt-0.5">
              Adjust remaining clocks without resetting move history.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close time adjustment"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#8E99AB] hover:text-white hover:bg-[#222B3B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 divide-y divide-[#242C3B]">
          {renderSideAdjuster('White Remaining', draftWhiteMs, setDraftWhiteMs)}
          {renderSideAdjuster('Black Remaining', draftBlackMs, setDraftBlackMs)}
        </div>

        <div className="px-6 py-4 border-t border-[#283142] bg-[#131822] flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-[#252E3F] text-sm font-medium text-[#CBD5E1] hover:bg-[#303B50] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draftWhiteMs, draftBlackMs);
              onClose();
            }}
            className="flex-1 min-h-[44px] rounded-xl bg-[#E5940A] text-sm font-semibold text-[#0B0E14] hover:bg-[#F5A623] transition-colors cursor-pointer"
          >
            Apply Adjustments
          </button>
        </div>
      </div>
    </div>
  );
};

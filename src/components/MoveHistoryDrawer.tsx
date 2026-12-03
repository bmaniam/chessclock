import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { formatClockReadout, formatMoveDuration, formatPresetSummary } from '../data/presets';
import { MoveRecord, TimeControlPreset } from '../types/clock';

interface MoveHistoryDrawerProps {
  open: boolean;
  moves: MoveRecord[];
  preset: TimeControlPreset;
  onClose: () => void;
}

interface PairedRow {
  moveNumber: number;
  white?: MoveRecord;
  black?: MoveRecord;
}

function formatClockBrief(ms: number): string {
  const { main, tenths } = formatClockReadout(ms, 20_000);
  return `${main}${tenths ?? ''}`;
}

export const MoveHistoryDrawer: React.FC<MoveHistoryDrawerProps> = ({
  open,
  moves,
  preset,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const analytics = useMemo(() => {
    const whiteMoves = moves.filter((m) => m.side === 'white');
    const blackMoves = moves.filter((m) => m.side === 'black');

    const avg = (list: MoveRecord[]) =>
      list.length === 0
        ? 0
        : list.reduce((sum, m) => sum + m.durationMs, 0) / list.length;

    const longestWhite = whiteMoves.reduce<MoveRecord | null>(
      (best, m) => (!best || m.durationMs > best.durationMs ? m : best),
      null
    );
    const longestBlack = blackMoves.reduce<MoveRecord | null>(
      (best, m) => (!best || m.durationMs > best.durationMs ? m : best),
      null
    );

    const rows: PairedRow[] = [];
    for (const move of moves) {
      let row = rows.find((r) => r.moveNumber === move.moveNumber);
      if (!row) {
        row = { moveNumber: move.moveNumber };
        rows.push(row);
      }
      if (move.side === 'white' && !row.white) {
        row.white = move;
      } else if (move.side === 'black' && !row.black) {
        row.black = move;
      } else {
        rows.push({
          moveNumber: rows.length + 1,
          [move.side]: move,
        });
      }
    }

    return {
      whiteAvgMs: avg(whiteMoves),
      blackAvgMs: avg(blackMoves),
      longestWhiteId: longestWhite?.id ?? null,
      longestBlackId: longestBlack?.id ?? null,
      longestOverall:
        longestWhite && longestBlack
          ? longestWhite.durationMs >= longestBlack.durationMs
            ? longestWhite
            : longestBlack
          : longestWhite ?? longestBlack,
      rows: [...rows].reverse(),
    };
  }, [moves]);

  if (!open) return null;

  const handleCopyLog = async () => {
    const lines = [
      `ChronoGambit Move Log — ${preset.name} (${formatPresetSummary(preset)})`,
      `Total Plies: ${moves.length}`,
      '',
      ...moves.map((m) => {
        const delta = m.deltaAppliedMs > 0 ? ` (+${(m.deltaAppliedMs / 1000).toFixed(1)}s)` : '';
        return `${m.moveNumber}. ${m.side === 'white' ? 'White' : 'Black'} — ${formatMoveDuration(
          m.durationMs
        )}${delta} · Left ${formatClockBrief(m.remainingAfterMs)}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some restricted iframes
    }
  };

  const handleExportCsv = () => {
    const header = 'Ply,Move,Side,DurationSeconds,DeltaAppliedSeconds,RemainingClock';
    const body = moves.map((m) =>
      [
        m.ply,
        m.moveNumber,
        m.side,
        (m.durationMs / 1000).toFixed(2),
        (m.deltaAppliedMs / 1000).toFixed(2),
        formatClockBrief(m.remainingAfterMs),
      ].join(',')
    );
    const csv = [header, ...body].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronogambit-log-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Move History Log"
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
              Move History Log
            </h2>
            <p className="text-xs text-[#8E99AB] mt-0.5">
              {preset.name} · {moves.length} {moves.length === 1 ? 'ply' : 'plies'} recorded
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close move history"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#8E99AB] hover:text-white hover:bg-[#222B3B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unboxed Summary Telemetry Strip */}
        <div className="px-6 py-4 border-b border-[#242C3B] grid grid-cols-3 gap-4 shrink-0">
          <div>
            <div className="text-xs text-[#8E99AB]">White Avg</div>
            <div className="clock-numerals text-base font-semibold text-[#F8FAFC] mt-0.5">
              {analytics.whiteAvgMs > 0 ? formatMoveDuration(analytics.whiteAvgMs) : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#8E99AB]">Black Avg</div>
            <div className="clock-numerals text-base font-semibold text-[#F8FAFC] mt-0.5">
              {analytics.blackAvgMs > 0 ? formatMoveDuration(analytics.blackAvgMs) : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#8E99AB]">Longest Think</div>
            <div className="clock-numerals text-base font-semibold text-[#F5B038] mt-0.5">
              {analytics.longestOverall
                ? formatMoveDuration(analytics.longestOverall.durationMs)
                : '—'}
            </div>
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {moves.length === 0 ? (
            <div className="py-16 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#CBD5E1]">No moves recorded yet.</p>
              <p className="text-xs text-[#8E99AB]">
                Each turn switch automatically logs move think time, increments or refunds, and
                remaining clock.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#242C3B] text-xs font-medium text-[#8E99AB]">
                  <th className="py-2 pr-3 w-12">#</th>
                  <th className="py-2 px-2">White</th>
                  <th className="py-2 pl-2">Black</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2635] text-sm">
                {analytics.rows.map((row) => (
                  <tr key={row.moveNumber}>
                    <td className="py-2.5 pr-3 clock-numerals text-xs text-[#64748B] align-top">
                      {row.moveNumber}.
                    </td>
                    <td className="py-2.5 px-2 align-top">
                      {row.white ? (
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`clock-numerals font-semibold ${
                                row.white.id === analytics.longestWhiteId
                                  ? 'text-[#F5B038]'
                                  : 'text-[#F8FAFC]'
                              }`}
                            >
                              {formatMoveDuration(row.white.durationMs)}
                            </span>
                            {row.white.deltaAppliedMs >= 50 && (
                              <span className="clock-numerals text-xs text-[#8E99AB]">
                                +{(row.white.deltaAppliedMs / 1000).toFixed(1).replace(/\.0$/, '')}s
                              </span>
                            )}
                          </div>
                          <div className="clock-numerals text-xs text-[#64748B] mt-0.5">
                            {formatClockBrief(row.white.remainingAfterMs)} left
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#4B5568]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 align-top">
                      {row.black ? (
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={`clock-numerals font-semibold ${
                                row.black.id === analytics.longestBlackId
                                  ? 'text-[#F5B038]'
                                  : 'text-[#F8FAFC]'
                              }`}
                            >
                              {formatMoveDuration(row.black.durationMs)}
                            </span>
                            {row.black.deltaAppliedMs >= 50 && (
                              <span className="clock-numerals text-xs text-[#8E99AB]">
                                +{(row.black.deltaAppliedMs / 1000).toFixed(1).replace(/\.0$/, '')}s
                              </span>
                            )}
                          </div>
                          <div className="clock-numerals text-xs text-[#64748B] mt-0.5">
                            {formatClockBrief(row.black.remainingAfterMs)} left
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#4B5568]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#283142] bg-[#131822] flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={moves.length === 0}
            onClick={handleCopyLog}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#252E3F] text-sm font-medium text-[#F8FAFC] hover:bg-[#313D54] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#F5B038]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Log'}</span>
          </button>
          <button
            type="button"
            disabled={moves.length === 0}
            onClick={handleExportCsv}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E5940A] text-sm font-semibold text-[#0B0E14] hover:bg-[#F5A623] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};

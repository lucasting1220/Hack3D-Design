'use client';

import type { LeaderboardEntry } from '@/lib/types';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  highlightId?: string;
  onToggleCompare?: (id: string) => void;
  compareIds?: string[];
}

function RankBadge({ rank, rankChange }: { rank: number; rankChange?: number }) {
  const badge = (() => {
    if (rank === 1) {
      return (
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-yellow-500/20 border border-yellow-500/40 text-yellow-400">
          1
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-slate-400/20 border border-slate-400/40 text-slate-300">
          2
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-orange-700/20 border border-orange-600/40 text-orange-400">
          3
        </div>
      );
    }
    return (
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium text-slate-500 border border-slate-800">
        {rank}
      </div>
    );
  })();

  return (
    <div className="flex items-center gap-1">
      {badge}
      {rankChange !== undefined && rankChange !== 0 && (
        <span
          className={`text-xs font-bold ${
            rankChange > 0 ? 'text-green-400' : 'text-red-400'
          } rank-flash`}
          title={rankChange > 0 ? `Up ${rankChange} place(s)` : `Down ${Math.abs(rankChange)} place(s)`}
        >
          {rankChange > 0 ? '↑' : '↓'}
        </span>
      )}
    </div>
  );
}

function ComplianceBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-sm text-slate-200 w-24 text-right shrink-0">
        {value.toExponential(3)}
      </span>
      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden min-w-[60px]">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function Leaderboard({ entries, highlightId, onToggleCompare, compareIds = [] }: LeaderboardProps) {
  const maxCompliance = entries.length > 0 ? Math.max(...entries.map((e) => e.compliance)) : 1;
  const maxScore = entries.length > 0 ? Math.max(...entries.map((e) => e.score ?? e.compliance)) : 1;

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-800/60 border border-slate-700 flex items-center justify-center mb-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-slate-600">
            <path d="M8 21h8M12 17v4M3 7l9-5 9 5v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
          </svg>
        </div>
        <p className="text-slate-400 font-medium">No completed submissions yet</p>
        <p className="text-slate-600 text-sm mt-1">Be the first to compete!</p>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @keyframes rank-flash {
          0% { background-color: rgba(234, 179, 8, 0.3); }
          100% { background-color: transparent; }
        }
        .rank-flash {
          animation: rank-flash 1.5s ease forwards;
        }
      `}</style>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800">
              {onToggleCompare && (
                <th className="text-left py-3 px-3 text-xs font-medium text-slate-500 tracking-wider w-8"></th>
              )}
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider w-16">RANK</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">TEAM</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-cyan-400 tracking-wider min-w-[160px]">
                SCORE
                <span className="ml-1 text-slate-600 font-normal normal-case text-[10px]">(primary)</span>
              </th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider min-w-[200px]">COMPLIANCE</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">VOLUME</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">ITERS</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">DATE</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {entries.map((entry) => {
              const isHighlighted = entry.id === highlightId;
              const isCompared = compareIds.includes(entry.id);
              const score = entry.score ?? entry.compliance;
              const scorePct = maxScore > 0 ? Math.min(100, (score / maxScore) * 100) : 0;

              return (
                <tr
                  key={entry.id}
                  className={`transition-colors hover:bg-slate-800/30 ${
                    isHighlighted ? 'bg-cyan-500/5 border-l-2 border-l-cyan-500' : ''
                  } ${isCompared ? 'bg-cyan-400/5 outline outline-1 outline-cyan-400/40' : ''}`}
                >
                  {onToggleCompare && (
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={isCompared}
                        onChange={() => onToggleCompare(entry.id)}
                        disabled={!isCompared && compareIds.length >= 2}
                        className="w-4 h-4 accent-cyan-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        title={isCompared ? 'Remove from comparison' : compareIds.length >= 2 ? 'Max 2 selected' : 'Add to comparison'}
                      />
                    </td>
                  )}
                  <td className="py-3 px-4">
                    <RankBadge rank={entry.rank ?? 0} rankChange={entry.rankChange} />
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-medium ${isHighlighted ? 'text-cyan-400' : 'text-slate-200'}`}>
                      {entry.teamName}
                    </span>
                    {isHighlighted && (
                      <span className="ml-2 text-xs text-cyan-500 font-mono bg-cyan-500/10 px-1.5 py-0.5 rounded">
                        YOU
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-cyan-300 w-24 text-right shrink-0">
                        {score.toExponential(3)}
                      </span>
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden min-w-[60px]">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-700 to-cyan-400 rounded-full transition-all duration-500"
                          style={{ width: `${scorePct}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <ComplianceBar value={entry.compliance} max={maxCompliance} />
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-mono text-slate-300">
                      {(entry.volume * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">{entry.n_iterations}</td>
                  <td className="py-3 px-4 text-slate-500 text-xs">
                    {new Date(entry.completedAt ?? entry.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4">
                    <a
                      href={`/results/${entry.id}`}
                      className="text-xs text-cyan-500 hover:text-cyan-400 font-mono transition-colors"
                    >
                      VIEW
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

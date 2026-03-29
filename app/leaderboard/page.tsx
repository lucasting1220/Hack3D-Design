'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Leaderboard from '@/components/Leaderboard';
import type { LeaderboardEntry, ResultLine } from '@/lib/types';

const VoxelViewer = dynamic(() => import('@/components/VoxelViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
      Loading 3D viewer...
    </div>
  ),
});

interface CompareData {
  id: string;
  entry: LeaderboardEntry;
  resultLine: ResultLine | null;
  loading: boolean;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareData, setCompareData] = useState<CompareData[]>([]);
  const prevEntriesRef = useRef<LeaderboardEntry[]>([]);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard');
      if (res.ok) {
        const data: LeaderboardEntry[] = await res.json();

        // Compute rank changes by comparing with previous entries
        const prevEntries = prevEntriesRef.current;
        const prevRankMap = new Map<string, number>();
        prevEntries.forEach((e) => {
          if (e.rank !== undefined) prevRankMap.set(e.id, e.rank);
        });

        const enriched = data.map((entry) => {
          const prevRank = prevRankMap.get(entry.id);
          const currentRank = entry.rank ?? 0;
          let rankChange: number | undefined = undefined;
          if (prevRank !== undefined && prevRank !== currentRank) {
            // Positive = improved (rank number went down)
            rankChange = prevRank - currentRank;
          }
          return { ...entry, rankChange };
        });

        prevEntriesRef.current = enriched;
        setEntries(enriched);
        setLastRefresh(new Date());
      }
    } catch {
      // keep existing data
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 10000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  // Close modal on Escape key
  useEffect(() => {
    if (!showCompareModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowCompareModal(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCompareModal]);

  function handleToggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return prev;
      return [...prev, id];
    });
  }

  async function fetchCompareData(ids: string[]) {
    const results: CompareData[] = ids.map((id) => {
      const entry = entries.find((e) => e.id === id)!;
      return { id, entry, resultLine: null, loading: true };
    });
    setCompareData(results);
    setShowCompareModal(true);

    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      try {
        const res = await fetch(`/api/job/${id}`);
        if (res.ok) {
          const data = await res.json();
          const lines: { type: string }[] = data.lines ?? [];
          const resultLine = lines.find((l) => l.type === 'result') as ResultLine | undefined;
          setCompareData((prev) =>
            prev.map((d) => (d.id === id ? { ...d, resultLine: resultLine ?? null, loading: false } : d))
          );
        } else {
          setCompareData((prev) =>
            prev.map((d) => (d.id === id ? { ...d, loading: false } : d))
          );
        }
      } catch {
        setCompareData((prev) =>
          prev.map((d) => (d.id === id ? { ...d, loading: false } : d))
        );
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono text-slate-500">
            <a href="/" className="hover:text-slate-300 transition-colors">HOME</a>
            <span>/</span>
            <span className="text-cyan-400">LEADERBOARD</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Global Leaderboard</h1>
              <p className="text-slate-400 max-w-xl">
                Ranked by score (compliance × elements^0.3, ascending). Lower score = better result.
                Auto-refreshes every 10 seconds.
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              <a
                href="/compete"
                className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-widest rounded transition-colors"
              >
                COMPETE
              </a>
              {lastRefresh && (
                <span className="text-xs text-slate-600 font-mono">
                  Updated {lastRefresh.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      {entries.length > 0 && (
        <div className="border-b border-slate-800/50 bg-slate-950/50">
          <div className="max-w-7xl mx-auto px-4 py-4 grid grid-cols-3 md:grid-cols-5 gap-6">
            <div>
              <div className="text-xs text-slate-500 mb-1 tracking-wider">SUBMISSIONS</div>
              <div className="text-xl font-bold font-mono text-white">{entries.length}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1 tracking-wider">BEST SCORE</div>
              <div className="text-xl font-bold font-mono text-cyan-400">
                {(entries[0]?.score ?? entries[0]?.compliance)?.toExponential(3)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1 tracking-wider">LEADER</div>
              <div className="text-xl font-bold text-white truncate max-w-[120px]">
                {entries[0]?.teamName ?? '—'}
              </div>
            </div>
            <div className="hidden md:block">
              <div className="text-xs text-slate-500 mb-1 tracking-wider">BEST COMPLIANCE</div>
              <div className="text-xl font-bold font-mono text-white">
                {entries[0]?.compliance.toExponential(3)}
              </div>
            </div>
            <div className="hidden md:block">
              <div className="text-xs text-slate-500 mb-1 tracking-wider">AVG VOLUME</div>
              <div className="text-xl font-bold font-mono text-white">
                {((entries.reduce((s, e) => s + e.volume, 0) / entries.length) * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex items-center gap-3 text-slate-400">
              <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Loading results...
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-slate-900/50 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white tracking-wider">
                ALL SUBMISSIONS
                <span className="ml-2 text-slate-500 font-normal">({entries.length})</span>
              </h2>
              <button
                onClick={fetchLeaderboard}
                className="text-xs text-slate-500 hover:text-cyan-400 transition-colors flex items-center gap-1.5"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-3.5 h-3.5">
                  <path d="M2 8a6 6 0 1012 0 6 6 0 00-10.2-4.2L2 2M2 2v4h4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Refresh
              </button>
            </div>
            <Leaderboard
              entries={entries}
              onToggleCompare={handleToggleCompare}
              compareIds={compareIds}
            />
          </div>
        )}

        {/* Info section */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-lg bg-slate-900/40 border border-slate-800">
            <h3 className="text-sm font-bold text-cyan-400 mb-3 tracking-wider">RANKING METHODOLOGY</h3>
            <div className="space-y-2 text-sm text-slate-400">
              <p>
                Teams are ranked by their <strong className="text-slate-200">score</strong> = compliance × (nx × ny × nz)^0.3.
                This penalizes high mesh resolution to keep competition fair.
              </p>
              <p>
                Only <strong className="text-slate-200">completed</strong> submissions with valid results are shown.
                Running or failed jobs are excluded.
              </p>
            </div>
          </div>
          <div className="p-5 rounded-lg bg-slate-900/40 border border-slate-800">
            <h3 className="text-sm font-bold text-cyan-400 mb-3 tracking-wider">TIPS TO WIN</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              {[
                'Try different SIMP penalty values (2.5-4) to control crispness',
                'Higher filter radius = smoother, more connected structures',
                'More iterations generally improve results (try 100+)',
                'Match initial density to volume fraction for faster convergence',
                'Score penalizes mesh size — optimize smartly, not just with finer grids',
              ].map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-cyan-700 font-mono mt-0.5">{String(i + 1).padStart(2, '0')}</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Compare banner */}
      {compareIds.length === 2 && !showCompareModal && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
          <div className="flex items-center gap-4 bg-slate-900 border border-cyan-500/40 rounded-xl px-6 py-3 shadow-2xl shadow-cyan-500/10">
            <span className="text-sm text-slate-300">
              <span className="text-cyan-400 font-bold">2</span> submissions selected
            </span>
            <button
              onClick={() => fetchCompareData(compareIds)}
              className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-lg transition-colors"
            >
              Compare
            </button>
            <button
              onClick={() => setCompareIds([])}
              className="text-slate-500 hover:text-slate-300 transition-colors"
              title="Clear selection"
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Compare modal */}
      {showCompareModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCompareModal(false); }}
        >
          <div className="w-full max-w-6xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white tracking-wider">SIDE-BY-SIDE COMPARISON</h2>
              <button
                onClick={() => setShowCompareModal(false)}
                className="text-slate-500 hover:text-slate-200 transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Modal body — two panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800">
              {compareData.map((panel) => (
                <div key={panel.id} className="p-6 space-y-4">
                  {/* Team info */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-slate-500">RANK #{panel.entry.rank}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white">{panel.entry.teamName}</h3>
                    <a
                      href={`/results/${panel.id}`}
                      className="text-xs text-cyan-500 hover:text-cyan-400 font-mono"
                    >
                      {panel.id.slice(0, 8)}...
                    </a>
                  </div>

                  {/* Key metrics */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-800/60 rounded-lg p-3">
                      <div className="text-xs text-slate-500 mb-1">SCORE</div>
                      <div className="font-mono text-sm text-cyan-400">
                        {(panel.entry.score ?? panel.entry.compliance).toExponential(3)}
                      </div>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3">
                      <div className="text-xs text-slate-500 mb-1">COMPLIANCE</div>
                      <div className="font-mono text-sm text-white">
                        {panel.entry.compliance.toExponential(3)}
                      </div>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3">
                      <div className="text-xs text-slate-500 mb-1">VOLUME</div>
                      <div className="font-mono text-sm text-white">
                        {(panel.entry.volume * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="bg-slate-800/60 rounded-lg p-3">
                      <div className="text-xs text-slate-500 mb-1">ITERATIONS</div>
                      <div className="font-mono text-sm text-white">{panel.entry.n_iterations}</div>
                    </div>
                  </div>

                  {/* 3D viewer */}
                  <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="px-3 py-2 border-b border-slate-800 text-xs text-slate-500">3D STRUCTURE</div>
                    <div className="h-56">
                      {panel.loading ? (
                        <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                          Loading...
                        </div>
                      ) : panel.resultLine ? (
                        <VoxelViewer
                          density={panel.resultLine.density}
                          nx={panel.resultLine.nx}
                          ny={panel.resultLine.ny}
                          nz={panel.resultLine.nz}
                          threshold={0.3}
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-600 text-sm">
                          No density data available
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

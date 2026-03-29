'use client';

import { useState, useEffect, useCallback } from 'react';
import type { JobMeta } from '@/lib/types';

const JUDGE_PASSWORD = 'hack3d_admin';

interface AllJobsResponse {
  jobs: JobMeta[];
}

function StatusBadge({ status }: { status: JobMeta['status'] }) {
  const styles = {
    running: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30',
    completed: 'bg-green-500/15 text-green-400 border border-green-500/30',
    failed: 'bg-red-500/15 text-red-400 border border-red-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        status === 'running' ? 'bg-yellow-400 animate-pulse' :
        status === 'completed' ? 'bg-green-400' : 'bg-red-400'
      }`} />
      {status.toUpperCase()}
    </span>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`p-4 rounded-lg border ${accent ? 'bg-amber-500/5 border-amber-500/30' : 'bg-slate-900/50 border-slate-800'}`}>
      <div className="text-xs text-slate-500 tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-bold font-mono ${accent ? 'text-amber-400' : 'text-white'}`}>{value}</div>
    </div>
  );
}

export default function JudgePage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const [jobs, setJobs] = useState<JobMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (passwordInput === JUDGE_PASSWORD) {
      setAuthenticated(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
    }
  }

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard/all');
      if (res.ok) {
        const data: AllJobsResponse = await res.json();
        setJobs(data.jobs ?? []);
        setLastRefresh(new Date());
      } else {
        // Fallback: use leaderboard API and supplement with status info
        const lbRes = await fetch('/api/leaderboard');
        // The leaderboard only has completed ones; for all jobs we need a different endpoint.
        // Since we don't have /api/leaderboard/all, we'll show what we can.
        setJobs([]);
      }
    } catch {
      // silently keep existing
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch all jobs using the job listing capability
  const fetchAllJobs = useCallback(async () => {
    setLoading(true);
    try {
      // Use the internal storage: hit leaderboard (completed) and also check for running
      // Since we don't have a dedicated all-jobs endpoint, we create one inline via a special judge endpoint
      const res = await fetch('/api/judge/jobs');
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs ?? []);
        setLastRefresh(new Date());
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetchAllJobs();
    const interval = setInterval(fetchAllJobs, 15000);
    return () => clearInterval(interval);
  }, [authenticated, fetchAllJobs]);

  // Compute stats
  const completedJobs = jobs.filter((j) => j.status === 'completed');
  const runningJobs = jobs.filter((j) => j.status === 'running');
  const failedJobs = jobs.filter((j) => j.status === 'failed');
  const bestScore = completedJobs.length > 0
    ? Math.min(...completedJobs.map((j) => j.score ?? Infinity))
    : null;

  // Rank completed jobs by score
  const rankedCompleted = [...completedJobs]
    .sort((a, b) => (a.score ?? a.finalCompliance ?? Infinity) - (b.score ?? b.finalCompliance ?? Infinity))
    .map((j, i) => ({ ...j, rank: i + 1 }));

  const rankMap = new Map<string, number>();
  rankedCompleted.forEach((j) => rankMap.set(j.id, j.rank));

  // All jobs sorted: running first, then completed by score, then failed
  const sortedJobs = [
    ...runningJobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    ...rankedCompleted,
    ...failedJobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  ];

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-7 h-7 text-amber-400">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" strokeLinecap="round" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">Judge Access</h1>
            <p className="text-slate-500 text-sm">Enter the judge password to continue</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError(false);
                }}
                placeholder="Enter password"
                autoFocus
                className={`w-full bg-slate-900 border text-slate-100 text-sm rounded-lg px-4 py-3 transition-colors focus:outline-none ${
                  passwordError
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-slate-700 focus:border-amber-500'
                }`}
              />
              {passwordError && (
                <p className="text-red-400 text-xs mt-1.5">Incorrect password. Try again.</p>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm tracking-widest rounded-lg transition-colors"
            >
              ENTER JUDGE VIEW
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-amber-500/20 bg-amber-500/5">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4 text-amber-400">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Judge View</h1>
                <p className="text-xs text-amber-400/70 font-mono">RESTRICTED ACCESS — ALL SUBMISSIONS</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {lastRefresh && (
                <span className="text-xs text-slate-600 font-mono">
                  Updated {lastRefresh.toLocaleTimeString()}
                </span>
              )}
              <button
                onClick={fetchAllJobs}
                disabled={loading}
                className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-medium rounded transition-colors disabled:opacity-50"
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
              <a
                href="/leaderboard"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium rounded transition-colors"
              >
                Public Leaderboard
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Aggregate stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard label="TOTAL SUBMISSIONS" value={jobs.length} />
          <StatCard label="COMPLETED" value={completedJobs.length} />
          <StatCard label="RUNNING" value={runningJobs.length} />
          <StatCard label="FAILED" value={failedJobs.length} />
          <StatCard
            label="BEST SCORE"
            value={bestScore !== null && bestScore !== Infinity ? bestScore.toExponential(3) : '—'}
            accent
          />
        </div>

        {/* All submissions table */}
        <div className="rounded-xl bg-slate-900/50 border border-slate-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white tracking-wider">
              ALL SUBMISSIONS
              <span className="ml-2 text-slate-500 font-normal">({jobs.length})</span>
            </h2>
          </div>

          {loading && jobs.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-slate-500">
              <svg className="w-5 h-5 animate-spin mr-2" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Loading submissions...
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <p className="text-sm">No submissions found.</p>
              <p className="text-xs text-slate-600 mt-1">
                Make sure <code className="font-mono">/api/judge/jobs</code> is implemented.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider w-12">RANK</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">TEAM</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">EMAIL</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">STATUS</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-amber-400 tracking-wider">SCORE</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">COMPLIANCE</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">VOLUME</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">ITERS</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">SUBMITTED</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 tracking-wider">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {sortedJobs.map((job) => {
                    const rank = rankMap.get(job.id);
                    return (
                      <tr key={job.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="py-3 px-4">
                          {rank !== undefined ? (
                            <span className={`text-xs font-bold font-mono ${
                              rank === 1 ? 'text-yellow-400' :
                              rank === 2 ? 'text-slate-300' :
                              rank === 3 ? 'text-orange-400' : 'text-slate-500'
                            }`}>
                              #{rank}
                            </span>
                          ) : (
                            <span className="text-slate-700 text-xs">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-medium text-slate-200">{job.teamName}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-xs text-slate-400 font-mono">{job.email ?? '—'}</span>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={job.status} />
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-sm text-amber-400">
                            {job.score !== undefined ? job.score.toExponential(3) : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-sm text-slate-300">
                            {job.finalCompliance !== undefined ? job.finalCompliance.toExponential(3) : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-slate-300">
                            {job.finalVolume !== undefined ? `${(job.finalVolume * 100).toFixed(1)}%` : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-slate-400">
                            {job.n_iterations ?? '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {new Date(job.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4">
                          {job.status === 'completed' ? (
                            <a
                              href={`/results/${job.id}`}
                              className="text-xs text-amber-500 hover:text-amber-400 font-mono transition-colors"
                            >
                              VIEW
                            </a>
                          ) : (
                            <a
                              href={`/results/${job.id}`}
                              className="text-xs text-slate-500 hover:text-slate-300 font-mono transition-colors"
                            >
                              VIEW
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

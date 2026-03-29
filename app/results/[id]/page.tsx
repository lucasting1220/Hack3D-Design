'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { JobMeta, OutputLine, ProgressLine, ResultLine } from '@/lib/types';

const VoxelViewer = dynamic(() => import('@/components/VoxelViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
      Loading 3D viewer...
    </div>
  ),
});

interface JobState {
  meta: JobMeta | null;
  lines: OutputLine[];
}

function formatNumber(n: number): string {
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + 'G';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(2) + 'k';
  return n.toFixed(4);
}

function MetricCard({
  label,
  value,
  unit,
  accent = false,
  sublabel,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
  sublabel?: string;
}) {
  return (
    <div className={`p-5 rounded-lg border ${accent ? 'bg-cyan-500/5 border-cyan-500/30' : 'bg-slate-900/50 border-slate-800'}`}>
      <div className="text-xs text-slate-500 font-medium tracking-wider mb-2">{label}</div>
      <div className={`text-2xl font-bold font-mono ${accent ? 'text-cyan-400' : 'text-white'}`}>
        {value}
        {unit && <span className="text-base font-normal text-slate-400 ml-1">{unit}</span>}
      </div>
      {sublabel && <div className="text-xs text-slate-500 mt-1">{sublabel}</div>}
    </div>
  );
}

function ProgressChart({ lines }: { lines: ProgressLine[] }) {
  if (lines.length < 2) return null;
  const compliances = lines.map((l) => l.compliance);
  const maxC = Math.max(...compliances);
  const minC = Math.min(...compliances);
  const range = maxC - minC || 1;
  const w = 600;
  const h = 100;
  const pad = { top: 8, right: 8, bottom: 20, left: 50 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const points = compliances.map((c, i) => {
    const x = pad.left + (i / (compliances.length - 1)) * innerW;
    const y = pad.top + (1 - (c - minC) / range) * innerH;
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none">
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke="#06b6d4"
        strokeWidth="2"
      />
      <polyline
        points={`${pad.left},${h - pad.bottom} ${points.join(' ')} ${w - pad.right},${h - pad.bottom}`}
        fill="rgba(6,182,212,0.05)"
      />
      {/* Y axis labels */}
      <text x={pad.left - 4} y={pad.top + 4} textAnchor="end" fill="#64748b" fontSize="9">
        {maxC.toExponential(1)}
      </text>
      <text x={pad.left - 4} y={h - pad.bottom} textAnchor="end" fill="#64748b" fontSize="9">
        {minC.toExponential(1)}
      </text>
    </svg>
  );
}

function generateSTLBuffer(
  density: number[], nx: number, ny: number, nz: number,
  threshold: number, Lx: number, Ly: number, Lz: number
): ArrayBuffer {
  const sx = Lx / nx, sy = Ly / ny, sz = Lz / nz;

  // collect active voxels
  const voxels: [number, number, number][] = [];
  let idx = 0;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nz; k++) {
        if (idx < density.length && density[idx] > threshold)
          voxels.push([i * sx, j * sy, k * sz]);
        idx++;
      }

  const triCount = voxels.length * 12; // 12 triangles per box
  const buf = new ArrayBuffer(80 + 4 + triCount * 50);
  const view = new DataView(buf);
  // write header (80 bytes) + count
  view.setUint32(80, triCount, true);

  let offset = 84;
  function writeTri(
    nx: number, ny: number, nz: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
  ) {
    view.setFloat32(offset, nx, true); view.setFloat32(offset + 4, ny, true); view.setFloat32(offset + 8, nz, true);
    view.setFloat32(offset + 12, ax, true); view.setFloat32(offset + 16, ay, true); view.setFloat32(offset + 20, az, true);
    view.setFloat32(offset + 24, bx, true); view.setFloat32(offset + 28, by, true); view.setFloat32(offset + 32, bz, true);
    view.setFloat32(offset + 36, cx, true); view.setFloat32(offset + 40, cy, true); view.setFloat32(offset + 44, cz, true);
    view.setUint16(offset + 48, 0, true);
    offset += 50;
  }

  for (const [ox, oy, oz] of voxels) {
    const x0 = ox, x1 = ox + sx, y0 = oy, y1 = oy + sy, z0 = oz, z1 = oz + sz;
    // +X face
    writeTri(1, 0, 0, x1, y0, z0, x1, y1, z0, x1, y1, z1);
    writeTri(1, 0, 0, x1, y0, z0, x1, y1, z1, x1, y0, z1);
    // -X face
    writeTri(-1, 0, 0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    writeTri(-1, 0, 0, x0, y0, z1, x0, y1, z0, x0, y0, z0);
    // +Y face
    writeTri(0, 1, 0, x0, y1, z0, x0, y1, z1, x1, y1, z1);
    writeTri(0, 1, 0, x0, y1, z0, x1, y1, z1, x1, y1, z0);
    // -Y face
    writeTri(0, -1, 0, x0, y0, z1, x0, y0, z0, x1, y0, z0);
    writeTri(0, -1, 0, x0, y0, z1, x1, y0, z0, x1, y0, z1);
    // +Z face
    writeTri(0, 0, 1, x0, y0, z1, x1, y0, z1, x1, y1, z1);
    writeTri(0, 0, 1, x0, y0, z1, x1, y1, z1, x0, y1, z1);
    // -Z face
    writeTri(0, 0, -1, x1, y0, z0, x0, y0, z0, x0, y1, z0);
    writeTri(0, 0, -1, x1, y0, z0, x0, y1, z0, x1, y1, z0);
  }
  return buf;
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<JobState>({ meta: null, lines: [] });
  const [threshold, setThreshold] = useState(0.3);
  const [activeTab, setActiveTab] = useState<'3d' | 'plot'>('3d');
  const [copied, setCopied] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchJob = useCallback(async () => {
    try {
      const res = await fetch(`/api/job/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      setState({ meta: data.meta, lines: data.lines });

      // Stop polling if done
      if (data.meta?.status === 'completed' || data.meta?.status === 'failed') {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }
    } catch {
      // network error, keep polling
    }
  }, [id]);

  useEffect(() => {
    fetchJob();
    pollRef.current = setInterval(fetchJob, 2000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchJob]);

  function handleShareLink() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDownloadSTL() {
    if (!resultLine || !meta) return;
    const Lx = meta.config?.mesh?.Lx ?? 1.0;
    const Ly = meta.config?.mesh?.Ly ?? 0.2;
    const Lz = meta.config?.mesh?.Lz ?? 0.1;
    const buf = generateSTLBuffer(
      resultLine.density,
      resultLine.nx,
      resultLine.ny,
      resultLine.nz,
      threshold,
      Lx,
      Ly,
      Lz
    );
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hack3d_${(meta.teamName ?? 'team').replace(/\s+/g, '_')}_${id.slice(0, 8)}.stl`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const { meta, lines } = state;
  const progressLines = lines.filter((l): l is ProgressLine => l.type === 'progress');
  const resultLine = lines.find((l): l is ResultLine => l.type === 'result');
  const errorLine = lines.find((l) => l.type === 'error') as { type: 'error'; message: string } | undefined;
  const statusLines = lines.filter((l) => l.type === 'status') as { type: 'status'; message: string }[];

  const maxIter = meta?.config?.optimizer?.n_iterations ?? 50;
  const currentIter = progressLines.length;
  const progressPct = Math.min(100, (currentIter / maxIter) * 100);

  const lastProgress = progressLines[progressLines.length - 1];
  const firstCompliance = progressLines[0]?.compliance;
  const lastCompliance = lastProgress?.compliance ?? resultLine?.compliance;
  const improvement =
    firstCompliance && lastCompliance
      ? ((1 - lastCompliance / firstCompliance) * 100).toFixed(1)
      : null;

  const isRunning = meta?.status === 'running';
  const isCompleted = meta?.status === 'completed';
  const isFailed = meta?.status === 'failed';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono text-slate-500">
            <a href="/" className="hover:text-slate-300 transition-colors">HOME</a>
            <span>/</span>
            <a href="/leaderboard" className="hover:text-slate-300 transition-colors">LEADERBOARD</a>
            <span>/</span>
            <span className="text-slate-400">{id?.slice(0, 8)}...</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">
                {meta?.teamName ?? 'Loading...'}
              </h1>
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    isRunning
                      ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                      : isCompleted
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : isFailed
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRunning ? 'bg-yellow-400 animate-pulse' : isCompleted ? 'bg-green-400' : 'bg-red-400'
                    }`}
                  />
                  {isRunning ? 'RUNNING' : isCompleted ? 'COMPLETED' : isFailed ? 'FAILED' : 'LOADING'}
                </span>
                {meta?.createdAt && (
                  <span className="text-xs text-slate-500 font-mono">
                    Started {new Date(meta.createdAt).toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
              {/* Share button */}
              <div className="relative">
                <button
                  onClick={handleShareLink}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-sm font-medium rounded transition-colors flex items-center gap-2"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Share Result
                </button>
                {copied && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-green-500/20 border border-green-500/40 text-green-400 text-xs rounded whitespace-nowrap animate-fade-out">
                    Copied!
                  </div>
                )}
              </div>
              {/* STL Download - only when results ready */}
              {isCompleted && resultLine && (
                <button
                  onClick={handleDownloadSTL}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-sm font-medium rounded transition-colors flex items-center gap-2"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Download STL
                </button>
              )}
              {isCompleted && (
                <a
                  href="/leaderboard"
                  className="px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-400 text-sm font-medium rounded transition-colors"
                >
                  View Leaderboard
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Error display */}
        {(isFailed || errorLine) && (
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
            <p className="text-red-400 font-medium text-sm mb-1">Optimization Failed</p>
            <p className="text-red-300/70 text-sm font-mono">
              {errorLine?.message ?? meta?.error ?? 'Unknown error'}
            </p>
          </div>
        )}

        {/* Progress section */}
        {(isRunning || progressLines.length > 0) && (
          <div className="p-5 rounded-lg bg-slate-900/50 border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white tracking-wider">OPTIMIZATION PROGRESS</h2>
              <span className="text-xs font-mono text-slate-400">
                {currentIter} / {maxIter} iterations
              </span>
            </div>

            {/* Progress bar */}
            <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden mb-4">
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: isCompleted
                    ? 'linear-gradient(90deg, #10b981, #34d399)'
                    : 'linear-gradient(90deg, #0891b2, #06b6d4, #22d3ee)',
                  backgroundSize: isRunning ? '200% 100%' : '100% 100%',
                  animation: isRunning ? 'shimmer 1.5s infinite' : 'none',
                }}
              />
            </div>

            {/* Live metrics */}
            {lastProgress && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-slate-950/50 rounded p-3">
                  <div className="text-xs text-slate-500 mb-1">Iteration</div>
                  <div className="font-mono text-lg text-white">{lastProgress.iteration}</div>
                </div>
                <div className="bg-slate-950/50 rounded p-3">
                  <div className="text-xs text-slate-500 mb-1">Compliance</div>
                  <div className="font-mono text-lg text-cyan-400">{lastProgress.compliance.toExponential(3)}</div>
                </div>
                <div className="bg-slate-950/50 rounded p-3">
                  <div className="text-xs text-slate-500 mb-1">Volume</div>
                  <div className="font-mono text-lg text-white">{(lastProgress.volume * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-slate-950/50 rounded p-3">
                  <div className="text-xs text-slate-500 mb-1">Δ Density</div>
                  <div className="font-mono text-lg text-white">{lastProgress.density_change.toExponential(2)}</div>
                </div>
              </div>
            )}

            {/* Mini compliance chart */}
            {progressLines.length > 2 && (
              <div className="mt-2">
                <div className="text-xs text-slate-500 mb-1 font-mono">Compliance convergence</div>
                <div className="bg-slate-950/50 rounded p-2">
                  <ProgressChart lines={progressLines} />
                </div>
              </div>
            )}

            {/* Status messages */}
            {statusLines.length > 0 && (
              <div className="mt-3 space-y-1">
                {statusLines.slice(-3).map((s, i) => (
                  <div key={i} className="text-xs text-slate-500 font-mono flex items-center gap-2">
                    <span className="text-cyan-700">{'>'}</span>
                    {s.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Final Results */}
        {resultLine && (
          <>
            {/* Metric cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetricCard
                label="FINAL COMPLIANCE"
                value={resultLine.compliance.toExponential(4)}
                accent
                sublabel="Lower is better"
              />
              <MetricCard
                label="SCORE"
                value={
                  meta?.score !== undefined
                    ? meta.score.toExponential(4)
                    : (resultLine.compliance * Math.pow(resultLine.nx * resultLine.ny * resultLine.nz, 0.3)).toExponential(4)
                }
                sublabel="compliance × elements^0.3"
              />
              <MetricCard
                label="VOLUME FRACTION"
                value={(resultLine.volume * 100).toFixed(2)}
                unit="%"
                sublabel={`Target: ${((meta?.config?.optimizer?.volume_fraction ?? 0.3) * 100).toFixed(0)}%`}
              />
              <MetricCard
                label="IMPROVEMENT"
                value={improvement ? `${improvement}%` : 'N/A'}
                sublabel="vs. initial compliance"
              />
            </div>

            {/* 3D Viewer + Plot */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 3D Viewer */}
              <div className="rounded-lg bg-slate-900/50 border border-slate-800 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                  <h3 className="text-sm font-bold text-white tracking-wider">3D STRUCTURE VIEWER</h3>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">Density threshold:</span>
                    <input
                      type="range"
                      min={0}
                      max={0.99}
                      step={0.01}
                      value={threshold}
                      onChange={(e) => setThreshold(parseFloat(e.target.value))}
                      className="w-24 accent-cyan-500 h-1"
                    />
                    <span className="text-xs font-mono text-cyan-400 w-8">{threshold.toFixed(2)}</span>
                  </div>
                </div>
                <div className="h-80 bg-slate-950/50">
                  <VoxelViewer
                    density={resultLine.density}
                    nx={resultLine.nx}
                    ny={resultLine.ny}
                    nz={resultLine.nz}
                    threshold={threshold}
                  />
                </div>
              </div>

              {/* Convergence Plot */}
              <div className="rounded-lg bg-slate-900/50 border border-slate-800 overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
                  <button
                    onClick={() => setActiveTab('plot')}
                    className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                      activeTab === 'plot'
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    CONVERGENCE PLOT
                  </button>
                  <button
                    onClick={() => setActiveTab('3d')}
                    className={`text-xs font-medium px-3 py-1.5 rounded transition-colors ${
                      activeTab === '3d'
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    HISTORY CHARTS
                  </button>
                </div>
                <div className="h-80 p-4">
                  {activeTab === 'plot' ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <img
                        src={`/api/plot/${id}`}
                        alt="Convergence plot"
                        className="max-w-full max-h-full object-contain rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-full h-full space-y-4">
                      {resultLine.history && (
                        <>
                          <div>
                            <div className="text-xs text-slate-500 font-mono mb-1">Compliance (log)</div>
                            <svg viewBox="0 0 400 70" className="w-full" preserveAspectRatio="none">
                              {(() => {
                                const vals = resultLine.history.compliance;
                                const logVals = vals.map((v) => Math.log10(Math.max(1e-30, v)));
                                const minV = Math.min(...logVals);
                                const maxV = Math.max(...logVals);
                                const range = maxV - minV || 1;
                                const pts = logVals.map((v, i) => {
                                  const x = 2 + (i / (logVals.length - 1)) * 396;
                                  const y = 2 + (1 - (v - minV) / range) * 66;
                                  return `${x},${y}`;
                                });
                                return (
                                  <>
                                    <polyline points={pts.join(' ')} fill="none" stroke="#06b6d4" strokeWidth="1.5" />
                                    <polyline
                                      points={`2,68 ${pts.join(' ')} 398,68`}
                                      fill="rgba(6,182,212,0.08)"
                                    />
                                  </>
                                );
                              })()}
                            </svg>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500 font-mono mb-1">Volume fraction</div>
                            <svg viewBox="0 0 400 50" className="w-full" preserveAspectRatio="none">
                              {(() => {
                                const vals = resultLine.history.volume;
                                const target = meta?.config?.optimizer?.volume_fraction ?? 0.3;
                                const minV = Math.min(...vals, target) - 0.05;
                                const maxV = Math.max(...vals, target) + 0.05;
                                const range = maxV - minV || 1;
                                const pts = vals.map((v, i) => {
                                  const x = 2 + (i / (vals.length - 1)) * 396;
                                  const y = 2 + (1 - (v - minV) / range) * 46;
                                  return `${x},${y}`;
                                });
                                const ty = 2 + (1 - (target - minV) / range) * 46;
                                return (
                                  <>
                                    <line x1="2" y1={ty} x2="398" y2={ty} stroke="#f43f5e" strokeWidth="1" strokeDasharray="4,3" />
                                    <polyline points={pts.join(' ')} fill="none" stroke="#10b981" strokeWidth="1.5" />
                                  </>
                                );
                              })()}
                            </svg>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Config summary */}
            <div className="p-5 rounded-lg bg-slate-900/50 border border-slate-800">
              <h3 className="text-sm font-bold text-white tracking-wider mb-4">CONFIGURATION SUMMARY</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
                <div>
                  <div className="text-xs text-slate-500 mb-2 tracking-wider">MESH</div>
                  <div className="space-y-1 font-mono text-xs text-slate-300">
                    <div>Lx={meta?.config?.mesh?.Lx ?? 'N/A'}m</div>
                    <div>Ly={meta?.config?.mesh?.Ly ?? 'N/A'}m</div>
                    <div>Lz={meta?.config?.mesh?.Lz ?? 'N/A'}m</div>
                    <div>{resultLine.nx}×{resultLine.ny}×{resultLine.nz} elements</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-2 tracking-wider">MATERIAL</div>
                  <div className="space-y-1 font-mono text-xs text-slate-300">
                    <div>E={((meta?.config?.material?.E_mod ?? 0) / 1e9).toFixed(0)} GPa</div>
                    <div>ν={meta?.config?.material?.nu ?? 'N/A'}</div>
                    <div>p={meta?.config?.material?.penalty ?? 'N/A'}</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-2 tracking-wider">LOAD</div>
                  <div className="space-y-1 font-mono text-xs text-slate-300">
                    <div>type={meta?.config?.load?.type ?? 'N/A'}</div>
                    <div>F={((meta?.config?.load?.total ?? 0) / 1000).toFixed(1)} kN</div>
                    <div>axis={meta?.config?.load?.axis ?? 'N/A'}</div>
                    <div>coord={meta?.config?.load?.coord ?? 'N/A'}</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-2 tracking-wider">OPTIMIZER</div>
                  <div className="space-y-1 font-mono text-xs text-slate-300">
                    <div>Vf={((meta?.config?.optimizer?.volume_fraction ?? 0) * 100).toFixed(0)}%</div>
                    <div>r={meta?.config?.optimizer?.filter_radius ?? 'N/A'}</div>
                    <div>n={meta?.config?.optimizer?.n_iterations ?? 'N/A'} iters</div>
                    <div>ρ₀={meta?.config?.optimizer?.initial_density ?? 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Waiting state */}
        {!resultLine && !isFailed && progressLines.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-800/60 border border-slate-700 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-cyan-500 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-slate-400 font-medium">Initializing optimization...</p>
            <p className="text-slate-600 text-sm mt-1">This may take a moment to start</p>
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes fade-out {
          0% { opacity: 1; }
          70% { opacity: 1; }
          100% { opacity: 0; }
        }
        .animate-fade-out {
          animation: fade-out 2s ease forwards;
        }
      `}</style>
    </div>
  );
}

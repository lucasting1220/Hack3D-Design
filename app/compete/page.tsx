'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ParameterForm from '@/components/ParameterForm';
import type { OptimizationConfig } from '@/lib/types';

export default function CompetePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(teamName: string, email: string, config: OptimizationConfig) {
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamName, email, config }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }

      const { jobId } = await res.json();
      router.push(`/results/${jobId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start optimization');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-950/80">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono text-slate-500">
            <a href="/" className="hover:text-slate-300 transition-colors">HOME</a>
            <span>/</span>
            <span className="text-cyan-400">COMPETE</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Configure Your Submission
          </h1>
          <p className="text-slate-400 max-w-2xl">
            Set up the optimization parameters for your topology design. The optimizer will find the
            optimal material distribution that minimizes structural compliance under the volume constraint.
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 flex items-start gap-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
            </svg>
            <div>
              <p className="text-red-400 font-medium text-sm">Submission Failed</p>
              <p className="text-red-300/70 text-sm mt-1">{error}</p>
            </div>
          </div>
        )}

        <ParameterForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />

        {/* Info panel */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              ),
              title: 'Convergence',
              desc: 'The optimizer runs until all iterations complete or density change drops below threshold.',
            },
            {
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18M9 21V9" />
                </svg>
              ),
              title: 'Results',
              desc: "You'll get real-time progress, a convergence plot, and an interactive 3D viewer.",
            },
            {
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5">
                  <path d="M8 21h8M12 17v4M3 7l9-5 9 5v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
              ),
              title: 'Leaderboard',
              desc: 'Your final score is automatically submitted to the global leaderboard.',
            },
          ].map((item) => (
            <div key={item.title} className="p-4 rounded-lg bg-slate-900/40 border border-slate-800">
              <div className="text-cyan-400 mb-2">{item.icon}</div>
              <h4 className="text-sm font-semibold text-slate-200 mb-1">{item.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

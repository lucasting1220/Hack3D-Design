'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

function AnimatedCounter({ target, duration = 2000, suffix = '' }: { target: number; duration?: number; suffix?: string }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const increment = target / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setValue(target);
        clearInterval(timer);
      } else {
        setValue(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);

  return <span>{value}{suffix}</span>;
}

function HexGrid() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="hexPattern" x="0" y="0" width="60" height="52" patternUnits="userSpaceOnUse">
            <polygon points="30,2 58,16 58,36 30,50 2,36 2,16" fill="none" stroke="#06b6d4" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hexPattern)" />
      </svg>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-slate-950 overflow-hidden">
      <HexGrid />

      {/* Gradient orbs */}
      <div className="absolute top-20 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Hero Section */}
      <section className="relative z-10 flex flex-col items-center justify-center min-h-[85vh] px-4 text-center">
        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/5 text-cyan-400 text-xs font-mono tracking-widest">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          COMPETITION OPEN
        </div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
          <span className="text-white">HACK</span>
          <span className="text-cyan-400 glow-cyan-text">3D</span>
          <br />
          <span className="text-2xl md:text-3xl font-light text-slate-400 tracking-[0.2em]">
            TOPOLOGY DESIGN CHALLENGE
          </span>
        </h1>

        <p className="max-w-2xl text-slate-400 text-lg mb-8 leading-relaxed">
          Optimize 3D structural designs using the SIMP (Solid Isotropic Material with Penalization) method.
          Minimize structural compliance under volume constraints to claim your place on the leaderboard.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <Link
            href="/compete"
            className="group relative px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-widest rounded transition-all duration-200 glow-cyan"
          >
            <span className="relative z-10">START COMPETING</span>
          </Link>
          <Link
            href="/leaderboard"
            className="px-8 py-3 border border-cyan-500/40 hover:border-cyan-400 text-cyan-400 hover:text-cyan-300 font-medium text-sm tracking-widest rounded transition-all duration-200 hover:bg-cyan-500/5"
          >
            VIEW LEADERBOARD
          </Link>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-8 max-w-lg">
          {[
            { label: 'SIMP Method', value: 3, suffix: 'D' },
            { label: 'Hex Elements', value: 480, suffix: '+' },
            { label: 'Volume Control', value: 100, suffix: '%' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl font-bold text-cyan-400 font-mono">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-xs text-slate-500 mt-1 tracking-wider">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold text-white mb-2 tracking-wider">HOW IT WORKS</h2>
          <div className="w-16 h-0.5 bg-cyan-500 mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Configure',
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <path d="M17 17h.01M14 17h.01M17 14h.01" />
                  <circle cx="17" cy="17" r="3" />
                </svg>
              ),
              desc: 'Set mesh dimensions, material properties, boundary conditions, and load parameters. Fine-tune the optimizer settings for volume fraction and filter radius.',
            },
            {
              step: '02',
              title: 'Optimize',
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
              ),
              desc: 'The 3D SIMP algorithm iteratively redistributes material to minimize structural compliance. Watch real-time convergence as the optimizer runs.',
            },
            {
              step: '03',
              title: 'Compete',
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8">
                  <path d="M8 21h8M12 17v4M3 7l9-5 9 5v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
              ),
              desc: 'Your final compliance score is ranked on the leaderboard. Lower compliance means better structural efficiency. Compete to find the optimal design!',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="relative p-6 rounded-lg bg-slate-900/50 border border-slate-800 hover:border-cyan-500/30 transition-colors group"
            >
              <div className="absolute top-4 right-4 text-4xl font-bold text-slate-800 group-hover:text-slate-700 transition-colors font-mono">
                {item.step}
              </div>
              <div className="text-cyan-400 mb-4">{item.icon}</div>
              <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Competition details */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 py-12 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* About SIMP */}
          <div className="p-6 rounded-lg bg-slate-900/50 border border-slate-800">
            <h3 className="text-lg font-bold text-cyan-400 mb-4 tracking-wider">ABOUT THE METHOD</h3>
            <div className="space-y-3 text-sm text-slate-400 leading-relaxed">
              <p>
                <strong className="text-slate-200">SIMP</strong> (Solid Isotropic Material with Penalization) is a
                density-based topology optimization approach that determines the optimal distribution of material
                within a design domain.
              </p>
              <p>
                The optimizer minimizes <strong className="text-slate-200">structural compliance</strong> —
                the inverse of stiffness — subject to a volume constraint. Elements are assigned densities
                between 0 (void) and 1 (solid), with penalization driving convergence toward binary solutions.
              </p>
              <p>
                The <strong className="text-slate-200">Optimality Criteria (OC)</strong> method with bisection
                is used for density updates, while a density filter prevents checkerboard patterns.
              </p>
            </div>
          </div>

          {/* Scoring */}
          <div className="p-6 rounded-lg bg-slate-900/50 border border-slate-800">
            <h3 className="text-lg font-bold text-cyan-400 mb-4 tracking-wider">SCORING CRITERIA</h3>
            <div className="space-y-4">
              {[
                {
                  metric: 'Primary Score',
                  desc: 'Final compliance (lower = better). This is the main ranking metric.',
                  color: 'text-cyan-400',
                },
                {
                  metric: 'Volume Fraction',
                  desc: 'Must be within 5% of the target to qualify.',
                  color: 'text-teal-400',
                },
                {
                  metric: 'Convergence',
                  desc: 'How well the design converges affects visual quality.',
                  color: 'text-emerald-400',
                },
              ].map((item) => (
                <div key={item.metric} className="flex gap-3">
                  <div className={`w-1 rounded-full bg-current flex-shrink-0 mt-1 ${item.color}`} style={{ minHeight: '2rem' }} />
                  <div>
                    <div className={`font-semibold text-sm ${item.color}`}>{item.metric}</div>
                    <div className="text-slate-400 text-sm">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <Link
                href="/compete"
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 hover:border-cyan-500/60 text-cyan-400 font-medium text-sm rounded transition-all duration-200"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
                Begin Your Submission
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

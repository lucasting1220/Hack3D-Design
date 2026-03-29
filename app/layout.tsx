import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hack3D: Topology Design Challenge',
  description: 'Compete in 3D structural topology optimization using SIMP method. Minimize compliance, maximize efficiency.',
  keywords: ['topology optimization', 'SIMP', '3D', 'structural engineering', 'hackathon'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔩</text></svg>" />
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased min-h-screen">
        <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14">
              <a href="/" className="flex items-center gap-2 group">
                <div className="w-7 h-7 relative">
                  <div className="absolute inset-0 bg-cyan-500 opacity-20 rounded blur-sm group-hover:opacity-40 transition-opacity" />
                  <svg viewBox="0 0 28 28" fill="none" className="w-7 h-7 relative z-10">
                    <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" stroke="#06b6d4" strokeWidth="1.5" fill="none" />
                    <polygon points="14,7 21,11 21,19 14,23 7,19 7,11" stroke="#06b6d4" strokeWidth="1" fill="rgba(6,182,212,0.1)" />
                    <line x1="14" y1="2" x2="14" y2="7" stroke="#06b6d4" strokeWidth="1" />
                    <line x1="14" y1="23" x2="14" y2="26" stroke="#06b6d4" strokeWidth="1" />
                    <line x1="26" y1="8" x2="21" y2="11" stroke="#06b6d4" strokeWidth="1" />
                    <line x1="7" y1="11" x2="2" y2="8" stroke="#06b6d4" strokeWidth="1" />
                    <line x1="26" y1="20" x2="21" y2="19" stroke="#06b6d4" strokeWidth="1" />
                    <line x1="7" y1="19" x2="2" y2="20" stroke="#06b6d4" strokeWidth="1" />
                  </svg>
                </div>
                <span className="font-bold text-sm tracking-widest text-cyan-400 group-hover:text-cyan-300 transition-colors">
                  HACK<span className="text-white">3D</span>
                </span>
              </a>
              <div className="flex items-center gap-1">
                <a
                  href="/"
                  className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors rounded hover:bg-slate-800/50"
                >
                  HOME
                </a>
                <a
                  href="/compete"
                  className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors rounded hover:bg-slate-800/50"
                >
                  COMPETE
                </a>
                <a
                  href="/leaderboard"
                  className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors rounded hover:bg-slate-800/50"
                >
                  LEADERBOARD
                </a>
              </div>
            </div>
          </div>
        </nav>
        <main className="pt-14 min-h-screen">
          {children}
        </main>
        <footer className="border-t border-slate-800 mt-16">
          <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
            <p className="text-xs text-slate-600 font-mono">
              HACK3D // TOPOLOGY DESIGN CHALLENGE // SIMP v3.0
            </p>
            <p className="text-xs text-slate-600">
              VIP Hack3D Competition
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

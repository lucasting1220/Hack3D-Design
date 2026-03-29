import { NextResponse } from 'next/server';
import { listJobs } from '@/lib/storage';
import type { LeaderboardEntry } from '@/lib/types';

export async function GET() {
  try {
    const jobs = listJobs();

    const completed = jobs
      .filter((j) => j.status === 'completed' && j.finalCompliance !== undefined)
      .map((j): LeaderboardEntry => ({
        id: j.id,
        teamName: j.teamName,
        email: j.email,
        compliance: j.finalCompliance!,
        volume: j.finalVolume ?? 0,
        n_iterations: j.n_iterations ?? j.config?.optimizer?.n_iterations ?? 0,
        createdAt: j.createdAt,
        completedAt: j.completedAt,
        score: j.score,
      }))
      .sort((a, b) => {
        // Sort by score ascending (falls back to compliance if score missing)
        const scoreA = a.score ?? a.compliance;
        const scoreB = b.score ?? b.compliance;
        return scoreA - scoreB;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    return NextResponse.json(completed);
  } catch (err) {
    console.error('Error in /api/leaderboard:', err);
    return NextResponse.json([], { status: 200 });
  }
}

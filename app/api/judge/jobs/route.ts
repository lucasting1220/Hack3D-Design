import { NextResponse } from 'next/server';
import { listJobs } from '@/lib/storage';

export async function GET() {
  try {
    const jobs = listJobs();
    // Return all jobs (running, completed, failed) sorted by createdAt desc
    const sorted = jobs.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json({ jobs: sorted });
  } catch (err) {
    console.error('Error in /api/judge/jobs:', err);
    return NextResponse.json({ jobs: [] }, { status: 200 });
  }
}

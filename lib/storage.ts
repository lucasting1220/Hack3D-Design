import fs from 'fs';
import path from 'path';
import type { JobMeta, OutputLine } from './types';

export const JOBS_DIR = '/tmp/hack3d_jobs';

export function ensureJobsDir(): void {
  if (!fs.existsSync(JOBS_DIR)) {
    fs.mkdirSync(JOBS_DIR, { recursive: true });
  }
}

export function jobDir(id: string): string {
  return path.join(JOBS_DIR, id);
}

export function metaPath(id: string): string {
  return path.join(JOBS_DIR, id, 'meta.json');
}

export function outputPath(id: string): string {
  return path.join(JOBS_DIR, id, 'output.jsonl');
}

export function configPath(id: string): string {
  return path.join(JOBS_DIR, id, 'config.json');
}

export function getJobMeta(id: string): JobMeta | null {
  const p = metaPath(id);
  if (!fs.existsSync(p)) return null;
  try {
    const raw = fs.readFileSync(p, 'utf-8');
    return JSON.parse(raw) as JobMeta;
  } catch {
    return null;
  }
}

export function updateJobMeta(id: string, updates: Partial<JobMeta>): void {
  const existing = getJobMeta(id);
  if (!existing) return;
  const updated = { ...existing, ...updates };
  fs.writeFileSync(metaPath(id), JSON.stringify(updated, null, 2), 'utf-8');
}

export function readJobOutput(id: string): OutputLine[] {
  const p = outputPath(id);
  if (!fs.existsSync(p)) return [];
  try {
    const raw = fs.readFileSync(p, 'utf-8');
    const lines = raw
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .map((l) => {
        try {
          return JSON.parse(l) as OutputLine;
        } catch {
          return null;
        }
      })
      .filter((l): l is OutputLine => l !== null);
    return lines;
  } catch {
    return [];
  }
}

export function listJobs(): JobMeta[] {
  ensureJobsDir();
  try {
    const dirs = fs.readdirSync(JOBS_DIR);
    const jobs: JobMeta[] = [];
    for (const dir of dirs) {
      const p = path.join(JOBS_DIR, dir, 'meta.json');
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, 'utf-8');
          const meta = JSON.parse(raw) as JobMeta;
          jobs.push(meta);
        } catch {
          // skip malformed
        }
      }
    }
    return jobs;
  } catch {
    return [];
  }
}

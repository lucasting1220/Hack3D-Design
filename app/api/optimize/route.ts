import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  ensureJobsDir,
  jobDir,
  metaPath,
  configPath,
  updateJobMeta,
  readJobOutput,
  listJobs,
} from '@/lib/storage';
import type { OptimizationConfig, JobMeta } from '@/lib/types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { teamName, email, config }: { teamName: string; email: string; config: OptimizationConfig } = body;

    if (!teamName || !teamName.trim()) {
      return NextResponse.json({ error: 'Team name is required' }, { status: 400 });
    }

    if (!email || !email.trim()) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    if (!config) {
      return NextResponse.json({ error: 'Config is required' }, { status: 400 });
    }

    ensureJobsDir();

    // Check submission limit: max 3 completed+running jobs per team
    const allJobs = listJobs();
    const teamJobCount = allJobs.filter(
      (j) =>
        j.teamName.trim().toLowerCase() === teamName.trim().toLowerCase() &&
        (j.status === 'completed' || j.status === 'running')
    ).length;

    if (teamJobCount >= 3) {
      return NextResponse.json(
        { error: 'Team has reached the maximum of 3 submissions' },
        { status: 429 }
      );
    }

    const id = crypto.randomUUID();
    const dir = jobDir(id);
    fs.mkdirSync(dir, { recursive: true });

    // Set output_dir in config
    const fullConfig: OptimizationConfig = {
      ...config,
      output_dir: dir,
    };

    // Write config.json
    fs.writeFileSync(configPath(id), JSON.stringify(fullConfig, null, 2), 'utf-8');

    // Write meta.json
    const meta: JobMeta = {
      id,
      teamName: teamName.trim(),
      email: email.trim(),
      status: 'running',
      createdAt: new Date().toISOString(),
      config: fullConfig,
    };
    fs.writeFileSync(metaPath(id), JSON.stringify(meta, null, 2), 'utf-8');

    // Find the project root (where optimize_cli.py lives)
    const projectRoot = process.cwd();
    const cliPath = path.join(projectRoot, 'optimize_cli.py');

    // Spawn python3 - CLI writes output.jsonl itself
    const child = spawn('python3', [cliPath, configPath(id)], {
      cwd: projectRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    });

    // Capture stdout to debug logs (CLI also writes to file internally)
    child.stdout?.on('data', (data: Buffer) => {
      process.stdout.write(`[job:${id}:out] ${data.toString()}`);
    });

    child.stderr?.on('data', (data: Buffer) => {
      process.stderr.write(`[job:${id}:err] ${data.toString()}`);
    });

    child.on('close', (code: number | null) => {
      // Parse output to extract final result
      const lines = readJobOutput(id);
      const resultLine = lines.find((l) => l.type === 'result') as { type: 'result'; compliance: number; volume: number; history?: { iteration: number[] } } | undefined;
      const errorLine = lines.find((l) => l.type === 'error') as { type: 'error'; message: string } | undefined;

      if (code === 0 && resultLine) {
        // Compute score = compliance * (nx*ny*nz)^0.3
        const { nx, ny, nz } = fullConfig.mesh;
        const score = resultLine.compliance * Math.pow(nx * ny * nz, 0.3);

        updateJobMeta(id, {
          status: 'completed',
          completedAt: new Date().toISOString(),
          finalCompliance: resultLine.compliance,
          finalVolume: resultLine.volume,
          n_iterations: resultLine.history?.iteration?.length ?? 0,
          score,
        });
      } else {
        updateJobMeta(id, {
          status: 'failed',
          completedAt: new Date().toISOString(),
          error: errorLine?.message ?? `Process exited with code ${code}`,
        });
      }
    });

    child.unref();

    return NextResponse.json({ jobId: id });
  } catch (err) {
    console.error('Error in /api/optimize:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getJobMeta, readJobOutput } from '@/lib/storage';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const meta = getJobMeta(id);
  if (!meta) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const lines = readJobOutput(id);

  return NextResponse.json({
    meta,
    lines,
  });
}
